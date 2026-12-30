import type { CSSProperties, Dispatch } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Play,
  SkipForward,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Alpona } from '../components/Alpona';
import type { GameAction, GameState } from '../../core/engine';
import { unlockAudio } from '../sound';
import { RANDOM_DECK_ID, bn, selectedCardCount } from '../../core/rules';

interface ReadyScreenProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

export function ReadyScreen({ state, dispatch }: ReadyScreenProps) {
  const team = state.teams[state.currentTeamIndex];
  if (!team) return null;
  const isRandom = state.deckIds.includes(RANDOM_DECK_ID);

  return (
    <div
      className="ready-screen"
      style={{ '--team': team.color } as CSSProperties}
    >
      <Alpona className="ready-alpona" />

      <div className="stage-top">
        <button
          type="button"
          className="stage-back"
          onClick={() => dispatch({ type: 'BACK_TO_SETUP' })}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          সেটিংস
        </button>
        <span className="stage-pill">
          রাউন্ড {bn(state.currentTeamIndex + 1)} / {bn(state.teams.length)}
        </span>
      </div>

      <main className="ready-main">
        <span className="ready-kicker">
          <span className="ready-dot" aria-hidden="true" />
          এবারের পালা
        </span>

        <h1 className="ready-team">{team.name}</h1>
        <p className="ready-lead">একজন অভিনয় করবে। বাকিরা শব্দটা অনুমান করবে।</p>

        <div className="ready-facts">
          <div className="ready-fact">
            <span className="ready-fact-icon">
              <Clock size={19} aria-hidden="true" />
            </span>
            <div>
              <strong>{bn(state.duration)} সেকেন্ড</strong>
              <span>সময়</span>
            </div>
          </div>
          <div className="ready-fact">
            <span className="ready-fact-icon">
              <SkipForward size={19} aria-hidden="true" />
            </span>
            <div>
              <strong>{bn(state.passLimit)}টি পাস</strong>
              <span>আটকে গেলে</span>
            </div>
          </div>
          <div className="ready-fact">
            <span className="ready-fact-icon">
              <Sparkles size={19} aria-hidden="true" />
            </span>
            <div>
              <strong>{bn(selectedCardCount(state.deckIds, state.randomCount))}টি শব্দ</strong>
              <span>{isRandom ? 'র‍্যান্ডম ডেক থেকে' : 'বাছা ডেক মিলিয়ে'}</span>
            </div>
          </div>
        </div>

        <div className="ready-note">
          <Smartphone size={21} aria-hidden="true" />
          <p>
            ফোনটি শুধু অভিনয়কারীর হাতে দাও। সে কার্ড দেখে ইশারা করবে, বাকিরা
            পর্দার দিকে তাকাবে না।
          </p>
        </div>

        <button
          type="button"
          className="btn btn-cream btn-xl ready-start"
          onClick={() => {
            unlockAudio();
            dispatch({ type: 'BEGIN_ROUND', now: Date.now() });
          }}
        >
          <Play size={21} fill="currentColor" aria-hidden="true" />
          রেডি, শুরু করো!
          <ArrowRight size={21} aria-hidden="true" />
        </button>
      </main>

      <p className="ready-foot">
        মুখে নয়, ইশারায় — শব্দটা বা তার অংশ বলা যাবে না।
      </p>
    </div>
  );
}
