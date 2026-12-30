/**
 * Builds the static, versioned content API from `core/decks.ts`.
 *
 * Outputs:
 *   public/api/v1/index.json
 *   public/api/v1/health.json
 *   public/api/v1/content.json
 *   public/api/v1/decks.json
 *   public/api/v1/decks/<deckId>.json
 *   public/api/v1/openapi.json
 *   api/openapi.json
 *
 * The files in public/ are served by Vite and by any static host. Native
 * clients (for example iOS) can fetch and cache them without a server process.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  API_BASE_PATH,
  API_VERSION,
  type ApiCard,
  type ApiContentDefaults,
  type ApiContentResponse,
  type ApiDeck,
  type ApiDeckResponse,
  type ApiDecksResponse,
  type ApiDeckSummary,
  type ApiEndpoint,
  type ApiHealthResponse,
  type ApiIndexResponse,
} from '../core/api';
import { DECKS, TOTAL_CARDS, type DeckIconName } from '../core/decks';
import {
  DEFAULT_DURATION,
  DURATION_OPTIONS,
  MAX_TEAMS,
  MIN_TEAMS,
  PASS_LIMIT,
  TEAM_COLORS,
  cardId,
} from '../core/rules';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_API_DIR = join(ROOT, 'public', API_BASE_PATH);
const REPO_SPEC_PATH = join(ROOT, 'api', 'openapi.json');

const ICON_NAMES: DeckIconName[] = [
  'moon',
  'sparkles',
  'landmark',
  'trophy',
  'map',
  'pot',
  'coffee',
  'quote',
];

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function writeJson(filePath: string, value: unknown): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

/** Fail generation when content is not valid for API clients. */
function validateContent(): void {
  const errors: string[] = [];
  const deckIds = new Set<string>();
  const allCardIds = new Set<string>();

  if (DECKS.length === 0) errors.push('At least one deck is required.');

  for (const deck of DECKS) {
    const label = deck.id || '(missing deck id)';
    if (!/^[a-z][a-z0-9-]*$/.test(deck.id)) {
      errors.push(`Deck "${label}": id must use lowercase letters, digits and hyphens.`);
    }
    if (deckIds.has(deck.id)) errors.push(`Deck "${label}": duplicate deck id.`);
    deckIds.add(deck.id);

    if (!deck.name.trim()) errors.push(`Deck "${label}": name is empty.`);
    if (!deck.tagline.trim()) errors.push(`Deck "${label}": tagline is empty.`);
    if (!ICON_NAMES.includes(deck.icon)) errors.push(`Deck "${label}": unknown icon.`);
    if (!/^#[0-9a-fA-F]{6}$/.test(deck.accent)) {
      errors.push(`Deck "${label}": accent must be a 6-digit hex color.`);
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(deck.soft)) {
      errors.push(`Deck "${label}": soft must be a 6-digit hex color.`);
    }
    if (deck.cards.length === 0) errors.push(`Deck "${label}": at least one card is required.`);

    const words = new Set<string>();
    deck.cards.forEach((card, index) => {
      const id = cardId(deck.id, index);
      const cardLabel = `${label}/${id}`;
      if (allCardIds.has(id)) errors.push(`Card "${cardLabel}": duplicate card id.`);
      allCardIds.add(id);
      if (!card.word.trim()) errors.push(`Card "${cardLabel}": word is empty.`);
      if (!card.hint.trim()) errors.push(`Card "${cardLabel}": hint is empty.`);
      if (words.has(card.word.trim())) errors.push(`Card "${cardLabel}": duplicate word in deck.`);
      words.add(card.word.trim());
    });
  }

  const cardCount = DECKS.reduce((sum, deck) => sum + deck.cards.length, 0);
  if (cardCount !== TOTAL_CARDS) errors.push('TOTAL_CARDS does not match the deck contents.');

  if (errors.length > 0) {
    throw new Error(`API content validation failed:\n- ${errors.join('\n- ')}`);
  }
}

function buildApiDecks(): { apiDecks: ApiDeck[]; summaries: ApiDeckSummary[] } {
  const apiDecks: ApiDeck[] = DECKS.map((deck) => {
    const cards: ApiCard[] = deck.cards.map((card, index) => ({
      id: cardId(deck.id, index),
      word: card.word,
      hint: card.hint,
    }));
    return {
      id: deck.id,
      name: deck.name,
      tagline: deck.tagline,
      icon: deck.icon,
      accent: deck.accent,
      soft: deck.soft,
      cardCount: cards.length,
      cards,
    };
  });

  const summaries: ApiDeckSummary[] = apiDecks.map((deck) => ({
    id: deck.id,
    name: deck.name,
    tagline: deck.tagline,
    icon: deck.icon,
    accent: deck.accent,
    soft: deck.soft,
    cardCount: deck.cardCount,
    sampleWords: deck.cards.slice(0, 3).map((card) => card.word),
  }));

  return { apiDecks, summaries };
}

/** OpenAPI 3.0.3 document. JSON is valid OpenAPI and easy to import into iOS tools. */
function buildOpenApi(deckIds: string[], contentVersion: string): Record<string, unknown> {
  const schemaRef = (name: string) => ({ $ref: `#/components/schemas/${name}` });

  const jsonResponse = (description: string, schemaName: string) => ({
    description,
    content: {
      'application/json': {
        schema: schemaRef(schemaName),
      },
    },
  });

  const deckBaseProperties = {
    id: { type: 'string', example: deckIds[0] },
    name: { type: 'string', example: 'প্রবাদ ও কথা' },
    tagline: { type: 'string', example: 'চিরচেনা প্রবাদ, যাকে ইশারায় ফুটিয়ে তুলতে হবে।' },
    icon: { type: 'string', enum: ICON_NAMES },
    accent: { type: 'string', example: '#86571D' },
    soft: { type: 'string', example: '#F0E2CD' },
    cardCount: { type: 'integer', minimum: 1 },
  };
  const deckBaseRequired = ['id', 'name', 'tagline', 'icon', 'accent', 'soft', 'cardCount'];

  return {
    openapi: '3.0.3',
    info: {
      title: 'ইশারা Content API',
      version: API_VERSION,
      description:
        'Read-only, versioned content API for the ইশারা Bangla charades game. It serves decks, cards and game defaults as static JSON. Gameplay runs on the client, so players can keep playing offline after caching /content.json.',
    },
    servers: [
      {
        url: 'https://YOUR_DOMAIN/api/v1',
        description:
          'Replace YOUR_DOMAIN with the host that serves the built web app. Keep the /api/v1 path.',
      },
    ],
    tags: [
      { name: 'Content', description: 'Decks, cards and default game settings.' },
      { name: 'System', description: 'Health, version and API contract.' },
    ],
    paths: {
      '/index.json': {
        get: {
          tags: ['System'],
          operationId: 'getApiIndex',
          summary: 'API index',
          description: 'Lists the available endpoints and the current content version.',
          responses: {
            '200': jsonResponse('API index.', 'ApiIndex'),
          },
        },
      },
      '/health.json': {
        get: {
          tags: ['System'],
          operationId: 'getHealth',
          summary: 'Health check',
          description: 'Small response for uptime checks and connectivity tests.',
          responses: {
            '200': jsonResponse('Service is reachable.', 'HealthResponse'),
          },
        },
      },
      '/content.json': {
        get: {
          tags: ['Content'],
          operationId: 'getContent',
          summary: 'All decks, cards and defaults',
          description:
            'Use this single request for an offline-first client. Cache the response and refresh when the content version changes.',
          responses: {
            '200': jsonResponse('Complete game content.', 'ContentResponse'),
          },
        },
      },
      '/decks.json': {
        get: {
          tags: ['Content'],
          operationId: 'listDecks',
          summary: 'Deck summaries',
          description: 'Light deck list for a category picker. It does not include all cards.',
          responses: {
            '200': jsonResponse('Deck summaries.', 'DecksResponse'),
          },
        },
      },
      '/decks/{deckId}.json': {
        get: {
          tags: ['Content'],
          operationId: 'getDeck',
          summary: 'One full deck',
          description: 'Returns one deck with every card. Use an id from /decks.json.',
          parameters: [
            {
              name: 'deckId',
              in: 'path',
              required: true,
              description: 'Stable deck id, for example "proverbs".',
              schema: { type: 'string', enum: deckIds },
            },
          ],
          responses: {
            '200': jsonResponse('One full deck.', 'DeckResponse'),
            '404': {
              description:
                'No deck exists for this id. Vite dev and preview return a plain 404. Some production hosts may answer with an HTML error page or an HTML 200 fallback; exclude /api/* from SPA rewrites, or check the Content-Type and treat non-JSON as not found.',
            },
          },
        },
      },
    },
    components: {
      schemas: {
        ApiVersion: {
          type: 'string',
          enum: [API_VERSION],
          default: API_VERSION,
          description: 'API contract version. The path segment and this field match.',
        },
        ContentVersion: {
          type: 'string',
          description:
            'Opaque content fingerprint such as "sha256:...". Fetch new content when this value changes.',
          example: contentVersion,
        },
        ApiEndpoint: {
          type: 'object',
          additionalProperties: false,
          required: ['method', 'path', 'description'],
          properties: {
            method: { type: 'string', enum: ['GET'] },
            path: { type: 'string', example: `${API_BASE_PATH}/content.json` },
            description: { type: 'string' },
          },
        },
        ApiIndex: {
          type: 'object',
          additionalProperties: false,
          required: ['apiVersion', 'name', 'contentVersion', 'docs', 'endpoints'],
          properties: {
            apiVersion: schemaRef('ApiVersion'),
            name: { type: 'string', example: 'ইশারা' },
            contentVersion: schemaRef('ContentVersion'),
            docs: { type: 'string', example: `${API_BASE_PATH}/openapi.json` },
            endpoints: { type: 'array', items: schemaRef('ApiEndpoint') },
          },
        },
        HealthResponse: {
          type: 'object',
          additionalProperties: false,
          required: ['status', 'apiVersion', 'contentVersion'],
          properties: {
            status: { type: 'string', enum: ['ok'] },
            apiVersion: schemaRef('ApiVersion'),
            contentVersion: schemaRef('ContentVersion'),
          },
        },
        Card: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'word', 'hint'],
          properties: {
            id: {
              type: 'string',
              description: 'Stable card id in the form <deckId>-<two digits>.',
              example: 'proverbs-01',
            },
            word: { type: 'string', description: 'Bangla word, name or proverb to act out.' },
            hint: { type: 'string', description: 'Short Bangla clue shown to the actor.' },
          },
        },
        DeckSummary: {
          type: 'object',
          additionalProperties: false,
          required: [...deckBaseRequired, 'sampleWords'],
          properties: {
            ...deckBaseProperties,
            sampleWords: {
              type: 'array',
              items: { type: 'string' },
              description: 'First three words of the deck, for previews.',
            },
          },
        },
        Deck: {
          type: 'object',
          additionalProperties: false,
          required: [...deckBaseRequired, 'cards'],
          properties: {
            ...deckBaseProperties,
            cards: { type: 'array', items: schemaRef('Card'), minItems: 1 },
          },
        },
        DecksResponse: {
          type: 'object',
          additionalProperties: false,
          required: ['apiVersion', 'contentVersion', 'deckCount', 'totalCards', 'decks'],
          properties: {
            apiVersion: schemaRef('ApiVersion'),
            contentVersion: schemaRef('ContentVersion'),
            deckCount: { type: 'integer', minimum: 0 },
            totalCards: { type: 'integer', minimum: 0 },
            decks: { type: 'array', items: schemaRef('DeckSummary') },
          },
        },
        DeckResponse: {
          type: 'object',
          additionalProperties: false,
          required: ['apiVersion', 'contentVersion', 'deck'],
          properties: {
            apiVersion: schemaRef('ApiVersion'),
            contentVersion: schemaRef('ContentVersion'),
            deck: schemaRef('Deck'),
          },
        },
        ContentDefaults: {
          type: 'object',
          additionalProperties: false,
          required: [
            'durationSeconds',
            'passLimit',
            'durations',
            'minTeams',
            'maxTeams',
            'teamColors',
          ],
          properties: {
            durationSeconds: { type: 'integer', minimum: 1 },
            passLimit: { type: 'integer', minimum: 0 },
            durations: { type: 'array', items: { type: 'integer', minimum: 1 } },
            minTeams: { type: 'integer', minimum: 2 },
            maxTeams: { type: 'integer', minimum: 2 },
            teamColors: {
              type: 'array',
              items: { type: 'string' },
              description: 'Team accent colors in team order (first team first).',
            },
          },
        },
        ContentResponse: {
          type: 'object',
          additionalProperties: false,
          required: ['apiVersion', 'contentVersion', 'defaults', 'decks'],
          properties: {
            apiVersion: schemaRef('ApiVersion'),
            contentVersion: schemaRef('ContentVersion'),
            defaults: schemaRef('ContentDefaults'),
            decks: { type: 'array', items: schemaRef('Deck') },
          },
        },
      },
    },
  };
}

function main(): void {
  validateContent();
  const { apiDecks, summaries } = buildApiDecks();
  const deckIds = apiDecks.map((deck) => deck.id);
  const totalCards = apiDecks.reduce((sum, deck) => sum + deck.cardCount, 0);

  const defaults: ApiContentDefaults = {
    durationSeconds: DEFAULT_DURATION,
    passLimit: PASS_LIMIT,
    durations: [...DURATION_OPTIONS],
    minTeams: MIN_TEAMS,
    maxTeams: MAX_TEAMS,
    teamColors: [...TEAM_COLORS],
  };

  // The content version covers defaults and cards, so a change in either
  // produces a new value that clients can detect.
  const contentVersion = `sha256:${sha256(JSON.stringify({ defaults, decks: apiDecks }))}`;

  const endpoints: ApiEndpoint[] = [
    {
      method: 'GET',
      path: `${API_BASE_PATH}/index.json`,
      description: 'This index: API version, content version and endpoint list.',
    },
    {
      method: 'GET',
      path: `${API_BASE_PATH}/health.json`,
      description: 'Small health check with API version and content version.',
    },
    {
      method: 'GET',
      path: `${API_BASE_PATH}/content.json`,
      description: 'Every deck with all cards, plus default game settings. Best for offline caching.',
    },
    {
      method: 'GET',
      path: `${API_BASE_PATH}/decks.json`,
      description: 'Deck summaries with sample words, without full card lists.',
    },
    {
      method: 'GET',
      path: `${API_BASE_PATH}/decks/{deckId}.json`,
      description: 'One full deck. Replace {deckId} with an id from decks.json.',
    },
    {
      method: 'GET',
      path: `${API_BASE_PATH}/openapi.json`,
      description: 'OpenAPI 3.0.3 contract for this API.',
    },
  ];

  const index: ApiIndexResponse = {
    apiVersion: API_VERSION,
    name: 'ইশারা',
    contentVersion,
    docs: `${API_BASE_PATH}/openapi.json`,
    endpoints,
  };

  const health: ApiHealthResponse = {
    status: 'ok',
    apiVersion: API_VERSION,
    contentVersion,
  };

  const decksResponse: ApiDecksResponse = {
    apiVersion: API_VERSION,
    contentVersion,
    deckCount: apiDecks.length,
    totalCards,
    decks: summaries,
  };

  const content: ApiContentResponse = {
    apiVersion: API_VERSION,
    contentVersion,
    defaults,
    decks: apiDecks,
  };

  rmSync(PUBLIC_API_DIR, { recursive: true, force: true });
  mkdirSync(join(PUBLIC_API_DIR, 'decks'), { recursive: true });

  writeJson(join(PUBLIC_API_DIR, 'index.json'), index);
  writeJson(join(PUBLIC_API_DIR, 'health.json'), health);
  writeJson(join(PUBLIC_API_DIR, 'content.json'), content);
  writeJson(join(PUBLIC_API_DIR, 'decks.json'), decksResponse);

  for (const deck of apiDecks) {
    const response: ApiDeckResponse = {
      apiVersion: API_VERSION,
      contentVersion,
      deck,
    };
    writeJson(join(PUBLIC_API_DIR, 'decks', `${deck.id}.json`), response);
  }

  const spec = buildOpenApi(deckIds, contentVersion);
  writeJson(join(PUBLIC_API_DIR, 'openapi.json'), spec);
  writeJson(REPO_SPEC_PATH, spec);

  console.log(
    [
      `Exported ইশারা Content API ${API_VERSION}`,
      `  decks: ${apiDecks.length}`,
      `  cards: ${totalCards}`,
      `  contentVersion: ${contentVersion}`,
      `  API files: public${API_BASE_PATH}/`,
      `  OpenAPI: api/openapi.json`,
    ].join('\n'),
  );
}

main();
