# ইশারা for iOS — API and porting guide

ইশারা is built so the same Bangla content can power the web game today and a
native iOS app later. Gameplay runs on the device. The API only delivers
versioned content, so a round works offline after the first download.

## What is in the repository

| Path | Purpose |
| --- | --- |
| `core/decks.ts` | Single source of truth for all 8 decks and 121 cards. |
| `core/rules.ts` | Framework-free helpers: card IDs, deck building, team ranking, constants. |
| `core/engine.ts` | Framework-free game reducer: every game rule and state change. |
| `core/api.ts` | TypeScript types for the v1 API responses. |
| `scripts/export-api.ts` | Validates content and generates the static API plus OpenAPI spec. |
| `public/api/v1/` | Generated API files. Vite and any static host serve them as `/api/v1/...`. |
| `api/openapi.json` | OpenAPI 3.0.3 contract for client generation. |
| `examples/ios/` | Generated Swift client (`IshaaraAPI`) and a fetch-and-decode example (`IshaaraExample`). |
| `src/` | React web client only. It imports the same `core/` modules. |

There is no server process to run for the API. `npm run build` copies
`public/api/v1/` into `dist/api/v1/`. Deploy `dist/` to any HTTPS static host.

## Base URL

- Local web preview: `http://localhost:3000/api/v1`
- Production: `https://YOUR_DOMAIN/api/v1`

The Swift code below uses `YOUR_DOMAIN` as a placeholder. Production iOS builds
need HTTPS; App Transport Security blocks plain HTTP by default. Local HTTP is
fine for simulator development with an ATS exception.

## Endpoints (v1, read-only, no auth)

| Method | Path | Use |
| --- | --- | --- |
| GET | `/index.json` | API version, content version, endpoint list. |
| GET | `/health.json` | Small connectivity check. |
| GET | `/content.json` | Every deck with all cards, plus default settings. Best for offline caching. |
| GET | `/decks.json` | Deck summaries with sample words; no full card lists. |
| GET | `/decks/{deckId}.json` | One full deck. `deckId` is one of the IDs in `decks.json`. |
| GET | `/openapi.json` | OpenAPI 3.0.3 contract (same as `api/openapi.json`). |

All responses are JSON with `apiVersion: "v1"`. Content responses also carry
`contentVersion`, an opaque fingerprint such as `sha256:...`. Treat it as a
single token: store it with cached JSON and download fresh content when it
changes. Do not parse it.

The API is static. The Vite dev and preview servers return HTTP 404 for a missing
API file. Some production hosts rewrite every unknown path to `index.html`.
If yours does, exclude `/api/*` from the rewrite. Until then, check the
`Content-Type` and treat a non-JSON body as not found.

## Suggested iOS data flow

1. On launch, load the last cached `ContentResponse` from Application Support.
2. If there is no cache, or it is older than your refresh policy, fetch
   `/content.json`.
3. If the new `contentVersion` differs, replace the cache atomically.
4. Build all game screens from the cached content. No network is needed during
   a round.
5. Use `defaults` from the response: default duration, duration choices, pass
   limit, team limits and team colors.

The web app ships with these defaults: 90 seconds per round, choices
`[60, 90, 120]`, 3 passes per round, 2–4 teams, and four team colors. The
setup screen lets the player change the pass limit for the game.

### Minimal hand-written Swift models and fetch example

This standalone version uses only Foundation and has no generated code. The
next section shows the generated client used in `examples/ios/`.

```swift
import Foundation

struct ContentResponse: Decodable {
    let apiVersion: String
    let contentVersion: String
    let defaults: GameDefaults
    let decks: [Deck]
}

struct GameDefaults: Decodable {
    let durationSeconds: Int
    let passLimit: Int
    let durations: [Int]
    let minTeams: Int
    let maxTeams: Int
    let teamColors: [String]
}

struct Deck: Decodable, Identifiable {
    let id: String
    let name: String
    let tagline: String
    let icon: String
    let accent: String
    let soft: String
    let cardCount: Int
    let cards: [GameCard]
}

struct GameCard: Decodable, Identifiable {
    let id: String       // e.g. "proverbs-01"
    let word: String
    let hint: String
}

enum IshaaraAPI {
    static let baseURL = URL(string: "https://YOUR_DOMAIN/api/v1")!

    static func fetchContent() async throws -> ContentResponse {
        let url = baseURL.appendingPathComponent("content.json")
        let (data, response) = try await URLSession.shared.data(from: url)
        guard let http = response as? HTTPURLResponse,
              (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(ContentResponse.self, from: data)
    }
}
```

The real responses include a few more fields than a minimal client needs.
Swift's synthesized `Decodable` ignores fields that are not declared in a
struct. Add `CodingKeys` or a generated client if you need strict mapping.

### Generated Swift client and example

`examples/ios/IshaaraAPI` is a real generated client, not hand-written. It was
made from `api/openapi.json` with OpenAPI Generator 7.29.0, generator `swift6`:

```bash
openapi-generator-cli validate -i api/openapi.json
openapi-generator-cli generate \
  -g swift6 -i api/openapi.json -o /tmp/ishara-swift \
  --additional-properties=projectName=IshaaraAPI,responseAs=data,useSPMFileStructure=true
```

Only the generated `Package.swift` and `Sources/` are copied into
`examples/ios/IshaaraAPI`. The generator also writes podspec, Carthage, XcodeGen
and documentation files that the example does not use. See
`examples/ios/README.md` for the exact regenerate commands.

The generated client is a Swift package with no third-party dependencies. It
exposes `ContentAPI` (`getContent`, `listDecks`, `getDeck`) and `SystemAPI`
(`getApiIndex`, `getHealth`). `deckId` is a typed enum, and the default base
path comes from the spec's server URL. Set your own base path at runtime:

```swift
let configuration = IshaaraAPIAPIConfiguration(
    basePath: "https://YOUR_DOMAIN/api/v1"
)
let request = ContentAPI.getContentWithRequestBuilder(apiConfiguration: configuration)
request.execute { result in
    switch result {
    case .success(let response):
        let content: ContentResponse = response.body
        // Use content.decks, content.defaults and content.contentVersion.
    case .failure(let error):
        // ErrorResponse.error(statusCode, data, response, underlyingError)
        print(error)
    }
}
```

The generated `execute()` method uses a completion handler. The example wraps
it in `withCheckedThrowingContinuation` to use `async`/`await`.

`examples/ios/IshaaraExample` is a small executable package that uses the
generated client to fetch and decode `/content.json`, `/decks.json`,
`/decks/proverbs.json` and `/health.json`. To run it, start the web server with
`npm run dev`, then run `swift run` in `examples/ios/IshaaraExample`.

What was checked, and what was not:

- Checked on Linux with Swift 6.4.4 and OpenAPI Generator 7.29.0: the spec
  passed validation, the generated package compiled without warnings, and the
  example fetched live responses from `http://127.0.0.1:3000/api/v1` and
  decoded every field it reads, including Bangla text.
- Not checked: an Xcode build, an iOS simulator run, or a real iPhone. No
  macOS or iOS toolchain was available for this check.
- The web game loads its content from the bundled `core/` modules. The API is
  for native and other external clients.

## Game rules to mirror in Swift

`core/engine.ts` is the reference implementation. It is a pure reducer: every
rule is a function of the previous state and an action. No React, browser or
network APIs are used.

### State flow

```
home → setup → ready → playing → roundEnd → ready (next team) → final
```

- `START_GAME`: build 2–4 teams in order. Trim names; an empty name becomes
  `দল ১`, `দল ২`, and so on. Set every score to 0 and open the first team's
  ready screen.
- `BEGIN_ROUND`: draw the first card, set `passesLeft = passLimit`, set
  `endsAt = now + duration * 1000`, then start the countdown.
- `MARK_CARD` (`correct` or `passed`): record the card in order, update the
  score or pass count, and draw the next card.
- Timeout: move to `roundEnd`. The timer uses wall-clock time, so a suspended
  app or a dropped tick does not add time to the round.
- `NEXT_TEAM`: reset per-round state and open the next team's ready screen.
  After the last team, move to `final`.
- `PLAY_AGAIN`: reset scores and the draw cycle, keep decks and team names, and
  start again from the first team.

### Round rules

- Default round length is 90 seconds; setup offers 60, 90 or 120 seconds.
- Each team gets one correct point per accepted card.
- Each round allows the chosen number of passes (0–10, default 3). A pass at
  zero remaining does nothing.
- A correct answer at or after `endsAt` is not counted; it ends the round.
- The actor may not say the word or any part of it. The hint is visible only
  to the actor holding the phone.
- One phone is enough for the whole group. The actor holds it; teammates guess.

### Draw cycle and card IDs

- Every card has a stable ID: `<deckId>-<two digits>`, for example
  `proverbs-01`. The API and the web game use the same IDs.
- Start with all cards from the selected decks, shuffled without replacement.
- Skip any card whose ID is already in the used list.
- When no unused cards remain, clear the used list, reshuffle all selected
  cards, and continue. A card therefore never repeats until every selected card
  has appeared once in that cycle.
- Keep the used list across teams inside one game. Reset it for `PLAY_AGAIN`.

### Results

`rankTeams` in `core/rules.ts` defines the final order:

- Sort by score, highest first. Equal scores keep the original team order.
- Equal positive scores share a rank: scores `2, 2, 1` give ranks `1, 1, 3`.
- Teams with the top score are winners only when that score is greater than 0.
- If two or more teams share the top positive score, all are joint winners.
- If every score is 0, there is no winner and ranks follow team order.

## Content updates

1. Edit `core/decks.ts`.
2. Run `npm run generate:api`. Generation fails if IDs are duplicated, a word or
   hint is empty, a color is malformed, or a deck has no cards.
3. Run `npm test` to check content, rules and generated API files.
4. Run `npm run build`; it regenerates the API before building the web app.

Additive content changes keep `/api/v1` and automatically produce a new
`contentVersion`. Breaking response changes should move to `/api/v2` with a
new generator directory and contract.
