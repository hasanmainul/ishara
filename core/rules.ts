import { DECKS, TOTAL_CARDS, type PlayableCard } from './decks';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/** Convert any number to Bangla numerals. UI-only helper, safe on any platform. */
export function bn(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)]);
}

export const TEAM_COLORS = ['#E06A45', '#48A894', '#E6B047', '#A486D6'];

export const PASS_LIMIT = 3;
export const PASS_MIN = 0;
export const PASS_MAX = 10;
export const DEFAULT_DURATION = 90;
export const DURATION_OPTIONS = [60, 90, 120] as const;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;

/** Virtual deck: a random sample of cards from every real deck. */
export const RANDOM_DECK_ID = 'random';
export const RANDOM_COUNT_MIN = 1;
export const RANDOM_COUNT_MAX = TOTAL_CARDS;
export const DEFAULT_RANDOM_COUNT = 20;

export function defaultTeamName(index: number): string {
  return `দল ${bn(index + 1)}`;
}

export function teamNameFallback(name: string, index: number): string {
  return name.trim() || defaultTeamName(index);
}

/**
 * Stable card ID shared by the web game and the API. IDs never contain the
 * card text, so wording can be fixed without changing client-side history.
 */
export function cardId(deckId: string, zeroBasedIndex: number): string {
  return `${deckId}-${String(zeroBasedIndex + 1).padStart(2, '0')}`;
}

/** Fisher–Yates shuffle on a copied array. */
export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** All playable cards from the chosen decks, keeping a stable unique id. */
export function buildCardDeck(deckIds: string[]): PlayableCard[] {
  const selected = new Set(deckIds);
  const playable: PlayableCard[] = [];

  for (const deck of DECKS) {
    if (!selected.has(deck.id)) continue;
    deck.cards.forEach((card, index) => {
      playable.push({
        ...card,
        id: cardId(deck.id, index),
        deckId: deck.id,
      });
    });
  }

  return playable;
}

export function getDeck(deckId: string) {
  return DECKS.find((deck) => deck.id === deckId);
}

export function countCards(deckIds: string[]): number {
  const selected = new Set(deckIds);
  return DECKS.reduce(
    (sum, deck) => (selected.has(deck.id) ? sum + deck.cards.length : sum),
    0,
  );
}

/** Cards that will be in play: the random count, or every card of the chosen decks. */
export function selectedCardCount(deckIds: string[], randomCount: number): number {
  return deckIds.includes(RANDOM_DECK_ID) ? randomCount : countCards(deckIds);
}

export function clampRandomCount(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_RANDOM_COUNT;
  return Math.min(RANDOM_COUNT_MAX, Math.max(RANDOM_COUNT_MIN, Math.trunc(value)));
}

export function clampPassLimit(value: number): number {
  if (!Number.isFinite(value)) return PASS_LIMIT;
  return Math.min(PASS_MAX, Math.max(PASS_MIN, Math.trunc(value)));
}

/** Size class so long Bangla words and proverbs still fit on the playing card. */
export function wordSizeClass(word: string): 'short' | 'medium' | 'long' | 'xlong' {
  const length = [...word].length;
  if (length >= 24) return 'xlong';
  if (length >= 16) return 'long';
  if (length >= 9) return 'medium';
  return 'short';
}

export interface Standing<T> {
  team: T;
  index: number;
  rank: number;
  isWinner: boolean;
}

export interface StandingsResult<T> {
  standings: Standing<T>[];
  topScore: number;
  winners: Standing<T>[];
}

/**
 * Sort teams by score and give equal scores the same rank. A team is a winner
 * only when it has the top score and that score is above zero. With equal top
 * scores, every leader is marked as a joint winner.
 */
export function rankTeams<T extends { score: number }>(
  teams: ReadonlyArray<T>,
): StandingsResult<T> {
  const sorted = teams
    .map((team, index) => ({ team, index }))
    .sort((a, b) => b.team.score - a.team.score || a.index - b.index);

  const topScore = sorted[0]?.team.score ?? 0;
  const standings: Standing<T>[] = [];

  sorted.forEach((entry, position) => {
    const previous = standings[position - 1];
    // A zero score is not a shared achievement, so it keeps normal ordering.
    const rank =
      previous && entry.team.score > 0 && previous.team.score === entry.team.score
        ? previous.rank
        : position + 1;
    standings.push({
      ...entry,
      rank,
      isWinner: topScore > 0 && entry.team.score === topScore,
    });
  });

  return { standings, topScore, winners: standings.filter((entry) => entry.isWinner) };
}
