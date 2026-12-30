import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  API_BASE_PATH,
  API_VERSION,
  type ApiContentResponse,
  type ApiDecksResponse,
  type ApiDeckResponse,
  type ApiHealthResponse,
  type ApiIndexResponse,
} from '../core/api';
import { DECKS, TOTAL_CARDS } from '../core/decks';
import { cardId } from '../core/rules';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = join(ROOT, 'public', API_BASE_PATH);

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

test('generated API files match the deck source', () => {
  const content = readJson<ApiContentResponse>(join(API_DIR, 'content.json'));
  const decks = readJson<ApiDecksResponse>(join(API_DIR, 'decks.json'));
  const index = readJson<ApiIndexResponse>(join(API_DIR, 'index.json'));
  const health = readJson<ApiHealthResponse>(join(API_DIR, 'health.json'));

  assert.equal(content.apiVersion, API_VERSION);
  assert.equal(decks.apiVersion, API_VERSION);
  assert.equal(index.apiVersion, API_VERSION);
  assert.equal(health.apiVersion, API_VERSION);
  assert.equal(health.status, 'ok');

  const version = content.contentVersion;
  assert.match(version, /^sha256:[0-9a-f]{64}$/);
  assert.equal(decks.contentVersion, version);
  assert.equal(index.contentVersion, version);
  assert.equal(health.contentVersion, version);
  assert.equal(index.docs, `${API_BASE_PATH}/openapi.json`);

  assert.equal(content.decks.length, DECKS.length);
  assert.equal(decks.deckCount, DECKS.length);
  assert.equal(decks.totalCards, TOTAL_CARDS);
  assert.equal(decks.decks.length, DECKS.length);

  content.decks.forEach((apiDeck, deckIndex) => {
    const source = DECKS[deckIndex];
    assert.equal(apiDeck.id, source.id);
    assert.equal(apiDeck.name, source.name);
    assert.equal(apiDeck.tagline, source.tagline);
    assert.equal(apiDeck.icon, source.icon);
    assert.equal(apiDeck.accent, source.accent);
    assert.equal(apiDeck.soft, source.soft);
    assert.equal(apiDeck.cardCount, source.cards.length);
    assert.equal(apiDeck.cards.length, source.cards.length);

    apiDeck.cards.forEach((card, cardIndex) => {
      assert.deepEqual(card, {
        id: cardId(source.id, cardIndex),
        word: source.cards[cardIndex].word,
        hint: source.cards[cardIndex].hint,
      });
    });

    const summary = decks.decks[deckIndex];
    assert.equal(summary.id, apiDeck.id);
    assert.equal(summary.cardCount, apiDeck.cardCount);
    assert.equal('cards' in summary, false);
    assert.deepEqual(
      summary.sampleWords,
      apiDeck.cards.slice(0, 3).map((card) => card.word),
    );
  });

  const allCardIds = content.decks.flatMap((deck) => deck.cards.map((card) => card.id));
  assert.equal(new Set(allCardIds).size, TOTAL_CARDS);

  const paths = index.endpoints.map((endpoint) => endpoint.path);
  assert.ok(paths.includes(`${API_BASE_PATH}/content.json`));
  assert.ok(paths.includes(`${API_BASE_PATH}/decks.json`));
  assert.ok(paths.includes(`${API_BASE_PATH}/decks/{deckId}.json`));
  assert.ok(paths.includes(`${API_BASE_PATH}/openapi.json`));
  assert.ok(index.endpoints.every((endpoint) => endpoint.method === 'GET'));
});

test('every deck has a matching file and no extra deck files exist', () => {
  const content = readJson<ApiContentResponse>(join(API_DIR, 'content.json'));
  const files = readdirSync(join(API_DIR, 'decks')).sort();
  assert.deepEqual(files, DECKS.map((deck) => `${deck.id}.json`).sort());

  for (const apiDeck of content.decks) {
    const response = readJson<ApiDeckResponse>(join(API_DIR, 'decks', `${apiDeck.id}.json`));
    assert.equal(response.apiVersion, API_VERSION);
    assert.equal(response.contentVersion, content.contentVersion);
    assert.deepEqual(response.deck, apiDeck);
  }
});

test('OpenAPI contract lists every endpoint and deck id', () => {
  const liveSpec = readJson<Record<string, any>>(join(API_DIR, 'openapi.json'));
  const repoSpec = readJson<Record<string, any>>(join(ROOT, 'api', 'openapi.json'));
  assert.deepEqual(liveSpec, repoSpec);

  assert.equal(liveSpec.openapi, '3.0.3');
  assert.equal(liveSpec.info.version, API_VERSION);
  assert.equal(liveSpec.servers[0].url, 'https://YOUR_DOMAIN/api/v1');
  assert.deepEqual(Object.keys(liveSpec.paths).sort(), [
    '/content.json',
    '/decks.json',
    '/decks/{deckId}.json',
    '/health.json',
    '/index.json',
  ]);

  const deckPath = liveSpec.paths['/decks/{deckId}.json'].get;
  assert.equal(deckPath.operationId, 'getDeck');
  assert.deepEqual(
    deckPath.parameters[0].schema.enum,
    DECKS.map((deck) => deck.id),
  );

  const schemas = liveSpec.components.schemas;
  assert.equal(schemas.DeckResponse.properties.deck.$ref, '#/components/schemas/Deck');
  assert.equal(schemas.Deck.properties.cards.items.$ref, '#/components/schemas/Card');
  assert.equal(schemas.ContentResponse.properties.decks.items.$ref, '#/components/schemas/Deck');
  assert.equal(schemas.ApiVersion.enum[0], API_VERSION);
  assert.equal(schemas.DecksResponse.properties.decks.items.$ref, '#/components/schemas/DeckSummary');

  // Every $ref must point at a defined schema.
  const refs = new Set<string>();
  const collectRefs = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(collectRefs);
    } else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (key === '$ref' && typeof child === 'string') refs.add(child);
        else collectRefs(child);
      }
    }
  };
  collectRefs(liveSpec);
  for (const ref of refs) {
    assert.match(ref, /^#\/components\/schemas\//);
    const name = ref.split('/').pop() as string;
    assert.ok(name in schemas, `missing schema for ${ref}`);
  }
});
