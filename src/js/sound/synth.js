// Every sound is made on the spot: there are no sound files.
let audioCtx;
let masterGain;
let noiseBuffer;
let musicBus;

function startAudio() {
  if (audioCtx) {
    if (audioCtx.state !== 'running') audioCtx.resume();
    return;
  }
  try {
    audioCtx = new (window.AudioContext || webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = save.snd ? 0.5 : 0;
    const c = audioCtx.createDynamicsCompressor();
    masterGain.connect(c);
    c.connect(audioCtx.destination);
    musicBus = audioCtx.createGain();
    musicBus.gain.value = 0.55;
    musicBus.connect(masterGain);
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.5, audioCtx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    music.next = audioCtx.currentTime + 0.05;
  } catch {
    audioCtx = null;
  }
}

// time: when. freq: pitch, sliding to slideTo. volume: 0 to 1. lowpass: muffles it above this pitch
function tone(time, freq, length, wave, volume, slideTo, out = masterGain, lowpass) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const end = time + length;
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, time);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, end);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  if (lowpass) {
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpass, time);
    filter.frequency.exponentialRampToValueAtTime(160, end);
    filter.Q.value = 7;
    osc.connect(filter).connect(gain);
  } else osc.connect(gain);
  gain.connect(out);
  osc.start(time);
  osc.stop(end + 0.02);
}

function noise(time, length, volume, freq, filterType = 'highpass', out = masterGain) {
  const source = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  source.buffer = noiseBuffer;
  filter.type = filterType;
  filter.frequency.value = freq;
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(time, random() * 0.2, length);
}
