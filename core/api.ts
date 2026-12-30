import type { DeckIconName } from './decks';

/**
 * Public content API contract, version 1. These types are the TypeScript
 * mirror of `api/openapi.json`. The API is read-only JSON, generated from
 * `core/decks.ts` by `scripts/export-api.ts`.
 */
export const API_VERSION = 'v1' as const;

export const API_BASE_PATH = `/api/${API_VERSION}` as const;

export interface ApiCard {
  id: string;
  word: string;
  hint: string;
}

interface ApiDeckBase {
  id: string;
  name: string;
  tagline: string;
  icon: DeckIconName;
  accent: string;
  soft: string;
  cardCount: number;
}

/** Light deck entry used by the deck list. */
export interface ApiDeckSummary extends ApiDeckBase {
  sampleWords: string[];
}

/** Full deck with every playable card. */
export interface ApiDeck extends ApiDeckBase {
  cards: ApiCard[];
}

export interface ApiEndpoint {
  method: 'GET';
  path: string;
  description: string;
}

export interface ApiIndexResponse {
  apiVersion: typeof API_VERSION;
  name: string;
  contentVersion: string;
  docs: string;
  endpoints: ApiEndpoint[];
}

export interface ApiHealthResponse {
  status: 'ok';
  apiVersion: typeof API_VERSION;
  contentVersion: string;
}

export interface ApiDecksResponse {
  apiVersion: typeof API_VERSION;
  contentVersion: string;
  deckCount: number;
  totalCards: number;
  decks: ApiDeckSummary[];
}

export interface ApiDeckResponse {
  apiVersion: typeof API_VERSION;
  contentVersion: string;
  deck: ApiDeck;
}

export interface ApiContentDefaults {
  durationSeconds: number;
  passLimit: number;
  durations: number[];
  minTeams: number;
  maxTeams: number;
  teamColors: string[];
}

/** Everything a client needs to play offline, in one request. */
export interface ApiContentResponse {
  apiVersion: typeof API_VERSION;
  contentVersion: string;
  defaults: ApiContentDefaults;
  decks: ApiDeck[];
}
