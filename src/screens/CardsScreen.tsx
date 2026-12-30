import { useState, type CSSProperties, type Dispatch } from 'react';
import {
  ArrowLeft,
  Hand,
  Layers,
  Lightbulb,
} from 'lucide-react';
import { DeckIcon } from '../components/DeckIcon';
import { DECKS, TOTAL_CARDS } from '../../core/decks';
import type { GameAction } from '../../core/engine';
import { bn } from '../../core/rules';

interface CardsScreenProps {
  dispatch: Dispatch<GameAction>;
}

const ALL = 'all';

export function CardsScreen({ dispatch }: CardsScreenProps) {
  const [filter, setFilter] = useState<string>(ALL);
  const visibleDecks = filter === ALL ? DECKS : DECKS.filter((deck) => deck.id === filter);
  const visibleCount = visibleDecks.reduce((sum, deck) => sum + deck.cards.length, 0);

  return (
    <div className="cards-page">
      <header className="container cards-header">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => dispatch({ type: 'GO_HOME' })}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          শুরুতে ফিরে যাও
        </button>

        <span className="mini-brand cards-brand">
          <span className="mini-brand-seal">
            <Hand size={18} strokeWidth={2.2} aria-hidden="true" />
          </span>
          ইশারা
        </span>

        <span className="cards-total">{bn(TOTAL_CARDS)}টি কার্ড</span>
      </header>

      <main className="container cards-main">
        <div className="cards-intro">
          <span className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            সব কার্ড এক নজরে
          </span>
          <h1>কোন কার্ডে কী আছে, দেখে নাও</h1>
          <p>
            সব ডেকের শব্দ আর ইঙ্গিত এক জায়গায়। নিচের ডেক বেছে শুধু সেই ডেকের
            কার্ডও দেখতে পারো।
          </p>
        </div>

        <div className="filter-row" role="group" aria-label="ডেক বেছে কার্ড দেখো">
          <button
            type="button"
            className={`filter-chip ${filter === ALL ? 'is-active' : ''}`}
            aria-pressed={filter === ALL}
            onClick={() => setFilter(ALL)}
          >
            <Layers size={15} aria-hidden="true" />
            সব ডেক
            <span className="filter-count">{bn(TOTAL_CARDS)}</span>
          </button>

          {DECKS.map((deck) => (
            <button
              type="button"
              key={deck.id}
              className={`filter-chip ${filter === deck.id ? 'is-active' : ''}`}
              aria-pressed={filter === deck.id}
              onClick={() => setFilter(deck.id)}
              style={
                {
                  '--accent': deck.accent,
                  '--soft': deck.soft,
                } as CSSProperties
              }
            >
              <DeckIcon name={deck.icon} size={15} />
              {deck.name}
              <span className="filter-count">{bn(deck.cards.length)}</span>
            </button>
          ))}
        </div>

        <p className="cards-shown" aria-live="polite">
          {filter === ALL
            ? `${bn(DECKS.length)}টি ডেকের ${bn(visibleCount)}টি কার্ড দেখানো হচ্ছে`
            : `${visibleDecks[0]?.name}: ${bn(visibleCount)}টি কার্ড`}
        </p>

        <div className="all-cards-grid">
          {visibleDecks.flatMap((deck) =>
            deck.cards.map((card, index) => (
              <article
                className="all-card"
                key={`${deck.id}-${index}`}
                style={
                  {
                    '--accent': deck.accent,
                    '--soft': deck.soft,
                  } as CSSProperties
                }
              >
                <div className="all-card-top">
                  <span className="all-card-deck">
                    <DeckIcon name={deck.icon} size={14} />
                    {deck.name}
                  </span>
                  <span className="all-card-no">
                    {bn(String(index + 1).padStart(2, '0'))}
                  </span>
                </div>
                <h2 className="all-card-word">{card.word}</h2>
                <p className="all-card-hint">
                  <Lightbulb size={15} aria-hidden="true" />
                  <span>
                    <b>ইঙ্গিত</b>
                    {card.hint}
                  </span>
                </p>
              </article>
            )),
          )}
        </div>
      </main>
    </div>
  );
}
