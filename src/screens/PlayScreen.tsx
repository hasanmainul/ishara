import { useEffect, useRef, useState, type CSSProperties, type Dispatch } from 'react';
import {
  Check,
  Clock,
  Hand,
  Lightbulb,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Alpona } from '../components/Alpona';
import { DeckIcon } from '../components/DeckIcon';
import type { GameAction, GameState } from '../../core/engine';
import { bn, getDeck, wordSizeClass } from '../../core/rules';
import {
  isMuted,
  playBeep,
  playSoundCheck,
  playTick,
  setMuted,
  unlockAudio,
} from '../sound';

interface PlayScreenProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

const TIMER_RADIUS = 24;
const TIMER_CIRCUMFERENCE = 2 * Math.PI * TIMER_RADIUS;

const URGENT_SECONDS = 10;
const CRITICAL_SECONDS = 5;

export function PlayScreen({ state, dispatch }: PlayScreenProps) {
  const isPlaying = state.screen === 'playing';
  const [muted, setMutedState] = useState(() => isMuted());
  const lastSoundSecond = useRef<number | null>(null);
  const secondsLeft = Math.max(0, Math.ceil(state.timeLeft));

  // One shared interval drives the round timer. TICK uses the real end time,
  // so the countdown stays correct even after the tab was in the background.
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timerId = window.setInterval(() => {
      dispatch({ type: 'TICK', now: Date.now() });
    }, 100);
    return () => window.clearInterval(timerId);
  }, [isPlaying, dispatch]);

  // Pause the timer while the browser window or tab is not focused. The
  // countdown starts again with the same time left when focus comes back.
  useEffect(() => {
    if (!isPlaying) return undefined;

    const pause = () => dispatch({ type: 'PAUSE', now: Date.now() });
    const resume = () => dispatch({ type: 'RESUME', now: Date.now() });
    const handleVisibility = () => {
      if (document.hidden) {
        pause();
      } else if (document.hasFocus()) {
        resume();
      }
    };

    window.addEventListener('blur', pause);
    window.addEventListener('focus', resume);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', pause);
      window.removeEventListener('focus', resume);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', resume);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isPlaying, dispatch]);

  // Arrow keys: right = correct, left = pass. Great for a laptop or TV setup.
  useEffect(() => {
    if (!isPlaying) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        dispatch({ type: 'MARK_CARD', status: 'correct', now: Date.now() });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        dispatch({ type: 'MARK_CARD', status: 'passed', now: Date.now() });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, dispatch]);

  // One short cue per second in the last ten seconds. The final five use a
  // sharper beep. The end buzzer plays on the round end screen.
  useEffect(() => {
    if (!isPlaying) return;
    if (secondsLeft <= 0 || secondsLeft > URGENT_SECONDS) return;
    if (lastSoundSecond.current === secondsLeft) return;
    lastSoundSecond.current = secondsLeft;
    if (secondsLeft <= CRITICAL_SECONDS) {
      playBeep();
    } else {
      playTick();
    }
  }, [isPlaying, secondsLeft]);

  const card = state.currentCard;
  const team = state.teams[state.currentTeamIndex];
  if (!card || !team) return null;

  const deck = getDeck(card.deckId);
  if (!deck) return null;

  const progress = Math.max(0, Math.min(1, state.timeLeft / state.duration));
  const urgent = secondsLeft > 0 && secondsLeft <= URGENT_SECONDS;
  const critical = secondsLeft > 0 && secondsLeft <= CRITICAL_SECONDS;
  const correctCount = state.roundResults.filter(
    (entry) => entry.status === 'correct',
  ).length;

  return (
    <div
      className={`play-screen ${urgent ? 'is-urgent' : ''} ${critical ? 'is-critical' : ''}`}
      style={{ '--team': team.color } as CSSProperties}
    >
      <header className="play-top">
        <div className="play-team">
          <span className="play-team-dot" aria-hidden="true" />
          <span className="play-team-name">{team.name}</span>
          <span className="play-round">
            রাউন্ড {bn(state.currentTeamIndex + 1)}/{bn(state.teams.length)}
          </span>
        </div>

        <div
          className={`play-timer ${urgent ? 'is-urgent' : ''}`}
          role="timer"
          aria-label={`বাকি সময় ${bn(secondsLeft)} সেকেন্ড`}
        >
          <svg viewBox="0 0 56 56" aria-hidden="true">
            <circle
              className="timer-track"
              cx="28"
              cy="28"
              r={TIMER_RADIUS}
              fill="none"
              strokeWidth="4"
            />
            <circle
              className="timer-value"
              cx="28"
              cy="28"
              r={TIMER_RADIUS}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={TIMER_CIRCUMFERENCE}
              strokeDashoffset={TIMER_CIRCUMFERENCE * (1 - progress)}
              transform="rotate(-90 28 28)"
            />
          </svg>
          <span className="timer-number">{bn(secondsLeft)}</span>
        </div>

        <div
          className="play-score"
          aria-label={`ঠিক হয়েছে ${bn(correctCount)}টি, পাস বাকি ${bn(state.passesLeft)}টি`}
        >
          <span className="score-item score-correct">
            <Check size={16} strokeWidth={2.8} aria-hidden="true" />
            <span className="score-label">ঠিক</span>
            <strong>{bn(correctCount)}</strong>
          </span>
          <span className="score-item score-pass">
            <SkipForward size={15} aria-hidden="true" />
            <span className="score-label">পাস বাকি</span>
            <strong>{bn(state.passesLeft)}</strong>
          </span>
        </div>
      </header>

      <main className="play-main">
        <div className="play-meta">
          <span className="play-help">
            <Lightbulb size={15} aria-hidden="true" />
            শব্দটা না বলে ইশারা করো
          </span>
          <span className="play-meta-end">
            <span className="play-card-count">
              কার্ড {bn(state.roundCardCount + 1)}
            </span>
            <button
              type="button"
              className="sound-toggle"
              aria-label={muted ? 'শব্দ চালু করো' : 'শব্দ বন্ধ করো'}
              aria-pressed={muted}
              onClick={() => {
                const next = !muted;
                setMuted(next);
                setMutedState(next);
                if (!next) {
                  unlockAudio();
                  playSoundCheck();
                }
              }}
            >
              {muted ? (
                <VolumeX size={16} aria-hidden="true" />
              ) : (
                <Volume2 size={16} aria-hidden="true" />
              )}
            </button>
          </span>
        </div>

        {urgent && (
          <div
            className={`play-warning ${critical ? 'is-critical' : ''}`}
            role="status"
          >
            <Clock size={17} aria-hidden="true" />
            <span>{critical ? 'সময় প্রায় শেষ!' : 'সময় কমে আসছে!'}</span>
            <strong>{bn(secondsLeft)} সেকেন্ড</strong>
          </div>
        )}

        <article
          className={`play-card size-${wordSizeClass(card.word)}`}
          key={`${card.id}-${state.turnCount}`}
        >
          <Alpona className="card-alpona" />

          <div className="play-card-top">
            <span className="card-brand">
              <span className="card-seal">
                <Hand size={14} strokeWidth={2.3} aria-hidden="true" />
              </span>
              ইশারা
            </span>
          </div>

          <div className="play-card-body">
            <span
              className="card-category"
              style={
                {
                  '--accent': deck.accent,
                  '--soft': deck.soft,
                } as CSSProperties
              }
            >
              <DeckIcon name={deck.icon} size={15} />
              {deck.name}
            </span>

            <h1 className="play-word">{card.word}</h1>

            <p className="card-hint">
              <Lightbulb size={17} aria-hidden="true" />
              <span>
                <b>ইঙ্গিত</b>
                {card.hint}
              </span>
            </p>
          </div>
        </article>

        <div className="play-actions">
          <button
            type="button"
            className="btn-action btn-pass"
            onClick={() => {
              unlockAudio();
              dispatch({ type: 'MARK_CARD', status: 'passed', now: Date.now() });
            }}
            disabled={state.passesLeft <= 0}
          >
            <SkipForward size={22} aria-hidden="true" />
            <span>পাস</span>
            <kbd>←</kbd>
          </button>

          <button
            type="button"
            className="btn-action btn-correct"
            onClick={() => {
              unlockAudio();
              dispatch({ type: 'MARK_CARD', status: 'correct', now: Date.now() });
            }}
          >
            <Check size={24} strokeWidth={2.8} aria-hidden="true" />
            <span>ঠিক হয়েছে!</span>
            <kbd>→</kbd>
          </button>
        </div>

        <p className="play-footnote">
          টাচ করো, নয়তো কিবোর্ডে <kbd>←</kbd> পাস / <kbd>→</kbd> ঠিক
        </p>
      </main>
    </div>
  );
}
