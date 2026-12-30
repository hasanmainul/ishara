# ইশারা Swift example

This folder checks the OpenAPI contract with a real Swift client generator.

- `IshaaraAPI/` is the unmodified `Package.swift` and `Sources/` from
  OpenAPI Generator 7.29.0, generator `swift6`, run on `api/openapi.json`.
- `IshaaraExample/` is a small executable package that uses the generated
  client to fetch and decode `/content.json`, `/decks.json`,
  `/decks/proverbs.json` and `/health.json`.

## What was checked

On Linux with Swift 6.4.4 and OpenAPI Generator 7.29.0:

- `openapi-generator-cli validate -i api/openapi.json` reported no issues.
- The generated `IshaaraAPI` package compiled with no errors or warnings.
- `IshaaraExample` compiled and fetched live responses from the local Vite
  server, then decoded them into the generated Swift models.

This was not built in Xcode or run on an iOS simulator or device.

## Run the example

From the repository root, start the web server first:

```bash
npm run dev
```

Then, in a second terminal:

```bash
cd examples/ios/IshaaraExample
swift run
```

The example reads `ISHARA_API_BASE_URL` and defaults to
`http://127.0.0.1:3000/api/v1`. Pass a deployed HTTPS URL to test another host:

```bash
ISHARA_API_BASE_URL=https://YOUR_DOMAIN/api/v1 swift run
```

Plain HTTP is only for local desktop or simulator checks. Production iOS
builds need HTTPS.

## Regenerate the client

Generator and Java versions must be installed. The commands below match the
versions used for this check:

```bash
openapi-generator-cli version   # 7.29.0
openapi-generator-cli validate -i api/openapi.json

rm -rf /tmp/ishara-swift
openapi-generator-cli generate \
  -g swift6 -i api/openapi.json -o /tmp/ishara-swift \
  --additional-properties=projectName=IshaaraAPI,responseAs=data,useSPMFileStructure=true

rm -rf examples/ios/IshaaraAPI
mkdir -p examples/ios/IshaaraAPI
cp -R /tmp/ishara-swift/Package.swift /tmp/ishara-swift/Sources examples/ios/IshaaraAPI/
```

Only `Package.swift` and `Sources/` are kept. The generator also writes
podspec, Carthage, XcodeGen and documentation files that this example does
not use.

## Use the client in an iOS app

In Xcode, add `examples/ios/IshaaraAPI` as a local Swift package and link the
`IshaaraAPI` product to the app target. Create a configuration with your
deployed base URL:

```swift
let configuration = IshaaraAPIAPIConfiguration(
    basePath: "https://YOUR_DOMAIN/api/v1"
)
```

Then call the generated operations as shown in
`IshaaraExample/Sources/IshaaraExample/IshaaraExample.swift`.
