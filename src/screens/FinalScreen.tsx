import type { CSSProperties, Dispatch } from 'react';
import {
  Crown,
  Hand,
  RotateCcw,
  Shuffle,
  Trophy,
} from 'lucide-react';
import type { GameAction, GameState } from '../../core/engine';
import { bn, rankTeams } from '../../core/rules';

interface FinalScreenProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

const CONFETTI_COLORS = ['#F0A93A', '#C8442A', '#F3EAD8', '#48A894', '#E6B047'];

export function FinalScreen({ state, dispatch }: FinalScreenProps) {
  const { standings, topScore, winners } = rankTeams(state.teams);
  const winnerNames = winners.map((standing) => standing.team.name).join(' ও ');
  const hasWinner = winners.length > 0;

  const confetti = Array.from({ length: 30 }, (_, index) => ({
    left: `${(index * 37 + 7) % 100}%`,
    delay: `${(index % 7) * 0.32}s`,
    duration: `${3.6 + (index % 5) * 0.45}s`,
    background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    rotate: `${(index * 47) % 360}deg`,
    width: index % 3 === 0 ? '10px' : '7px',
    height: index % 3 === 0 ? '17px' : '12px',
    borderRadius: index % 2 === 0 ? '2px' : '50%',
  }));

  return (
    <div className="final-screen">
      <div className="confetti" aria-hidden="true">
        {confetti.map((piece, index) => (
          <i
            key={index}
            style={
              {
                left: piece.left,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
                background: piece.background,
                '--spin': piece.rotate,
                width: piece.width,
                height: piece.height,
                borderRadius: piece.borderRadius,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <header className="final-top container">
        <span className="final-brand">
          <span className="mini-brand-seal">
            <Hand size={18} strokeWidth={2.2} aria-hidden="true" />
          </span>
          ইশারা
        </span>
        <span className="final-tag">খেলার ফলাফল</span>
      </header>

      <main className="final-main container">
        <div className="final-medal" aria-hidden="true">
          <Trophy size={46} strokeWidth={1.8} />
        </div>

        <span className="final-kicker">
          {hasWinner
            ? winners.length > 1
              ? 'যুগ্ম বিজয়ী'
              : 'বিজয়ী দল'
            : 'খেলা শেষ'}
        </span>

        <h1 className="final-title">
          {hasWinner ? winnerNames : 'আজ কেউ পয়েন্ট পায়নি!'}
        </h1>

        <p className="final-lead">
          {hasWinner
            ? `মোট ${bn(topScore)}টি সঠিক উত্তরে সবাইকে হাসিয়ে-কাঁদিয়ে দিয়েছে!`
            : 'সময় শেষ হওয়ার আগে কার্ড শেষ করা যায়নি। আরেকবার চেষ্টা করে দেখো!'}
        </p>

        <div className="standings" aria-label="দলের অবস্থান">
          {standings.map(({ team, index, rank, isWinner }) => (
            <div
              className={`standing ${isWinner ? 'is-winner' : ''}`}
              key={index}
            >
              <span className="standing-rank">
                {isWinner ? (
                  <Crown size={19} aria-hidden="true" />
                ) : (
                  bn(rank)
                )}
              </span>
              <span className="standing-team">
                <span
                  className="standing-dot"
                  style={{ background: team.color }}
                  aria-hidden="true"
                />
                {team.name}
              </span>
              <span className="standing-score">
                {bn(team.score)}
                <small>পয়েন্ট</small>
              </span>
            </div>
          ))}
        </div>

        <div className="final-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => dispatch({ type: 'PLAY_AGAIN' })}
          >
            <RotateCcw size={19} aria-hidden="true" />
            আবার খেলো
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-lg"
            onClick={() => dispatch({ type: 'GO_SETUP' })}
          >
            <Shuffle size={19} aria-hidden="true" />
            ডেক ও দল বদলাও
          </button>
        </div>

        <button
          type="button"
          className="final-home-link"
          onClick={() => dispatch({ type: 'GO_HOME' })}
        >
          শুরুর পাতায় ফিরে যাও
        </button>
      </main>

      <footer className="final-footer">
        ইশারা — বাংলায় খেলি, বাংলায় হাসি
      </footer>
    </div>
  );
}
