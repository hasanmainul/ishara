import test from 'node:test';
import assert from 'node:assert/strict';
import { DECKS, TOTAL_CARDS } from '../core/decks';
import {
  createInitialState,
  gameReducer,
  type GameAction,
  type GameState,
} from '../core/engine';
import {
  DEFAULT_RANDOM_COUNT,
  MAX_TEAMS,
  MIN_TEAMS,
  PASS_LIMIT,
  PASS_MAX,
  PASS_MIN,
  RANDOM_COUNT_MAX,
  RANDOM_DECK_ID,
  TEAM_COLORS,
  cardId,
  clampRandomCount,
  rankTeams,
} from '../core/rules';

function apply(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

function newGame(options: { deckId?: string; teams?: number; duration?: number } = {}): GameState {
  let state = createInitialState();
  state = gameReducer(state, { type: 'GO_SETUP', deckId: options.deckId ?? 'food' });
  state = gameReducer(state, { type: 'SET_DURATION', duration: options.duration ?? 60 });
  if (options.teams !== undefined) {
    state = gameReducer(state, { type: 'SET_TEAM_COUNT', teamCount: options.teams });
  }
  return gameReducer(state, { type: 'START_GAME', now: 1_000 });
}

test('content has eight valid decks and 121 unique cards', () => {
  assert.equal(DECKS.length, 8);
  assert.equal(TOTAL_CARDS, 121);

  const deckIds = new Set(DECKS.map((deck) => deck.id));
  assert.equal(deckIds.size, DECKS.length);

  const cardIds = new Set<string>();
  for (const deck of DECKS) {
    assert.match(deck.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(deck.name.trim().length > 0);
    assert.ok(deck.tagline.trim().length > 0);
    assert.match(deck.accent, /^#[0-9a-fA-F]{6}$/);
    assert.match(deck.soft, /^#[0-9a-fA-F]{6}$/);
    assert.ok(deck.cards.length >= 15);

    const words = new Set<string>();
    deck.cards.forEach((card, index) => {
      const id = cardId(deck.id, index);
      assert.match(id, /^[a-z][a-z0-9-]*-\d{2}$/);
      assert.equal(cardIds.has(id), false, `duplicate card id: ${id}`);
      cardIds.add(id);
      assert.ok(card.word.trim().length > 0);
      assert.ok(card.hint.trim().length > 0);
      assert.equal(words.has(card.word), false, `duplicate word in ${deck.id}: ${card.word}`);
      words.add(card.word);
    });
  }

  assert.equal(cardIds.size, TOTAL_CARDS);
});

test('setup clamps team count, trims names and starts in the ready state', () => {
  let state = createInitialState();
  assert.equal(state.screen, 'home');

  state = apply(
    state,
    { type: 'GO_SETUP', deckId: 'food' },
    { type: 'SET_DURATION', duration: 60 },
    { type: 'SET_TEAM_COUNT', teamCount: 99 },
  );
  assert.equal(state.teamCount, MAX_TEAMS);

  state = apply(
    state,
    { type: 'SET_TEAM_COUNT', teamCount: 1 },
    { type: 'SET_TEAM_COUNT', teamCount: 3 },
    { type: 'SET_TEAM_NAME', index: 2, name: '  চাঁদের দল  ' },
    { type: 'START_GAME', now: 1_000 },
  );

  assert.equal(state.screen, 'ready');
  assert.deepEqual(state.deckIds, ['food']);
  assert.equal(state.teams.length, 3);
  assert.deepEqual(
    state.teams.map((team) => team.name),
    ['লাল দল', 'সবুজ দল', 'চাঁদের দল'],
  );
  assert.deepEqual(
    state.teams.map((team) => team.color),
    TEAM_COLORS.slice(0, 3),
  );
  assert.deepEqual(state.teams.map((team) => team.score), [0, 0, 0]);
  assert.equal(state.duration, 60);
  assert.equal(state.timeLeft, 60);
  assert.equal(state.passLimit, PASS_LIMIT);
  assert.equal(state.currentTeamIndex, 0);
  assert.equal(state.drawPile.length, 0);

  // An empty deck selection never starts a game.
  const empty = apply(createInitialState(), { type: 'GO_SETUP' }, { type: 'CLEAR_DECKS' });
  assert.equal(gameReducer(empty, { type: 'START_GAME', now: 1_000 }), empty);
});

test('begin round, correct answer, pass and pass limit', () => {
  let state = newGame({ deckId: 'food', teams: 2, duration: 60 });

  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 5_000 });
  assert.equal(state.screen, 'playing');
  assert.ok(state.currentCard);
  assert.equal(state.currentCard.deckId, 'food');
  assert.match(state.currentCard.id, /^food-\d{2}$/);
  assert.equal(state.timeLeft, 60);
  assert.equal(state.roundEndsAt, 65_000);
  assert.equal(state.passesLeft, PASS_LIMIT);
  assert.equal(state.roundResults.length, 0);

  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 5_100 });
  assert.equal(state.teams[0].score, 1);
  assert.equal(state.teams[1].score, 0);
  assert.equal(state.roundResults.length, 1);
  assert.equal(state.roundResults[0].status, 'correct');
  assert.equal(state.roundCardCount, 1);
  assert.equal(state.turnCount, 1);
  assert.equal(state.passesLeft, PASS_LIMIT);

  state = gameReducer(state, { type: 'MARK_CARD', status: 'passed', now: 5_200 });
  assert.equal(state.passesLeft, PASS_LIMIT - 1);
  assert.equal(state.teams[0].score, 1);
  assert.equal(state.roundResults.length, 2);

  state = apply(
    state,
    { type: 'MARK_CARD', status: 'passed', now: 5_300 },
    { type: 'MARK_CARD', status: 'passed', now: 5_400 },
  );
  assert.equal(state.passesLeft, 0);
  assert.equal(state.roundResults.length, 4);

  // No more passes once the limit is reached.
  const beforeExtraPass = state;
  state = gameReducer(state, { type: 'MARK_CARD', status: 'passed', now: 5_500 });
  assert.equal(state, beforeExtraPass);

  // Correct answers still work with zero passes left.
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 5_600 });
  assert.equal(state.teams[0].score, 2);
  assert.equal(state.roundResults.length, 5);
  assert.equal(new Set(state.roundResults.map((entry) => entry.card.id)).size, 5);
});

test('pass limit can be changed in setup, clamps to the range and resets each round', () => {
  let state = createInitialState();
  assert.equal(state.passLimit, PASS_LIMIT);

  state = apply(
    state,
    { type: 'GO_SETUP', deckId: 'food' },
    { type: 'SET_PASS_LIMIT', passLimit: -5 },
  );
  assert.equal(state.passLimit, PASS_MIN);

  state = gameReducer(state, { type: 'SET_PASS_LIMIT', passLimit: 99 });
  assert.equal(state.passLimit, PASS_MAX);

  state = apply(
    state,
    { type: 'SET_PASS_LIMIT', passLimit: 5.8 },
    { type: 'SET_DURATION', duration: 60 },
    { type: 'SET_TEAM_COUNT', teamCount: 2 },
    { type: 'START_GAME', now: 1_000 },
    { type: 'BEGIN_ROUND', now: 2_000 },
  );
  assert.equal(state.passLimit, 5);
  assert.equal(state.passesLeft, 5);

  for (let i = 0; i < 5; i += 1) {
    state = gameReducer(state, { type: 'MARK_CARD', status: 'passed', now: 2_100 + i });
  }
  assert.equal(state.passesLeft, 0);
  const beforeExtraPass = state;
  state = gameReducer(state, { type: 'MARK_CARD', status: 'passed', now: 2_500 });
  assert.equal(state, beforeExtraPass);

  // The next team gets the same chosen pass limit again.
  state = gameReducer(state, { type: 'TICK', now: 62_000 });
  state = gameReducer(state, { type: 'NEXT_TEAM' });
  assert.equal(state.passLimit, 5);
  assert.equal(state.passesLeft, 5);

  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 70_000 });
  assert.equal(state.passesLeft, 5);

  // A zero pass limit blocks passes from the start.
  let none = createInitialState();
  none = apply(
    none,
    { type: 'GO_SETUP', deckId: 'food' },
    { type: 'SET_PASS_LIMIT', passLimit: 0 },
    { type: 'SET_DURATION', duration: 60 },
    { type: 'START_GAME', now: 1_000 },
    { type: 'BEGIN_ROUND', now: 2_000 },
  );
  assert.equal(none.passesLeft, 0);
  const beforePass = none;
  assert.equal(
    gameReducer(none, { type: 'MARK_CARD', status: 'passed', now: 2_100 }),
    beforePass,
  );
});

test('cards do not repeat until every card in the selected deck is used', () => {
  let state = newGame({ deckId: 'food', teams: 2, duration: 60 });
  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 1_000 });
  const now = 2_000;

  for (let i = 0; i < 14; i += 1) {
    state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: now + i });
  }
  assert.equal(state.roundResults.length, 14);
  assert.ok(state.currentCard);

  const cycleOne = [
    ...state.roundResults.map((entry) => entry.card.id),
    state.currentCard.id,
  ];
  assert.equal(cycleOne.length, 15);
  assert.equal(new Set(cycleOne).size, 15);
  assert.ok(cycleOne.every((id) => id.startsWith('food-')));

  // The 15th answer empties the pile; the next card starts a fresh cycle.
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: now + 20 });
  assert.equal(state.roundResults.length, 15);
  assert.ok(state.currentCard);
  const firstOfCycleTwo = state.currentCard;
  assert.ok(firstOfCycleTwo.id.startsWith('food-'));

  for (let i = 0; i < 14; i += 1) {
    state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: now + 30 + i });
  }
  assert.ok(state.currentCard);

  // results[15...] start with firstOfCycleTwo.id, then the next 13 cards;
  // currentCard is the 15th card of the second cycle.
  const cycleTwo = [
    ...state.roundResults.slice(15).map((entry) => entry.card.id),
    state.currentCard.id,
  ];
  assert.equal(cycleTwo[0], firstOfCycleTwo.id);
  assert.equal(cycleTwo.length, 15);
  assert.equal(new Set(cycleTwo).size, 15);
  assert.ok(cycleTwo.every((id) => id.startsWith('food-')));
});

test('timer is based on wall-clock time and late answers do not count', () => {
  let state = newGame({ deckId: 'food', teams: 2, duration: 60 });
  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 2_000 });
  assert.equal(state.roundEndsAt, 62_000);

  state = gameReducer(state, { type: 'TICK', now: 61_999 });
  assert.equal(state.screen, 'playing');
  assert.ok(state.timeLeft > 0 && state.timeLeft < 0.0011);

  state = gameReducer(state, { type: 'TICK', now: 62_000 });
  assert.equal(state.screen, 'roundEnd');
  assert.equal(state.timeLeft, 0);
  assert.equal(state.roundEndsAt, null);
  assert.equal(state.currentCard, null);

  // A mark after the buzzer changes nothing.
  const ended = state;
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 62_000 });
  assert.equal(state, ended);

  // A mark that arrives after the end time ends the round without a point,
  // even when the interval tick has not run yet.
  let late = newGame({ deckId: 'food', teams: 2, duration: 60 });
  late = gameReducer(late, { type: 'BEGIN_ROUND', now: 2_000 });
  late = gameReducer(late, { type: 'MARK_CARD', status: 'correct', now: 62_000 });
  assert.equal(late.screen, 'roundEnd');
  assert.equal(late.teams[0].score, 0);
  assert.equal(late.roundResults.length, 0);
});

test('timer pauses when the page loses focus and resumes with the time left', () => {
  let state = newGame({ deckId: 'food', teams: 2, duration: 60 });
  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 2_000 });
  state = gameReducer(state, { type: 'TICK', now: 12_000 });
  assert.equal(state.timeLeft, 50);

  state = gameReducer(state, { type: 'PAUSE', now: 12_000 });
  assert.equal(state.roundEndsAt, null);
  assert.equal(state.timeLeft, 50);

  // Ticks and a second PAUSE while paused change nothing.
  const paused = state;
  state = gameReducer(state, { type: 'TICK', now: 300_000 });
  assert.equal(state, paused);
  state = gameReducer(state, { type: 'PAUSE', now: 300_000 });
  assert.equal(state, paused);

  // The card still counts as correct while paused.
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 300_000 });
  assert.equal(state.screen, 'playing');
  assert.equal(state.teams[0].score, 1);

  // Resume gives back the time that was left at PAUSE.
  state = gameReducer(state, { type: 'RESUME', now: 400_000 });
  assert.equal(state.roundEndsAt, 450_000);
  state = gameReducer(state, { type: 'TICK', now: 449_500 });
  assert.equal(state.screen, 'playing');
  assert.equal(state.timeLeft, 0.5);
  state = gameReducer(state, { type: 'TICK', now: 450_000 });
  assert.equal(state.screen, 'roundEnd');
  assert.equal(state.timeLeft, 0);
});

test('teams take turns, reach the final screen and can play again', () => {
  let state = newGame({ deckId: 'food', teams: 2, duration: 60 });
  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 1_000 });
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 1_100 });
  state = gameReducer(state, { type: 'TICK', now: 61_000 });
  assert.equal(state.screen, 'roundEnd');
  assert.equal(state.roundResults.length, 1);

  state = gameReducer(state, { type: 'NEXT_TEAM' });
  assert.equal(state.screen, 'ready');
  assert.equal(state.currentTeamIndex, 1);
  assert.equal(state.currentCard, null);
  assert.deepEqual(state.roundResults, []);
  assert.equal(state.timeLeft, 60);
  assert.equal(state.passesLeft, PASS_LIMIT);
  assert.equal(state.roundCardCount, 0);

  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 70_000 });
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 70_100 });
  state = gameReducer(state, { type: 'TICK', now: 130_000 });
  assert.equal(state.screen, 'roundEnd');

  state = gameReducer(state, { type: 'NEXT_TEAM' });
  assert.equal(state.screen, 'final');
  assert.deepEqual(state.teams.map((team) => team.score), [1, 1]);
  assert.equal(state.currentCard, null);
  assert.equal(state.roundResults.length, 0);

  state = gameReducer(state, { type: 'PLAY_AGAIN' });
  assert.equal(state.screen, 'ready');
  assert.equal(state.currentTeamIndex, 0);
  assert.deepEqual(state.teams.map((team) => team.score), [0, 0]);
  assert.equal(state.currentCard, null);
  assert.deepEqual(state.roundResults, []);
  assert.deepEqual(state.drawPile, []);
  assert.deepEqual(state.usedIds, []);
  assert.equal(state.timeLeft, 60);
  assert.equal(state.roundEndsAt, null);
  assert.equal(state.passesLeft, PASS_LIMIT);
});

test('team count boundaries come from shared rules', () => {
  assert.equal(MIN_TEAMS, 2);
  assert.equal(MAX_TEAMS, 4);
  assert.equal(TEAM_COLORS.length, MAX_TEAMS);
});

test('rankTeams shares ranks for tied scores and only awards winners above zero', () => {
  const tie = rankTeams([
    { name: 'ক', score: 2 },
    { name: 'খ', score: 2 },
    { name: 'গ', score: 1 },
    { name: 'ঘ', score: 1 },
    { name: 'ঙ', score: 0 },
  ]);
  assert.equal(tie.topScore, 2);
  assert.deepEqual(tie.winners.map((entry) => entry.team.name), ['ক', 'খ']);
  assert.deepEqual(tie.standings.map((entry) => entry.rank), [1, 1, 3, 3, 5]);
  assert.deepEqual(tie.standings.map((entry) => entry.isWinner), [true, true, false, false, false]);

  const single = rankTeams([
    { name: 'ক', score: 0 },
    { name: 'খ', score: 3 },
  ]);
  assert.equal(single.topScore, 3);
  assert.deepEqual(single.standings.map((entry) => entry.team.name), ['খ', 'ক']);
  assert.deepEqual(single.standings.map((entry) => entry.rank), [1, 2]);
  assert.deepEqual(single.winners.map((entry) => entry.team.name), ['খ']);

  const allZero = rankTeams([
    { name: 'ক', score: 0 },
    { name: 'খ', score: 0 },
    { name: 'গ', score: 0 },
  ]);
  assert.equal(allZero.topScore, 0);
  assert.equal(allZero.winners.length, 0);
  assert.deepEqual(allZero.standings.map((entry) => entry.rank), [1, 2, 3]);
  assert.ok(allZero.standings.every((entry) => !entry.isWinner));
});

test('random deck uses the chosen count and reshuffles the same pool', () => {
  let state = createInitialState();
  assert.equal(state.randomCount, DEFAULT_RANDOM_COUNT);
  assert.equal(clampRandomCount(Number.NaN), DEFAULT_RANDOM_COUNT);

  state = gameReducer(state, { type: 'GO_SETUP', deckId: RANDOM_DECK_ID });
  assert.deepEqual(state.deckIds, [RANDOM_DECK_ID]);

  state = gameReducer(state, { type: 'SET_RANDOM_COUNT', count: 12 });
  assert.equal(state.randomCount, 12);
  state = gameReducer(state, { type: 'SET_RANDOM_COUNT', count: 0 });
  assert.equal(state.randomCount, 1);
  state = gameReducer(state, { type: 'SET_RANDOM_COUNT', count: 9999 });
  assert.equal(state.randomCount, RANDOM_COUNT_MAX);
  state = gameReducer(state, { type: 'SET_RANDOM_COUNT', count: 7.9 });
  assert.equal(state.randomCount, 7);

  // The random deck and the regular decks are exclusive.
  let mixed = gameReducer(state, { type: 'TOGGLE_DECK', deckId: 'food' });
  assert.deepEqual(mixed.deckIds, ['food']);
  mixed = gameReducer(mixed, { type: 'TOGGLE_DECK', deckId: RANDOM_DECK_ID });
  assert.deepEqual(mixed.deckIds, [RANDOM_DECK_ID]);
  mixed = gameReducer(mixed, { type: 'TOGGLE_DECK', deckId: RANDOM_DECK_ID });
  assert.deepEqual(mixed.deckIds, []);

  state = gameReducer(state, { type: 'SET_RANDOM_COUNT', count: 8 });
  state = gameReducer(state, { type: 'START_GAME', now: 1_000 });
  assert.equal(state.screen, 'ready');
  assert.equal(state.pool.length, 8);
  assert.equal(new Set(state.pool.map((card) => card.id)).size, 8);

  state = gameReducer(state, { type: 'BEGIN_ROUND', now: 2_000 });
  const firstCycle = [state.currentCard?.id];
  for (let i = 0; i < 7; i += 1) {
    state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 2_100 + i });
    firstCycle.push(state.currentCard?.id);
  }
  assert.equal(new Set(firstCycle).size, 8);
  assert.ok(firstCycle.every((id) => state.pool.some((card) => card.id === id)));

  // After the 8th card, the next draw starts a new cycle with the same 8 cards.
  state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 2_200 });
  const secondCycle = [state.currentCard?.id];
  for (let i = 0; i < 7; i += 1) {
    state = gameReducer(state, { type: 'MARK_CARD', status: 'correct', now: 2_201 + i });
    secondCycle.push(state.currentCard?.id);
  }
  assert.equal(new Set(secondCycle).size, 8);
  assert.deepEqual([...secondCycle].sort(), [...firstCycle].sort());

  // Play again builds a fresh random pool with the same count.
  state = gameReducer(state, { type: 'PLAY_AGAIN' });
  assert.equal(state.pool.length, 8);
  assert.equal(new Set(state.pool.map((card) => card.id)).size, 8);
});

test('cards review screen opens from home and returns home', () => {
  let state = createInitialState();
  state = gameReducer(state, { type: 'GO_CARDS' });
  assert.equal(state.screen, 'cards');
  state = gameReducer(state, { type: 'GO_HOME' });
  assert.equal(state.screen, 'home');
});
