/**
 * Gentle built-in celesta / music-box synthesizer using the Web Audio API.
 * Plays a warm looping birthday melody when no custom MP3 or embed is configured.
 */

interface NoteEvent {
  freq: number;
  beat: number;
  dur: number;
  gain?: number;
}

// Gentle "Happy Birthday" inspired box arrangement in C major
const MELODY: NoteEvent[] = [
  // Phrase 1
  { freq: 392.0, beat: 0, dur: 0.75 },
  { freq: 392.0, beat: 0.75, dur: 0.25 },
  { freq: 440.0, beat: 1, dur: 1 },
  { freq: 392.0, beat: 2, dur: 1 },
  { freq: 523.25, beat: 3, dur: 1 },
  { freq: 493.88, beat: 4, dur: 2 },
  // Soft bass chords
  { freq: 261.63, beat: 1, dur: 2.8, gain: 0.04 },
  { freq: 329.63, beat: 1, dur: 2.8, gain: 0.03 },
  { freq: 246.94, beat: 4, dur: 2.0, gain: 0.04 },

  // Phrase 2
  { freq: 392.0, beat: 6, dur: 0.75 },
  { freq: 392.0, beat: 6.75, dur: 0.25 },
  { freq: 440.0, beat: 7, dur: 1 },
  { freq: 392.0, beat: 8, dur: 1 },
  { freq: 587.33, beat: 9, dur: 1 },
  { freq: 523.25, beat: 10, dur: 2 },
  { freq: 293.66, beat: 7, dur: 2.8, gain: 0.04 },
  { freq: 261.63, beat: 10, dur: 2.0, gain: 0.04 },

  // Phrase 3
  { freq: 392.0, beat: 12, dur: 0.75 },
  { freq: 392.0, beat: 12.75, dur: 0.25 },
  { freq: 783.99, beat: 13, dur: 1 },
  { freq: 659.25, beat: 14, dur: 1 },
  { freq: 523.25, beat: 15, dur: 1 },
  { freq: 493.88, beat: 16, dur: 1 },
  { freq: 440.0, beat: 17, dur: 1.8 },
  { freq: 349.23, beat: 13, dur: 2.5, gain: 0.035 },
  { freq: 261.63, beat: 15.5, dur: 2.5, gain: 0.035 },

  // Phrase 4
  { freq: 698.46, beat: 19, dur: 0.75 },
  { freq: 698.46, beat: 19.75, dur: 0.25 },
  { freq: 659.25, beat: 20, dur: 1 },
  { freq: 523.25, beat: 21, dur: 1 },
  { freq: 587.33, beat: 22, dur: 1 },
  { freq: 523.25, beat: 23, dur: 2.5 },
  { freq: 261.63, beat: 20, dur: 2.0, gain: 0.04 },
  { freq: 329.63, beat: 23, dur: 2.5, gain: 0.035 },
  { freq: 261.63, beat: 23, dur: 2.5, gain: 0.045 },
];

const BEAT_SEC = 0.52;
const LOOP_MS = 27 * BEAT_SEC * 1000;

export class MusicBoxPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private playing = false;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private scheduleLoop(): void {
    const ctx = this.ensureContext();
    const out = this.masterGain;
    if (!ctx || !out || !this.playing) return;
    const base = ctx.currentTime + 0.06;

    for (const note of MELODY) {
      const start = base + note.beat * BEAT_SEC;
      const stop = start + note.dur * BEAT_SEC * 1.15;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, start);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.freq * 2, start);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, start);

      const peak = note.gain ?? 0.085;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(out);

      osc.start(start);
      overtone.start(start);
      osc.stop(stop + 0.04);
      overtone.stop(stop + 0.04);
    }
  }

  public start(): void {
    if (this.playing) return;
    this.playing = true;
    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, ctx.currentTime, 0.03);
    }
    this.scheduleLoop();
    this.timer = window.setInterval(() => {
      if (this.playing) this.scheduleLoop();
    }, LOOP_MS);
  }

  public stop(): void {
    this.playing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(muted || !this.playing ? 0 : 1, this.ctx.currentTime, 0.03);
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
