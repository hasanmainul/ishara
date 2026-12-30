import { useEffect, type CSSProperties, type Dispatch } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Hand,
  SkipForward,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Alpona } from '../components/Alpona';
import type { GameAction, GameState } from '../../core/engine';
import { bn, getDeck } from '../../core/rules';
import { playTimeoutBuzz } from '../sound';

interface RoundEndScreenProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

export function RoundEndScreen({ state, dispatch }: RoundEndScreenProps) {
  // Low buzzer when the timer reaches zero.
  useEffect(() => {
    playTimeoutBuzz();
  }, []);

  const team = state.teams[state.currentTeamIndex];
  if (!team) return null;

  const correctCount = state.roundResults.filter(
    (entry) => entry.status === 'correct',
  ).length;
  const passedCount = state.roundResults.length - correctCount;
  const isLastTeam = state.currentTeamIndex + 1 >= state.teams.length;
  const nextTeam = state.teams[state.currentTeamIndex + 1];

  return (
    <div
      className="result-screen"
      style={{ '--team': team.color } as CSSProperties}
    >
      <Alpona className="result-alpona" />

      <header className="result-top">
        <span className="result-brand">
          <span className="card-seal">
            <Hand size={14} strokeWidth={2.3} aria-hidden="true" />
          </span>
          ইশারা
        </span>
        <span className="result-round">
          রাউন্ড {bn(state.currentTeamIndex + 1)} / {bn(state.teams.length)}
        </span>
      </header>

      <main className="result-main">
        <div className="result-head">
          <span className="result-kicker">
            <Clock size={15} aria-hidden="true" />
            সময় শেষ!
          </span>
          <h1 className="result-team">{team.name}</h1>
          <p className="result-lead">দলের এই রাউন্ডের হিসাব দেখে নাও।</p>
        </div>

        <div className="result-stats">
          <div className="result-stat stat-correct">
            <span className="stat-icon">
              <Check size={20} strokeWidth={2.8} aria-hidden="true" />
            </span>
            <strong>{bn(correctCount)}</strong>
            <span>সঠিক উত্তর</span>
          </div>
          <div className="result-stat stat-pass">
            <span className="stat-icon">
              <SkipForward size={19} aria-hidden="true" />
            </span>
            <strong>{bn(passedCount)}</strong>
            <span>পাস</span>
          </div>
          <div className="result-stat">
            <span className="stat-icon">
              <Sparkles size={19} aria-hidden="true" />
            </span>
            <strong>{bn(state.roundResults.length)}</strong>
            <span>মোট কার্ড</span>
          </div>
        </div>

        <section className="review-box" aria-label="এই রাউন্ডের কার্ডের তালিকা">
          <div className="review-head">
            <h2>এই রাউন্ডের কার্ড</h2>
            <span>{bn(state.roundResults.length)}টি</span>
          </div>

          {state.roundResults.length === 0 ? (
            <p className="review-empty">
              এবার একটা কার্ডও শেষ করা যায়নি। পরের দলকে হুঙ্কার দাও!
            </p>
          ) : (
            <ul className="review-list">
              {state.roundResults.map((entry, index) => {
                const deck = getDeck(entry.card.deckId);
                const isCorrect = entry.status === 'correct';
                return (
                  <li
                    className={`review-item ${isCorrect ? 'is-correct' : 'is-passed'}`}
                    key={`${entry.card.id}-${index}`}
                  >
                    <span className="review-icon" aria-hidden="true">
                      {isCorrect ? (
                        <Check size={15} strokeWidth={2.8} />
                      ) : (
                        <SkipForward size={14} />
                      )}
                    </span>
                    <span className="review-text">
                      <strong>{entry.card.word}</strong>
                      <small>{deck?.name}</small>
                    </span>
                    <span className="review-status">{isCorrect ? 'ঠিক' : 'পাস'}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="result-actions">
          <button
            type="button"
            className="btn btn-cream btn-xl"
            onClick={() => dispatch({ type: 'NEXT_TEAM' })}
          >
            {isLastTeam ? (
              <>
                <Trophy size={21} aria-hidden="true" />
                চূড়ান্ত ফলাফল দেখো
              </>
            ) : (
              <>
                পরের দল: {nextTeam?.name}
                <ArrowRight size={20} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
