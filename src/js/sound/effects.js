// Sound effects. t is the time to start.
const SOUNDS = {
  shot(t) {
    noise(t, 0.12, 0.5, 900);
    tone(t, 420, 0.1, 'square', 0.2, 90);
  },
  spray(t) {
    noise(t, 0.28, 0.9, 400);
    tone(t, 160, 0.2, 'square', 0.4, 40);
  },
  toast(t) {
    tone(t, 880, 0.07, 'square', 0.12);
    tone(t + 0.06, 1175, 0.1, 'square', 0.12);
  },
  swing(t) {
    noise(t, 0.09, 0.25, 2200, 'bandpass');
  },
  kill(t) {
    noise(t, 0.2, 0.6, 700);
    tone(t, 620, 0.16, 'square', 0.3, 70);
  },
  tick(t) {
    tone(t, 300, 0.05, 'square', 0.2, 200);
  },
  bash(t) {
    tone(t, 95, 0.14, 'square', 0.5, 30);
    noise(t, 0.1, 0.7, 500, 'lowpass');
    noise(t, 0.05, 0.4, 3000);
  },
  slam(t) {
    tone(t, 150, 0.28, 'sine', 1, 34);
    noise(t, 0.16, 0.6, 300, 'lowpass');
  },
  dock(t) {
    tone(t, 330, 0.05, 'square', 0.15);
    tone(t + 0.05, 495, 0.07, 'square', 0.15);
  },
  pick(t) {
    tone(t, 660, 0.05, 'square', 0.13);
    tone(t + 0.04, 990, 0.06, 'square', 0.12);
  },
  dry(t) {
    tone(t, 130, 0.09, 'square', 0.2);
  },
  warn(t) {
    for (let i = 0; i < 3; i++) tone(t + i * 0.16, 740, 0.08, 'sawtooth', 0.16);
  },
  die(t) {
    tone(t, 440, 0.6, 'sawtooth', 0.4, 40);
    tone(t, 220, 0.7, 'square', 0.25, 30);
  },
  clear(t) {
    [0, 4, 7, 12].forEach((n, i) => tone(t + i * 0.09, 440 * 2 ** (n / 12), 0.3, 'triangle', 0.3));
  },
};

function sfx(name) {
  if (audioCtx && save.snd) SOUNDS[name](audioCtx.currentTime);
}
