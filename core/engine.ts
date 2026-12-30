import { DECKS, type PlayableCard } from './decks';
import {
  DEFAULT_DURATION,
  DEFAULT_RANDOM_COUNT,
  MAX_TEAMS,
  MIN_TEAMS,
  PASS_LIMIT,
  RANDOM_DECK_ID,
  TEAM_COLORS,
  buildCardDeck,
  clampPassLimit,
  clampRandomCount,
  shuffle,
  teamNameFallback,
} from './rules';

export type Screen =
  | 'home'
  | 'cards'
  | 'setup'
  | 'ready'
  | 'playing'
  | 'roundEnd'
  | 'final';

export type CardStatus = 'correct' | 'passed';

export interface Team {
  name: string;
  color: string;
  score: number;
}

export interface RoundEntry {
  card: PlayableCard;
  status: CardStatus;
}

export interface GameState {
  screen: Screen;
  deckIds: string[];
  duration: number;
  teamCount: number;
  teamNames: string[];
  teams: Team[];
  currentTeamIndex: number;
  passLimit: number;
  randomCount: number;
  pool: PlayableCard[];
  drawPile: PlayableCard[];
  usedIds: string[];
  currentCard: PlayableCard | null;
  roundResults: RoundEntry[];
  timeLeft: number;
  roundEndsAt: number | null;
  passesLeft: number;
  turnCount: number;
  roundCardCount: number;
}

export type GameAction =
  | { type: 'GO_HOME' }
  | { type: 'GO_CARDS' }
  | { type: 'GO_SETUP'; deckId?: string }
  | { type: 'TOGGLE_DECK'; deckId: string }
  | { type: 'SET_RANDOM_COUNT'; count: number }
  | { type: 'SELECT_ALL_DECKS' }
  | { type: 'CLEAR_DECKS' }
  | { type: 'SET_DURATION'; duration: number }
  | { type: 'SET_PASS_LIMIT'; passLimit: number }
  | { type: 'SET_TEAM_COUNT'; teamCount: number }
  | { type: 'SET_TEAM_NAME'; index: number; name: string }
  | { type: 'START_GAME'; now: number }
  | { type: 'BACK_TO_SETUP' }
  | { type: 'BEGIN_ROUND'; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'MARK_CARD'; status: CardStatus; now: number }
  | { type: 'NEXT_TEAM' }
  | { type: 'PLAY_AGAIN' };

export const DEFAULT_TEAM_NAMES = ['লাল দল', 'সবুজ দল', 'হলুদ দল', 'বেগুনি দল'];

export function createInitialState(): GameState {
  return {
    screen: 'home',
    deckIds: DECKS.map((deck) => deck.id),
    duration: DEFAULT_DURATION,
    teamCount: 2,
    teamNames: [...DEFAULT_TEAM_NAMES],
    teams: [],
    currentTeamIndex: 0,
    passLimit: PASS_LIMIT,
    randomCount: DEFAULT_RANDOM_COUNT,
    pool: [],
    drawPile: [],
    usedIds: [],
    currentCard: null,
    roundResults: [],
    timeLeft: DEFAULT_DURATION,
    roundEndsAt: null,
    passesLeft: PASS_LIMIT,
    turnCount: 0,
    roundCardCount: 0,
  };
}

/**
 * Cards in play for one game. A random deck is a fresh shuffle of every card,
 * cut to the chosen count. Other decks give all their cards.
 */
function buildPool(deckIds: string[], randomCount: number): PlayableCard[] {
  if (deckIds.includes(RANDOM_DECK_ID)) {
    const allCards = buildCardDeck(DECKS.map((deck) => deck.id));
    return shuffle(allCards).slice(0, randomCount);
  }
  return buildCardDeck(deckIds);
}

/**
 * Draw the next card. Cards are never repeated until every card in the pool has
 * been used once. Then the pile is reshuffled and a new cycle starts.
 */
function drawNextCard(
  pool: PlayableCard[],
  drawPile: PlayableCard[],
  usedIds: string[],
): { card: PlayableCard; drawPile: PlayableCard[]; usedIds: string[] } {
  const nextUsed = [...usedIds];
  let pile = [...drawPile];

  if (pile.length === 0) {
    let fresh = pool.filter((card) => !nextUsed.includes(card.id));
    if (fresh.length === 0) {
      nextUsed.length = 0;
      fresh = pool;
    }
    pile = shuffle(fresh);
  }

  const card = pile.pop() as PlayableCard;
  nextUsed.push(card.id);

  return { card, drawPile: pile, usedIds: nextUsed };
}

function roundReset(state: GameState) {
  return {
    currentCard: null,
    roundResults: [] as RoundEntry[],
    timeLeft: state.duration,
    roundEndsAt: null,
    passesLeft: state.passLimit,
    roundCardCount: 0,
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'GO_HOME':
      return {
        ...state,
        screen: 'home',
        teams: [],
        currentTeamIndex: 0,
        currentCard: null,
        roundResults: [],
        roundEndsAt: null,
        pool: [],
        drawPile: [],
        usedIds: [],
      };

    case 'GO_CARDS':
      return { ...state, screen: 'cards' };

    case 'GO_SETUP': {
      const deckIds = action.deckId
        ? [action.deckId]
        : state.deckIds.length > 0
          ? state.deckIds
          : DECKS.map((deck) => deck.id);
      return {
        ...state,
        screen: 'setup',
        deckIds,
        teams: [],
        currentTeamIndex: 0,
        currentCard: null,
        roundResults: [],
        roundEndsAt: null,
        pool: [],
        drawPile: [],
        usedIds: [],
        roundCardCount: 0,
      };
    }

    case 'TOGGLE_DECK': {
      if (action.deckId === RANDOM_DECK_ID) {
        // The random deck is a full replacement for the regular decks.
        const isSelected = state.deckIds.includes(RANDOM_DECK_ID);
        return { ...state, deckIds: isSelected ? [] : [RANDOM_DECK_ID] };
      }
      // Picking a regular deck turns the random deck off.
      const regular = state.deckIds.filter((id) => id !== RANDOM_DECK_ID);
      const isSelected = regular.includes(action.deckId);
      return {
        ...state,
        deckIds: isSelected
          ? regular.filter((id) => id !== action.deckId)
          : [...regular, action.deckId],
      };
    }

    case 'SET_RANDOM_COUNT':
      return { ...state, randomCount: clampRandomCount(action.count) };

    case 'SELECT_ALL_DECKS':
      return { ...state, deckIds: DECKS.map((deck) => deck.id) };

    case 'CLEAR_DECKS':
      return { ...state, deckIds: [] };

    case 'SET_DURATION':
      return { ...state, duration: action.duration };

    case 'SET_PASS_LIMIT':
      return { ...state, passLimit: clampPassLimit(action.passLimit) };

    case 'SET_TEAM_COUNT':
      return {
        ...state,
        teamCount: Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, action.teamCount)),
      };

    case 'SET_TEAM_NAME': {
      const teamNames = [...state.teamNames];
      teamNames[action.index] = action.name;
      return { ...state, teamNames };
    }

    case 'START_GAME': {
      if (state.deckIds.length === 0) return state;
      const teamNames = Array.from({ length: state.teamCount }, (_, index) =>
        teamNameFallback(state.teamNames[index] ?? '', index),
      );
      const teams: Team[] = teamNames.map((name, index) => ({
        name,
        color: TEAM_COLORS[index],
        score: 0,
      }));
      const passLimit = clampPassLimit(state.passLimit);
      return {
        ...state,
        screen: 'ready',
        teamNames,
        teams,
        passLimit,
        currentTeamIndex: 0,
        pool: buildPool(state.deckIds, state.randomCount),
        drawPile: [],
        usedIds: [],
        turnCount: 0,
        ...roundReset(state),
        passesLeft: passLimit,
      };
    }

    case 'BACK_TO_SETUP': {
      if (state.teams.length === 0) return { ...state, screen: 'setup' };
      return {
        ...state,
        screen: 'setup',
        teamNames: state.teams.map((team) => team.name),
        teams: [],
        currentTeamIndex: 0,
        currentCard: null,
        roundResults: [],
        roundEndsAt: null,
        pool: [],
        drawPile: [],
        usedIds: [],
        roundCardCount: 0,
      };
    }

    case 'BEGIN_ROUND': {
      if (state.teams.length === 0) return state;
      const drawn = drawNextCard(state.pool, state.drawPile, state.usedIds);
      return {
        ...state,
        screen: 'playing',
        currentCard: drawn.card,
        drawPile: drawn.drawPile,
        usedIds: drawn.usedIds,
        roundResults: [],
        roundCardCount: 0,
        passesLeft: state.passLimit,
        timeLeft: state.duration,
        roundEndsAt: action.now + state.duration * 1000,
      };
    }

    case 'TICK': {
      if (state.screen !== 'playing' || state.roundEndsAt === null) return state;
      const remainingMs = state.roundEndsAt - action.now;
      if (remainingMs <= 0) {
        return {
          ...state,
          screen: 'roundEnd',
          timeLeft: 0,
          roundEndsAt: null,
          currentCard: null,
        };
      }
      return { ...state, timeLeft: remainingMs / 1000 };
    }

    case 'PAUSE': {
      // The page lost focus. Store the time left and clear the end time, so
      // the countdown holds still until RESUME sets a new end time.
      if (state.screen !== 'playing' || state.roundEndsAt === null) return state;
      const remainingMs = state.roundEndsAt - action.now;
      if (remainingMs <= 0) {
        return {
          ...state,
          screen: 'roundEnd',
          timeLeft: 0,
          roundEndsAt: null,
          currentCard: null,
        };
      }
      return { ...state, timeLeft: remainingMs / 1000, roundEndsAt: null };
    }

    case 'RESUME': {
      if (state.screen !== 'playing' || state.roundEndsAt !== null) return state;
      return { ...state, roundEndsAt: action.now + state.timeLeft * 1000 };
    }

    case 'MARK_CARD': {
      if (state.screen !== 'playing' || !state.currentCard) return state;

      // If the buzzer has already passed but the next tick has not run yet,
      // end the round instead of counting a late answer.
      if (state.roundEndsAt !== null && action.now >= state.roundEndsAt) {
        return {
          ...state,
          screen: 'roundEnd',
          timeLeft: 0,
          roundEndsAt: null,
          currentCard: null,
        };
      }

      if (action.status === 'passed' && state.passesLeft <= 0) return state;

      const card = state.currentCard;
      const drawn = drawNextCard(state.pool, state.drawPile, state.usedIds);
      const teams = state.teams.map((team, index) =>
        index === state.currentTeamIndex && action.status === 'correct'
          ? { ...team, score: team.score + 1 }
          : team,
      );

      return {
        ...state,
        teams,
        roundResults: [...state.roundResults, { card, status: action.status }],
        passesLeft:
          action.status === 'passed' ? state.passesLeft - 1 : state.passesLeft,
        roundCardCount: state.roundCardCount + 1,
        currentCard: drawn.card,
        drawPile: drawn.drawPile,
        usedIds: drawn.usedIds,
        turnCount: state.turnCount + 1,
      };
    }

    case 'NEXT_TEAM': {
      const nextIndex = state.currentTeamIndex + 1;
      if (nextIndex >= state.teams.length) {
        return {
          ...state,
          screen: 'final',
          currentCard: null,
          roundResults: [],
          roundEndsAt: null,
          pool: [],
          drawPile: [],
          usedIds: [],
        };
      }
      return {
        ...state,
        screen: 'ready',
        currentTeamIndex: nextIndex,
        ...roundReset(state),
      };
    }

    case 'PLAY_AGAIN': {
      return {
        ...state,
        screen: 'ready',
        teams: state.teams.map((team) => ({ ...team, score: 0 })),
        currentTeamIndex: 0,
        pool: buildPool(state.deckIds, state.randomCount),
        drawPile: [],
        usedIds: [],
        turnCount: 0,
        ...roundReset(state),
      };
    }

    default:
      return state;
  }
}
