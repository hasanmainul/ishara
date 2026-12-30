import { useEffect, useReducer } from 'react';
import { createInitialState, gameReducer } from '../core/engine';
import { CardsScreen } from './screens/CardsScreen';
import { FinalScreen } from './screens/FinalScreen';
import { HomeScreen } from './screens/HomeScreen';
import { PlayScreen } from './screens/PlayScreen';
import { ReadyScreen } from './screens/ReadyScreen';
import { RoundEndScreen } from './screens/RoundEndScreen';
import { SetupScreen } from './screens/SetupScreen';

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);

  // Every new screen starts at the top, even if the previous screen was scrolled.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [state.screen]);

  return (
    <div className="app">
      {state.screen === 'home' && (
        <HomeScreen
          onStart={(deckId) => dispatch({ type: 'GO_SETUP', deckId })}
          onBrowseCards={() => dispatch({ type: 'GO_CARDS' })}
        />
      )}
      {state.screen === 'cards' && <CardsScreen dispatch={dispatch} />}
      {state.screen === 'setup' && (
        <SetupScreen state={state} dispatch={dispatch} />
      )}
      {state.screen === 'ready' && (
        <ReadyScreen state={state} dispatch={dispatch} />
      )}
      {state.screen === 'playing' && (
        <PlayScreen state={state} dispatch={dispatch} />
      )}
      {state.screen === 'roundEnd' && (
        <RoundEndScreen state={state} dispatch={dispatch} />
      )}
      {state.screen === 'final' && (
        <FinalScreen state={state} dispatch={dispatch} />
      )}
    </div>
  );
}
