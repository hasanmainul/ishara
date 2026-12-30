/**
 * Short, non-musical game cues made with the Web Audio API. No audio files.
 * Browsers allow audio only after a user gesture, so `unlockAudio` runs on the
 * first tap or key press, and again on the start button.
 */

const STORAGE_KEY = 'ishara-sound-muted';

type AudioContextCtor = typeof AudioContext;

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

let muted = readMuted();
let ctx: AudioContext | null = null;
let unlocked = false;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx || ctx.state === 'closed') {
      const Ctor: AudioContextCtor | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioContextCtor })
          .webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      unlocked = false;
    }
    if ((ctx.state as string) !== 'running') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

/**
 * iPhone and iPad mute Web Audio with the ringer switch. Ask for the playback
 * audio session so the game cues play even when the phone is on silent.
 */
function usePlaybackSession(): void {
  try {
    const nav = navigator as Navigator & {
      audioSession?: { type: string };
    };
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    // Not supported. Sound still plays with the normal audio session.
  }
}

/**
 * Prepare audio on a user gesture. Plays a tiny silent buffer so iOS and
 * Android fully unlock output for later cues. Does nothing while muted.
 */
export function unlockAudio(): void {
  if (muted) return;
  usePlaybackSession();
  const audio = getContext();
  if (!audio || unlocked) return;
  try {
    const buffer = audio.createBuffer(1, 1, audio.sampleRate);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start(0);
    unlocked = true;
  } catch {
    // Unlocking is best effort. A failed cue must never stop the game.
  }
}

/** Unlock audio on the first tap, touch or key press anywhere in the app. */
export function installAudioUnlock(): void {
  if (typeof window === 'undefined') return;
  const unlock = () => unlockAudio();
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('touchend', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
}

interface ToneOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  duration: number;
  gain: number;
  delay?: number;
}

function playTone({
  type = 'sine',
  from,
  to,
  duration,
  gain,
  delay = 0,
}: ToneOptions): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;

  try {
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== undefined) {
      osc.frequency.linearRampToValueAtTime(to, start + duration);
    }

    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.012);
    amp.gain.setValueAtTime(gain, start + duration * 0.65);
    amp.gain.linearRampToValueAtTime(0.0001, start + duration);

    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  } catch {
    // Audio is optional. A failed cue must never stop the game.
  }
}

/** Clear tick for the last 10 to 6 seconds of a round. */
export function playTick(): void {
  playTone({ type: 'triangle', from: 900, duration: 0.09, gain: 0.28 });
}

/** Sharper beep for the last 5 seconds of a round. */
export function playBeep(): void {
  playTone({
    type: 'square',
    from: 1250,
    to: 1100,
    duration: 0.16,
    gain: 0.3,
  });
}

/** Low buzzer when the round timer reaches zero. */
export function playTimeoutBuzz(): void {
  playTone({ type: 'sawtooth', from: 185, duration: 0.3, gain: 0.34 });
  playTone({
    type: 'sawtooth',
    from: 185,
    duration: 0.3,
    gain: 0.34,
    delay: 0.36,
  });
  playTone({
    type: 'square',
    from: 104,
    to: 78,
    duration: 0.8,
    gain: 0.36,
    delay: 0.72,
  });
}

/** Two rising notes to confirm that sound is on after unmuting. */
export function playSoundCheck(): void {
  playTick();
  playTone({ type: 'square', from: 1250, duration: 0.16, gain: 0.3, delay: 0.14 });
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    // Storage may be blocked. Keep the setting for this page only.
  }
  if (!next) usePlaybackSession();
}
