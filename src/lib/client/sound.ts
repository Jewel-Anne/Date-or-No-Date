/**
 * Background music and sound effects, synthesized with the Web Audio API.
 * No audio files are needed, so there is nothing to download or license.
 *
 * Browsers only allow audio after a user gesture, so call `start()` from a
 * click handler (the "Let's play" button).
 */

type Mood = "calm" | "tense";

const BPM = 76;
const BEAT = 60 / BPM;
const LOOKAHEAD = 0.25; // seconds of music scheduled ahead of time

// A gentle Fmaj7 - Em7 - Dm7 - Cmaj7 progression, two bars each.
const CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [52, 55, 59, 62], // Em7
  [50, 53, 57, 60], // Dm7
  [48, 52, 55, 59], // Cmaj7
];
const ARPEGGIO = [0, 1, 2, 3, 2, 1, 2, 3]; // indexes into the chord, eighth notes

const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private mood: Mood = "calm";
  private muted = false;

  get isMuted() {
    return this.muted;
  }

  /** Creates the audio graph and starts the music loop. Call from a user gesture. */
  start() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;

      // Soft echo for a dreamy, romantic feel.
      const delay = this.ctx.createDelay();
      delay.delayTime.value = BEAT * 0.75;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.3;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.25;
      delay.connect(feedback).connect(delay);
      delay.connect(wet).connect(this.master);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.5;
      this.musicBus.connect(this.master);
      this.musicBus.connect(delay);
      this.master.connect(this.ctx.destination);
    }
    void this.ctx.resume();
    if (this.timer) return;

    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 100);
  }

  /** Stops the music loop. Sound effects still work. */
  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  setMood(mood: Mood) {
    this.mood = mood;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.8, this.ctx.currentTime, 0.05);
    }
  }

  private schedule() {
    if (!this.ctx) return;
    const eighth = BEAT / 2;
    while (this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
      const bar = Math.floor(this.step / 8);
      const chord = CHORDS[Math.floor(bar / 2) % CHORDS.length];
      const pos = this.step % 8;

      // Arpeggio, an octave up.
      this.tone(midiToHz(chord[ARPEGGIO[pos]] + 12), this.nextTime, eighth * 1.8, "triangle", 0.12, this.musicBus);

      // Pad: a held chord at the start of each two-bar phrase.
      if (pos === 0 && bar % 2 === 0) {
        chord.forEach((n) => this.tone(midiToHz(n), this.nextTime, BEAT * 8, "sine", 0.05, this.musicBus, 0.8));
        this.tone(midiToHz(chord[0] - 12), this.nextTime, BEAT * 8, "sine", 0.1, this.musicBus, 0.3);
      }

      // Heartbeat while the player decides: keep or swap?
      if (this.mood === "tense" && pos % 4 === 0) {
        this.thump(this.nextTime);
        this.thump(this.nextTime + 0.22, 0.6);
      }

      this.nextTime += eighth;
      this.step++;
    }
  }

  private tone(
    freq: number,
    when: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    destination: AudioNode | null = this.master,
    attack = 0.01,
  ) {
    if (!this.ctx || !destination) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.frequency.value = 2200;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(filter).connect(gain).connect(destination);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  private thump(when: number, volume = 1) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(90, when);
    osc.frequency.exponentialRampToValueAtTime(45, when + 0.15);
    gain.gain.setValueAtTime(0.5 * volume, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.2);
    osc.connect(gain).connect(this.musicBus);
    osc.start(when);
    osc.stop(when + 0.25);
  }

  /** Short pluck when the player picks their envelope. */
  select() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [72, 79].forEach((n, i) => this.tone(midiToHz(n), t + i * 0.08, 0.5, "triangle", 0.25));
  }

  /** Paper rustle when an envelope is opened. */
  open() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const length = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 3000;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.25;
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start(t);
    this.tone(midiToHz(64), t + 0.05, 0.4, "sine", 0.1);
  }

  /** Clock tick for the last seconds of a countdown. */
  tick() {
    if (!this.ctx) return;
    this.tone(1400, this.ctx.currentTime, 0.06, "square", 0.05);
  }

  /** Rising chime for the final reveal. */
  win() {
    if (!this.ctx) return;
    this.stopMusic();
    const t = this.ctx.currentTime;
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this.tone(midiToHz(n), t + i * 0.09, 1.6, "triangle", 0.18));
    [48, 55, 64].forEach((n) => this.tone(midiToHz(n), t + 0.6, 3, "sine", 0.08, this.master, 0.3));
  }
}

export const sound = new SoundEngine();

const MUTE_KEY = "dond-muted";

export function loadMutedPreference(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveMutedPreference(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // Storage can be unavailable (private mode); the setting just won't persist.
  }
}
