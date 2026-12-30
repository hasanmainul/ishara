import { useRef, useState, type CSSProperties, type Dispatch } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Hand,
  Minus,
  Plus,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Alpona } from '../components/Alpona';
import { DeckIcon } from '../components/DeckIcon';
import { DECKS, TOTAL_CARDS } from '../../core/decks';
import type { GameAction, GameState } from '../../core/engine';
import {
  DURATION_OPTIONS,
  MAX_TEAMS,
  MIN_TEAMS,
  PASS_MAX,
  PASS_MIN,
  RANDOM_COUNT_MAX,
  RANDOM_COUNT_MIN,
  RANDOM_DECK_ID,
  TEAM_COLORS,
  bn,
  clampRandomCount,
  defaultTeamName,
  selectedCardCount,
} from '../../core/rules';

interface SetupScreenProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

const RANDOM_PRESETS = [10, 20, 30, 50];
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Accept Bangla or English digits in the count field. */
function parseCount(raw: string): number {
  const ascii = raw.replace(/[০-৯]/g, (digit) => String(BN_DIGITS.indexOf(digit)));
  return Number(ascii);
}

export function SetupScreen({ state, dispatch }: SetupScreenProps) {
  const selected = new Set(state.deckIds);
  const isRandom = selected.has(RANDOM_DECK_ID);
  const allSelected = state.deckIds.length === DECKS.length;
  const totalWords = selectedCardCount(state.deckIds, state.randomCount);
  const selectedDeckCount = state.deckIds.length;
  const [randomInput, setRandomInput] = useState(String(state.randomCount));
  const panelRef = useRef<HTMLElement>(null);

  const showRules = () => {
    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chooseRandomDeck = () => {
    if (!isRandom) dispatch({ type: 'TOGGLE_DECK', deckId: RANDOM_DECK_ID });
  };

  const applyRandomCount = (value: number) => {
    const count = clampRandomCount(value);
    setRandomInput(String(count));
    chooseRandomDeck();
    dispatch({ type: 'SET_RANDOM_COUNT', count });
  };

  const handleRandomInput = (raw: string) => {
    setRandomInput(raw);
    const parsed = parseCount(raw);
    if (raw.trim() === '' || !Number.isInteger(parsed)) return;
    if (parsed < RANDOM_COUNT_MIN || parsed > RANDOM_COUNT_MAX) return;
    chooseRandomDeck();
    dispatch({ type: 'SET_RANDOM_COUNT', count: parsed });
  };

  const handleRandomBlur = () => {
    const parsed = parseCount(randomInput);
    if (randomInput.trim() === '' || !Number.isFinite(parsed)) {
      setRandomInput(String(state.randomCount));
      return;
    }
    applyRandomCount(parsed);
  };

  return (
    <div className="setup-page">
      <header className="container setup-header">
        <button
          type="button"
          className="btn btn-ghost btn-sm setup-back"
          onClick={() => dispatch({ type: 'GO_HOME' })}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          শুরুতে ফিরে যাও
        </button>

        <button
          type="button"
          className="mini-brand setup-brand"
          onClick={() => dispatch({ type: 'GO_HOME' })}
          aria-label="ইশারা — শুরুতে ফিরে যাও"
        >
          <span className="mini-brand-seal">
            <Hand size={18} strokeWidth={2.2} aria-hidden="true" />
          </span>
          ইশারা
        </button>

        <ol className="setup-steps" aria-label="খেলার ধাপ">
          <li className="is-active">
            <span>১</span> ডেক ও দল
          </li>
          <li>
            <span>২</span> রেডি
          </li>
          <li>
            <span>৩</span> খেলা
          </li>
        </ol>
      </header>

      <main className="container setup-main">
        <div className="setup-intro">
          <div>
            <span className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              প্রথম ধাপ
            </span>
            <h1>কোন ডেক নিয়ে খেলবেন?</h1>
            <p>
              একটি বা একাধিক ডেক বাছুন, অথবা র‍্যান্ডম ডেক বেছে নাও—কতটি কার্ড
              খেলবে, সেটা তুমিই ঠিক করবে।
            </p>
          </div>

          <div className="deck-quick-actions">
            <button
              type="button"
              className="quick-btn"
              onClick={() => dispatch({ type: 'SELECT_ALL_DECKS' })}
              disabled={allSelected}
            >
              <Check size={16} aria-hidden="true" />
              সব বাছাই
            </button>
            <button
              type="button"
              className="quick-btn"
              onClick={() => dispatch({ type: 'CLEAR_DECKS' })}
              disabled={selectedDeckCount === 0}
            >
              <X size={16} aria-hidden="true" />
              বাছাই মুছুন
            </button>
          </div>
        </div>

        <div className="setup-layout">
          <section className="deck-picker" aria-label="ডেকের তালিকা">
            <article
              className={`pick-card pick-random ${isRandom ? 'is-selected' : ''}`}
              style={
                {
                  '--accent': '#1F1B16',
                  '--soft': '#EAD9C2',
                } as CSSProperties
              }
            >
              <button
                type="button"
                className="pick-random-toggle"
                aria-pressed={isRandom}
                onClick={() => dispatch({ type: 'TOGGLE_DECK', deckId: RANDOM_DECK_ID })}
              >
                <span className="pick-top">
                  <span className="pick-icon">
                    <Shuffle size={23} aria-hidden="true" />
                  </span>
                  <span className="pick-check" aria-hidden="true">
                    <Check size={15} strokeWidth={3} />
                  </span>
                </span>

                <span className="pick-title">র‍্যান্ডম ডেক</span>
                <span className="pick-desc">
                  সব ডেক থেকে মিশিয়ে এলোমেলো কার্ড। কতটি খেলবে, তুমিই ঠিক করো।
                </span>
              </button>

              <div className="random-count">
                <label className="random-count-field">
                  <span>কার্ডের সংখ্যা</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9০-৯]*"
                    maxLength={3}
                    autoComplete="off"
                    value={randomInput}
                    onChange={(event) => handleRandomInput(event.target.value)}
                    onBlur={handleRandomBlur}
                    onFocus={(event) => event.currentTarget.select()}
                    aria-label={`র‍্যান্ডম ডেকের কার্ড সংখ্যা, ${bn(RANDOM_COUNT_MIN)} থেকে ${bn(RANDOM_COUNT_MAX)} পর্যন্ত`}
                  />
                </label>
                <div className="random-presets" role="group" aria-label="সহজ সংখ্যা বাছো">
                  {RANDOM_PRESETS.map((count) => (
                    <button
                      type="button"
                      key={count}
                      className={`preset-btn ${
                        isRandom && state.randomCount === count ? 'is-active' : ''
                      }`}
                      aria-pressed={isRandom && state.randomCount === count}
                      onClick={() => applyRandomCount(count)}
                    >
                      {bn(count)}টি
                    </button>
                  ))}
                </div>
              </div>

              <span className="pick-foot">
                <span>{bn(TOTAL_CARDS)}টি কার্ডের ভাণ্ডার</span>
                <span className="pick-state">{isRandom ? 'বাছা আছে' : 'বাছা হয়নি'}</span>
              </span>
            </article>

            {DECKS.map((deck) => {
              const isSelected = selected.has(deck.id);
              return (
                <button
                  type="button"
                  key={deck.id}
                  className={`pick-card ${isSelected ? 'is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => dispatch({ type: 'TOGGLE_DECK', deckId: deck.id })}
                  style={
                    {
                      '--accent': deck.accent,
                      '--soft': deck.soft,
                    } as CSSProperties
                  }
                >
                  <span className="pick-top">
                    <span className="pick-icon">
                      <DeckIcon name={deck.icon} size={23} />
                    </span>
                    <span className="pick-check" aria-hidden="true">
                      <Check size={15} strokeWidth={3} />
                    </span>
                  </span>

                  <span className="pick-title">{deck.name}</span>
                  <span className="pick-desc">{deck.tagline}</span>

                  <span className="pick-samples" aria-hidden="true">
                    {deck.cards.slice(0, 2).map((card) => (
                      <span className="sample-chip" key={card.word}>
                        {card.word}
                      </span>
                    ))}
                  </span>

                  <span className="pick-foot">
                    <span>{bn(deck.cards.length)}টি কার্ড</span>
                    <span className="pick-state">{isSelected ? 'বাছা আছে' : 'বাছা হয়নি'}</span>
                  </span>
                </button>
              );
            })}
          </section>

          <aside className="setup-panel" aria-label="খেলার সেটিংস" ref={panelRef}>
            <Alpona className="panel-alpona" />

            <div className="panel-head">
              <span className="panel-kicker">খেলার ছাঁচ</span>
              <h2>নিয়ম সাজিয়ে নাও</h2>
            </div>

            <div className="panel-group">
              <div className="group-title">
                <Clock size={15} aria-hidden="true" />
                প্রতি রাউন্ডের সময়
              </div>
              <div className="time-options" role="group" aria-label="প্রতি রাউন্ডের সময়">
                {DURATION_OPTIONS.map((seconds) => (
                  <button
                    type="button"
                    key={seconds}
                    className={`time-option ${state.duration === seconds ? 'is-active' : ''}`}
                    aria-pressed={state.duration === seconds}
                    onClick={() => dispatch({ type: 'SET_DURATION', duration: seconds })}
                  >
                    <strong>{bn(seconds)}</strong>
                    <span>সেকেন্ড</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-group">
              <div className="group-title">
                <SkipForward size={15} aria-hidden="true" />
                রাউন্ডপ্রতি পাস
              </div>

              <div className="team-stepper">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() =>
                    dispatch({ type: 'SET_PASS_LIMIT', passLimit: state.passLimit - 1 })
                  }
                  disabled={state.passLimit <= PASS_MIN}
                  aria-label="একটি পাস কমাও"
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <div className="stepper-value" aria-live="polite">
                  <strong>{bn(state.passLimit)}</strong>
                  <span>পাস</span>
                </div>
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() =>
                    dispatch({ type: 'SET_PASS_LIMIT', passLimit: state.passLimit + 1 })
                  }
                  disabled={state.passLimit >= PASS_MAX}
                  aria-label="একটি পাস বাড়াও"
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="panel-group">
              <div className="group-title">
                <Users size={15} aria-hidden="true" />
                কয়টি দল?
              </div>

              <div className="team-stepper">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() =>
                    dispatch({ type: 'SET_TEAM_COUNT', teamCount: state.teamCount - 1 })
                  }
                  disabled={state.teamCount <= MIN_TEAMS}
                  aria-label="একটি দল কমাও"
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <div className="stepper-value" aria-live="polite">
                  <strong>{bn(state.teamCount)}</strong>
                  <span>দল</span>
                </div>
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() =>
                    dispatch({ type: 'SET_TEAM_COUNT', teamCount: state.teamCount + 1 })
                  }
                  disabled={state.teamCount >= MAX_TEAMS}
                  aria-label="একটি দল বাড়াও"
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="team-name-list">
                {Array.from({ length: state.teamCount }).map((_, index) => (
                  <label
                    className="team-field"
                    key={index}
                    style={{ '--dot': TEAM_COLORS[index] } as CSSProperties}
                  >
                    <span className="team-dot" aria-hidden="true" />
                    <span className="sr-only">দল {bn(index + 1)}-এর নাম</span>
                    <input
                      type="text"
                      value={state.teamNames[index] ?? ''}
                      onChange={(event) =>
                        dispatch({
                          type: 'SET_TEAM_NAME',
                          index,
                          name: event.target.value,
                        })
                      }
                      maxLength={24}
                      placeholder={defaultTeamName(index)}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="panel-facts">
              <div className="panel-fact">
                <span>
                  <Shuffle size={15} aria-hidden="true" />
                  বাছা ডেক
                </span>
                <strong>{bn(selectedDeckCount)}টি</strong>
              </div>
              <div className="panel-fact">
                <span>
                  <Sparkles size={15} aria-hidden="true" />
                  মোট শব্দ
                </span>
                <strong>{bn(totalWords)}টি</strong>
              </div>
            </div>

            {selectedDeckCount === 0 && (
              <p className="form-error" role="alert">
                খেলতে কমপক্ষে একটি ডেক বাছো।
              </p>
            )}

            <p className="panel-note">
              খেলার সময় ফোনটি এক দলের হাত থেকে আরেক দলের হাতে যাবে।
            </p>
          </aside>
        </div>
      </main>

      <div className="setup-bar">
        <div className="container setup-bar-inner">
          <span
            className={`setup-bar-summary ${selectedDeckCount === 0 ? 'is-empty' : ''}`}
          >
            {selectedDeckCount === 0
              ? 'খেলতে কমপক্ষে একটি ডেক বাছো।'
              : `${bn(selectedDeckCount)}টি ডেক · ${bn(totalWords)}টি শব্দ · ${bn(state.duration)} সেকেন্ড · ${bn(state.teamCount)} দল`}
          </span>

          <div className="setup-bar-actions">
            <button
              type="button"
              className="btn btn-ghost btn-lg setup-bar-rules"
              onClick={showRules}
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
              নিয়ম বদলাও
            </button>

            <button
              type="button"
              className="btn btn-cream btn-lg setup-bar-start"
              onClick={() => dispatch({ type: 'START_GAME', now: Date.now() })}
              disabled={selectedDeckCount === 0}
            >
              খেলা শুরু করো
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
