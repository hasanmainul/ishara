import Foundation
import IshaaraAPI

enum ExampleError: Error {
    case inconsistentContent
}

@main
struct IshaaraExample {
    static func main() async throws {
        let basePath = ProcessInfo.processInfo.environment["ISHARA_API_BASE_URL"]
            ?? "http://127.0.0.1:3000/api/v1"
        let configuration = IshaaraAPIAPIConfiguration(basePath: basePath)

        let content = try await fetch(
            ContentAPI.getContentWithRequestBuilder(apiConfiguration: configuration)
        )
        let deckList = try await fetch(
            ContentAPI.listDecksWithRequestBuilder(apiConfiguration: configuration)
        )
        let proverbs = try await fetch(
            ContentAPI.getDeckWithRequestBuilder(deckId: .proverbs, apiConfiguration: configuration)
        )
        let health = try await fetch(
            SystemAPI.getHealthWithRequestBuilder(apiConfiguration: configuration)
        )

        let totalCards = content.decks.reduce(0) { $0 + $1.cards.count }
        guard content.apiVersion == .v1,
              health.apiVersion == content.apiVersion,
              health.status == .ok,
              content.decks.count == deckList.deckCount,
              totalCards == deckList.totalCards,
              content.decks.allSatisfy({ $0.cardCount == $0.cards.count }),
              proverbs.deck.id == ContentAPI.DeckId_getDeck.proverbs.rawValue,
              proverbs.deck.cardCount == proverbs.deck.cards.count,
              let firstCard = proverbs.deck.cards.first
        else {
            throw ExampleError.inconsistentContent
        }

        print("API version: \(content.apiVersion.rawValue)")
        print("Content version: \(content.contentVersion)")
        print("Decks: \(content.decks.count), cards: \(totalCards)")
        print("Round defaults: \(content.defaults.durationSeconds)s, \(content.defaults.passLimit) passes")
        print("Deck \(proverbs.deck.id): \(proverbs.deck.name), \(proverbs.deck.cards.count) cards")
        print("First card: \(firstCard.id) — \(firstCard.word) (\(firstCard.hint))")
        print("Health: \(health.status.rawValue)")
        print("Fetch and decode OK")
    }

    private static func fetch<T: Sendable>(_ request: RequestBuilder<T>) async throws -> T {
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<T, Error>) in
            request.execute { result in
                switch result {
                case .success(let response):
                    continuation.resume(returning: response.body)
                case .failure(let error):
                    continuation.resume(throwing: error)
                }
            }
        }
    }
}
