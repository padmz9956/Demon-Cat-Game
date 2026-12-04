// Synthesized sound effects: no files, just oscillators and noise through the
// Web Audio API. The context is created on a user gesture and nothing here
// throws, so a browser that refuses audio can never break the game loop.

const MASTER_GAIN = 0.5;

let ctx = null;
let out = null;
let noiseBuffer = null;

/** Create (or wake) the context. Call it from a user gesture, e.g. the Start click. */
export function unlockAudio() {
  if (ctx) {
    wake();
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const created = new AudioCtx();
    const master = created.createGain();
    master.gain.value = MASTER_GAIN;
    master.connect(created.destination);
    // ctx and out are set together, so a set ctx always has a master to play into.
    noiseBuffer = whiteNoise(created);
    ctx = created;
    out = master;
    wake();
  } catch {
    // A throw happens before ctx is set, so playSfx simply stays silent.
  }
}

// Suspended contexts resume on the next gesture; a refusal is ignored rather
// than left as an unhandled rejection.
function wake() {
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

function whiteNoise(created) {
  const buffer = created.createBuffer(1, Math.floor(created.sampleRate * 0.4), created.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A short attack and decay, feeding the master; connect a source into it. */
function envelope(t, peak, dur) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  gain.connect(out);
  return gain;
}

/** A pitched blip, sliding from `from` to `to` Hz (default: a steady note). */
function tone(t, { type, from, to = from, dur, peak }) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  osc.connect(envelope(t, peak, dur));
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A burst of filtered white noise, its filter sliding to `sweep` Hz. */
function noise(t, { filter, freq, sweep, dur, peak }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.frequency.setValueAtTime(freq, t);
  biquad.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  src.connect(biquad).connect(envelope(t, peak, dur));
  src.start(t);
  src.stop(t + dur + 0.02);
}

const SFX = {
  // Rising square blip: the classic NES hop.
  jump(t) {
    tone(t, { type: 'square', from: 300, to: 640, dur: 0.1, peak: 0.16 });
  },
  // Weight under the feet: a low sine drop plus a short smack of noise.
  stomp(t) {
    tone(t, { type: 'sine', from: 150, to: 52, dur: 0.14, peak: 0.32 });
    noise(t, { filter: 'lowpass', freq: 1100, sweep: 220, dur: 0.1, peak: 0.2 });
  },
  // Two detuned slides falling together with a gritty band: wrong, not fatal.
  hurt(t) {
    tone(t, { type: 'square', from: 700, to: 110, dur: 0.26, peak: 0.18 });
    tone(t, { type: 'sawtooth', from: 520, to: 86, dur: 0.26, peak: 0.09 });
    noise(t, { filter: 'bandpass', freq: 1800, sweep: 300, dur: 0.16, peak: 0.14 });
  },
  // A mouse takes a hit: a short low thud under a dusty band.
  hit(t) {
    tone(t, { type: 'sine', from: 320, to: 140, dur: 0.09, peak: 0.2 });
    noise(t, { filter: 'bandpass', freq: 1200, sweep: 400, dur: 0.08, peak: 0.15 });
  },
  // Claw Swipe: a quick swish of air, no pitch.
  claw(t) {
    noise(t, { filter: 'bandpass', freq: 700, sweep: 2800, dur: 0.12, peak: 0.16 });
  },
  // Yarn Ball: a bouncy rising blip plus the throw's soft puff.
  yarn(t) {
    tone(t, { type: 'triangle', from: 300, to: 680, dur: 0.12, peak: 0.18 });
    noise(t, { filter: 'lowpass', freq: 800, sweep: 300, dur: 0.08, peak: 0.07 });
  },
  // Static Fur: a crackling band over an electric buzz.
  static(t) {
    noise(t, { filter: 'bandpass', freq: 3200, sweep: 1400, dur: 0.22, peak: 0.22 });
    tone(t, { type: 'square', from: 1200, to: 900, dur: 0.14, peak: 0.1 });
  },
  // Bubble Paw: a soft watery bloop, then a smaller echo.
  bubble(t) {
    tone(t, { type: 'sine', from: 250, to: 600, dur: 0.18, peak: 0.22 });
    tone(t + 0.1, { type: 'sine', from: 420, to: 780, dur: 0.12, peak: 0.1 });
  },
  // Whisker Beam: a fast zap, saw and square falling together.
  beam(t) {
    tone(t, { type: 'sawtooth', from: 1400, to: 280, dur: 0.22, peak: 0.18 });
    tone(t, { type: 'square', from: 2400, to: 700, dur: 0.2, peak: 0.06 });
  },
  // Hairball: a wet hack, then the lob's low puff.
  hairball(t) {
    tone(t, { type: 'sawtooth', from: 260, to: 110, dur: 0.2, peak: 0.18 });
    noise(t, { filter: 'lowpass', freq: 900, sweep: 300, dur: 0.18, peak: 0.16 });
  },
  // Cheese leaving the angel: a small wax pluck that falls away.
  drop(t) {
    tone(t, { type: 'sine', from: 760, to: 420, dur: 0.08, peak: 0.14 });
    noise(t, { filter: 'bandpass', freq: 900, sweep: 280, dur: 0.05, peak: 0.05 });
  },
  // Cheese landing or hitting Mittens: a wet slap over a low knock.
  splat(t) {
    noise(t, { filter: 'bandpass', freq: 2200, sweep: 500, dur: 0.14, peak: 0.2 });
    tone(t, { type: 'sine', from: 200, to: 90, dur: 0.12, peak: 0.2 });
  },
  // The angel goes down: a long fall from grace, ending in a low boom.
  bossDown(t) {
    tone(t, { type: 'sawtooth', from: 980, to: 120, dur: 0.5, peak: 0.16 });
    tone(t, { type: 'triangle', from: 620, to: 160, dur: 0.45, peak: 0.12 });
    noise(t, { filter: 'highpass', freq: 4000, sweep: 600, dur: 0.5, peak: 0.06 });
    tone(t + 0.18, { type: 'sine', from: 120, to: 40, dur: 0.35, peak: 0.22 });
  },
  // Two quick triangle notes, the coin chime.
  fish(t) {
    tone(t, { type: 'triangle', from: 880, dur: 0.055, peak: 0.18 });
    tone(t + 0.06, { type: 'triangle', from: 1320, dur: 0.09, peak: 0.16 });
  },
  // Softer three-note rise, warmer than the fish chime.
  heart(t) {
    tone(t, { type: 'triangle', from: 660, dur: 0.08, peak: 0.16 });
    tone(t + 0.07, { type: 'triangle', from: 880, dur: 0.08, peak: 0.16 });
    tone(t + 0.14, { type: 'triangle', from: 1100, dur: 0.12, peak: 0.16 });
  },
  // A rising triangle sweep with a high shimmer: something is being offered.
  power(t) {
    tone(t, { type: 'triangle', from: 520, to: 1560, dur: 0.34, peak: 0.18 });
    tone(t + 0.04, { type: 'square', from: 1040, to: 2080, dur: 0.2, peak: 0.06 });
    noise(t, { filter: 'highpass', freq: 2600, sweep: 5200, dur: 0.3, peak: 0.05 });
  },
};

/** Play one named effect; silent before the gesture and after a refusal. */
export function playSfx(name) {
  const play = SFX[name];
  if (!ctx || !play) return;
  try {
    play(ctx.currentTime);
  } catch {
    // A refused node stays silent; it never stops the game loop.
  }
}
