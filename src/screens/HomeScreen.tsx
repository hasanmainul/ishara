import type { CSSProperties } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Hand,
  Heart,
  Layers,
  Play,
  Shuffle,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { Alpona } from '../components/Alpona';
import { DeckIcon } from '../components/DeckIcon';
import { DECKS, TOTAL_CARDS } from '../../core/decks';
import { RANDOM_DECK_ID, bn } from '../../core/rules';

interface HomeScreenProps {
  onStart: (deckId?: string) => void;
  onBrowseCards: () => void;
}

const STEPS = [
  {
    no: '১',
    title: 'দল আর ডেক বাছো',
    text: '২–৪টি দল করো। কোন ডেক বা কয়টি ডেক মিশিয়ে খেলবে, সেটা তুমিই ঠিক করো।',
    icon: Users,
  },
  {
    no: '২',
    title: 'ফোন হাতে নাও',
    text: 'প্রতিটি দলের একজন ইশারা করবে। সে ফোনের কার্ড দেখবে, বাকিরা পর্দা থেকে দূরে থাকবে।',
    icon: Smartphone,
  },
  {
    no: '৩',
    title: 'ইশারা করো, পয়েন্ট নাও',
    text: 'শব্দ বা প্রবাদটা না বলে অভিনয় করে বোঝাও। দল ঠিক বললে “ঠিক হয়েছে” চাপো, আটকে গেলে পাস দাও।',
    icon: Hand,
  },
];

export function HomeScreen({ onStart, onBrowseCards }: HomeScreenProps) {
  return (
    <div className="home-page">
      <header className="site-header container">
        <button
          type="button"
          className="brand"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="ইশারা — উপরে যাও"
        >
          <span className="brand-seal">
            <Hand size={23} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="brand-text">
            <strong>ইশারা</strong>
            <small>বাংলা চ্যারেড পার্টি</small>
          </span>
        </button>

        <nav className="site-nav" aria-label="প্রধান মেনু">
          <a href="#decks">ডেকগুলো</a>
          <a href="#how">কীভাবে খেলবেন</a>
          <button type="button" onClick={onBrowseCards}>
            সব কার্ড
          </button>
        </nav>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onStart()}
        >
          খেলা শুরু করো
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </header>

      <main>
        <section className="hero container">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              বাংলা চ্যারেড পার্টি
              <span className="eyebrow-sep" aria-hidden="true">
                •
              </span>
              {bn(2)}–{bn(4)} দল
            </span>

            <h1 className="hero-title">
              মুখে নয়,
              <br />
              <span className="hero-accent">ইশারায়!</span>
            </h1>

            <p className="hero-lead">
              বাংলা শব্দ, চেনা আমল আর রোজকার জীবনের ডেক নিয়ে আড্ডাকে
              জমিয়ে তুলুন। ফোনটা হাতে নিন, বাকিটা ইশারায় বলে দিন।
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => onStart()}
              >
                <Play size={20} fill="currentColor" aria-hidden="true" />
                খেলা শুরু করো
              </button>
              <a className="btn btn-ghost btn-lg" href="#decks">
                ডেকগুলো দেখো
              </a>
            </div>

            <div className="hero-stats" aria-label="খেলার হিসাব">
              <div className="hero-stat">
                <strong>{bn(DECKS.length)}টি</strong>
                <span>বাংলা ডেক</span>
              </div>
              <div className="hero-stat">
                <strong>{bn(TOTAL_CARDS)}টি</strong>
                <span>শব্দ ও প্রবাদ</span>
              </div>
              <div className="hero-stat">
                <strong>{bn(2)}–{bn(4)} দল</strong>
                <span>এক ফোনে খেলা</span>
              </div>
            </div>
          </div>

          <div
            className="hero-art"
            role="img"
            aria-label="খেলার নমুনা কার্ড: ইবাদত ও আমল ডেকের শব্দ ইফতার, ইঙ্গিত সন্ধ্যায় রোজা ভাঙার খাওয়া।"
          >
            <div className="hero-sun" aria-hidden="true">
              <Alpona />
            </div>

            <div className="hero-card hero-card-back hero-card-back-1" aria-hidden="true" />
            <div className="hero-card hero-card-back hero-card-back-2" aria-hidden="true" />

            <div className="hero-card hero-card-main" aria-hidden="true">
              <div className="demo-card-top">
                <span className="demo-chip">
                  <DeckIcon name="sparkles" size={14} />
                  ইবাদত ও আমল
                </span>
                <span className="demo-num">০২</span>
              </div>
              <div className="demo-word">ইফতার</div>
              <div className="demo-hint">
                <span>ইঙ্গিত</span>
                সন্ধ্যায় রোজা ভাঙার খাওয়া
              </div>
              <div className="demo-footer">
                <span className="demo-timer">
                  <Clock size={15} />
                  {bn(90)} সেকেন্ড
                </span>
                <span className="demo-dots" aria-hidden="true">
                  ● ● ●
                </span>
              </div>
            </div>

            <span className="hero-stamp" aria-hidden="true">
              <Check size={17} strokeWidth={3} />
              ঠিক হয়েছে!
            </span>
          </div>
        </section>

        <section id="decks" className="section container decks-section">
          <div className="section-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                আপনার ডেক বাছুন
              </span>
              <h2>
                {bn(DECKS.length)}টি ডেক,
                <br />
                একরাশ বাংলা।
              </h2>
            </div>
            <p>
              সিরাত ও ইবাদত থেকে প্রবাদ—প্রতিটি ডেকে আছে চেনা আর মজার শব্দ।
              যেকোনো ডেকে ক্লিক করে সরাসরি সেটি দিয়েই খেলা শুরু করো।
            </p>
          </div>

          <div className="deck-grid">
            {DECKS.map((deck, index) => (
              <button
                type="button"
                className="deck-card"
                key={deck.id}
                onClick={() => onStart(deck.id)}
                style={
                  {
                    '--accent': deck.accent,
                    '--soft': deck.soft,
                  } as CSSProperties
                }
                aria-label={`${deck.name} ডেক দিয়ে খেলো — ${bn(deck.cards.length)}টি কার্ড`}
              >
                <span className="deck-card-top">
                  <span className="deck-icon">
                    <DeckIcon name={deck.icon} size={24} />
                  </span>
                  <span className="deck-no">{bn(String(index + 1).padStart(2, '0'))}</span>
                </span>

                <span className="deck-title">{deck.name}</span>
                <span className="deck-desc">{deck.tagline}</span>

                <span className="deck-samples" aria-hidden="true">
                  {deck.cards.slice(0, 3).map((card) => (
                    <span className="sample-chip" key={card.word}>
                      {card.word}
                    </span>
                  ))}
                </span>

                <span className="deck-card-foot">
                  <span>{bn(deck.cards.length)}টি কার্ড</span>
                  <span className="deck-card-cta">
                    এই ডেক দিয়ে খেলো
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </span>
              </button>
            ))}

            <button
              type="button"
              className="deck-card"
              key="random"
              onClick={() => onStart(RANDOM_DECK_ID)}
              style={
                {
                  '--accent': '#1F1B16',
                  '--soft': '#EAD9C2',
                } as CSSProperties
              }
              aria-label="র‍্যান্ডম ডেক — সব ডেক মিশিয়ে যত খুশি কার্ড"
            >
              <span className="deck-card-top">
                <span className="deck-icon">
                  <Shuffle size={24} aria-hidden="true" />
                </span>
                <span className="deck-no">
                  {bn(String(DECKS.length + 1).padStart(2, '0'))}
                </span>
              </span>

              <span className="deck-title">র‍্যান্ডম ডেক</span>
              <span className="deck-desc">
                সব ডেক মিশিয়ে এলোমেলো কার্ড। কতটি খেলবে, তুমিই ঠিক করো।
              </span>

              <span className="deck-samples" aria-hidden="true">
                <span className="sample-chip">যেকোনো সংখ্যা</span>
                <span className="sample-chip">সব ডেক মিলিয়ে</span>
              </span>

              <span className="deck-card-foot">
                <span>{bn(TOTAL_CARDS)}টি কার্ডের ভাণ্ডার</span>
                <span className="deck-card-cta">
                  সংখ্যা ঠিক করো
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </span>
            </button>

            <button
              type="button"
              className="deck-card"
              key="all-cards"
              onClick={onBrowseCards}
              style={
                {
                  '--accent': '#23675D',
                  '--soft': '#D8E9E4',
                } as CSSProperties
              }
              aria-label={`সব কার্ড দেখো — ${bn(TOTAL_CARDS)}টি শব্দ ও ইঙ্গিত`}
            >
              <span className="deck-card-top">
                <span className="deck-icon">
                  <Layers size={24} aria-hidden="true" />
                </span>
                <span className="deck-no">
                  {bn(String(DECKS.length + 2).padStart(2, '0'))}
                </span>
              </span>

              <span className="deck-title">সব কার্ড এক নজরে</span>
              <span className="deck-desc">
                সব ডেকের শব্দ আর ইঙ্গিত এক জায়গায় দেখে নাও।
              </span>

              <span className="deck-samples" aria-hidden="true">
                <span className="sample-chip">{bn(DECKS.length)}টি ডেক</span>
                <span className="sample-chip">{bn(TOTAL_CARDS)}টি কার্ড</span>
              </span>

              <span className="deck-card-foot">
                <span>খেলার আগে ঝালিয়ে নাও</span>
                <span className="deck-card-cta">
                  কার্ডগুলো দেখো
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </span>
            </button>
          </div>
        </section>

        <section id="how" className="section container how-section">
          <div className="how-wrap">
            <Alpona className="how-alpona" />

            <div className="section-head how-head">
              <div>
                <span className="eyebrow eyebrow-light">
                  <Sparkles size={14} aria-hidden="true" />
                  খেলার নিয়ম, খুব সহজ
                </span>
                <h2>তিন ধাপে শুরু, তারপর শুধু ইশারা!</h2>
              </div>
              <p>
                কোনো জটিল নিয়ম নেই। একটা ফোন, কয়েকটা দল আর একটু অভিনয়ের জোর—
                ব্যস, আড্ডা জমে গেল।
              </p>
            </div>

            <div className="steps-grid">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <article className="step" key={step.no}>
                    <div className="step-top">
                      <span className="step-no">{step.no}</span>
                      <span className="step-icon">
                        <Icon size={22} aria-hidden="true" />
                      </span>
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </article>
                );
              })}
            </div>

            <div className="how-callout">
              <span className="how-callout-icon">
                <Hand size={20} aria-hidden="true" />
              </span>
              <p>
                <strong>একটাই বড় নিয়ম:</strong> শব্দটা বা তার কোনো অংশ মুখে বলা
                যাবে না। ইশারা, অভিনয়, ছবি এঁকে বোঝানো—সব চলবে!
              </p>
            </div>
          </div>
        </section>

        <section className="section container final-cta-section">
          <div className="final-cta">
            <Alpona className="final-cta-alpona" />
            <div className="final-cta-copy">
              <span className="eyebrow eyebrow-light">
                <Heart size={14} aria-hidden="true" />
                আজকের আড্ডার প্ল্যান হয়ে গেল
              </span>
              <h2>আড্ডায় একটু ইশারা মেশাক?</h2>
              <p>
                ডেক বাছো, দল ভাগ করো, আর দেখো কে সবচেয়ে মজার অভিনেতা!
              </p>
            </div>
            <button
              type="button"
              className="btn btn-cream btn-lg final-cta-btn"
              onClick={() => onStart()}
            >
              খেলা শুরু করো
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="site-footer container">
        <span className="site-footer-brand">
          <span className="footer-seal">
            <Hand size={16} aria-hidden="true" />
          </span>
          ইশারা — বাংলায় খেলি, বাংলায় হাসি
        </span>
        <span>শব্দ, অভিনয় আর ভালো লাগার খেলা</span>
      </footer>
    </div>
  );
}
