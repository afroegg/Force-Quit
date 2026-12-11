// The music: a 126 bpm loop of four bars, written a moment ahead of time.
const STEP = 60 / 126 / 4; // seconds in a sixteenth
const BASS_LINE = [0, 0, 12, 0, 0, 12, 0, 10, 0, 0, 12, 0, 7, 0, 10, 12];
const BAR_SHIFT = [0, 0, -4, -2];
const ARPEGGIO = [0, 3, 7, 12, 15, 12, 7, 3];
const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

const music = {
  mode: 0, // 0 quiet, 1 sneaking, 2 fighting
  next: 0, // when the next step is due
  step: 0,
  lastKick: 0,

  // 1 on the beat, fading to 0
  beat() {
    if (!audioCtx || !this.mode) return 0;
    return max(0, 1 - (audioCtx.currentTime - this.lastKick) * 5);
  },

  tick() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    if (this.next < now - 0.3) this.next = now + 0.02; // fell behind: start again
    while (this.next < now + 0.12) {
      const step = this.step++ % 64;
      if (this.mode === 0) this.playQuiet(this.next, step);
      else this.playBeat(this.next, step);
      this.next += STEP;
    }
  },

  playQuiet(t, step) {
    if (step % 32) return;
    const { root } = LEVELS[levelIndex];
    tone(t, pitch(root), 4, 'triangle', 0.16, 0, musicBus);
    tone(t, pitch(root + 7), 4, 'sine', 0.1, 0, musicBus);
  },

  playBeat(t, step) {
    const beat = step % 16;
    const fighting = this.mode === 2;
    const root = LEVELS[levelIndex].root + BAR_SHIFT[step >> 4] - 12;
    // drums
    if (beat % 4 === 0) {
      tone(t, 150, 0.2, 'sine', 0.9, 42, musicBus);
      this.lastKick = t;
    }
    if (beat % 4 === 2) noise(t, 0.05, 0.22, 7000, 'highpass', musicBus);
    if (beat === 4 || beat === 12) noise(t, 0.16, 0.42, 1500, 'bandpass', musicBus);
    // bass, and a melody when there is a fight
    const bass = pitch(root + BASS_LINE[beat]);
    tone(t, bass, 0.15, 'sawtooth', 0.34, 0, musicBus, fighting ? 2200 : 900);
    if (!fighting) return;
    tone(t, pitch(root + 24 + ARPEGGIO[step % 8]), 0.09, 'square', 0.1, 0, musicBus);
    if (beat % 2) noise(t, 0.03, 0.12, 9000, 'highpass', musicBus);
  },
};
setInterval(() => music.tick(), 30);
