// Synthesized sound effects: no files, just oscillators and noise through the
// Web Audio API. The context is created on a user gesture and nothing here
// throws, so a browser that refuses audio can never break the game loop.

const MASTER_GAIN = 0.5;

let ctx = null;
let out = null;
let noiseBuffer = null;
// True while the browser holds the context suspended, i.e. before it has
// accepted a gesture; the tune is restarted once it lets the clock run.
let suspended = false;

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
    musicBus = created.createGain();
    musicBus.connect(master);
    ctx = created;
    out = master;
    suspended = created.state !== 'running';
    // A phone keeps the context suspended until it accepts a gesture; notes
    // queued in the meantime would arrive late or not at all, so the tune is
    // started again the moment the browser lets the clock run.
    if (created.addEventListener) created.addEventListener('statechange', onContextState);
    wake();
  } catch {
    // A throw happens before ctx is set, so playSfx simply stays silent.
  }
  // A tune asked for before the gesture starts the moment the context exists.
  if (wantedMusic) playMusic(wantedMusic);
}

// Suspended contexts resume on the next gesture; a refusal is ignored rather
// than left as an unhandled rejection.
function wake() {
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

/** The browser released the audio clock: start the current tune over cleanly. */
function onContextState() {
  if (!ctx) return;
  if (ctx.state === 'running') {
    if (!suspended) return;
    suspended = false;
    restartMusic();
  } else if (ctx.state === 'suspended') {
    suspended = true;
  }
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
  // The floor gives way: a deep boom under a crack of splintering boards.
  slam(t) {
    tone(t, { type: 'sine', from: 120, to: 36, dur: 0.32, peak: 0.36 });
    noise(t, { filter: 'lowpass', freq: 1500, sweep: 160, dur: 0.26, peak: 0.28 });
    tone(t + 0.02, { type: 'square', from: 340, to: 130, dur: 0.1, peak: 0.06 });
  },
  // A floor wave catches you: fire crackling over the boards, not a wet
  // cheese landing, so the two hits never sound alike.
  flare(t) {
    noise(t, { filter: 'bandpass', freq: 1500, sweep: 360, dur: 0.18, peak: 0.26 });
    tone(t, { type: 'sawtooth', from: 440, to: 96, dur: 0.2, peak: 0.16 });
    tone(t + 0.03, { type: 'sine', from: 170, to: 52, dur: 0.18, peak: 0.2 });
    noise(t, { filter: 'highpass', freq: 4200, sweep: 1200, dur: 0.14, peak: 0.09 });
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

/* ------------------------------------------------------------------ */
/* Music                                                              */
/* ------------------------------------------------------------------ */

// Short loops from the same oscillators: an orchestral theme for the title
// and the opening crawl, a room tune that starts with the run, and a fast boss
// tune for the angel fight. A timer queues each loop slightly ahead of the
// audio clock, so the loop points never gap, and nothing here can stall the
// game loop.

const MUSIC_GAIN = 0.3;
const MUSIC_LOOKAHEAD = 0.6;

let musicBus = null;
let musicGain = null;
let music = null;
let wantedMusic = null;
let musicTimer = 0;

/** Hz of a MIDI note number, so the tunes below read as notes. */
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

/** Bowed strings: two detuned saws under a low-pass, swelling in and out. */
function strings(t, midi, dur, gain, cutoff = 1600, attack = 0.12) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const amp = ctx.createGain();
  const end = t + dur;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + attack);
  amp.gain.setValueAtTime(gain, Math.max(t + attack, end - 0.1));
  amp.gain.exponentialRampToValueAtTime(0.0001, end + 0.22);
  filter.connect(amp).connect(musicGain);
  for (const cents of [-7, 7]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = hz(midi);
    osc.detune.value = cents;
    osc.connect(filter);
    osc.start(t);
    osc.stop(end + 0.26);
  }
}

/** A brass stab: a square whose low-pass shuts as the note falls away. */
function brass(t, midi, dur, gain = 0.12) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(3000, t);
  filter.frequency.exponentialRampToValueAtTime(900, t + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  filter.connect(amp).connect(musicGain);
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = hz(midi);
  osc.connect(filter);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A bright pluck, for the room tune's arpeggio. */
function pluck(t, midi, dur, gain) {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  amp.connect(musicGain);
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = hz(midi);
  osc.connect(amp);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** The room tune's walking bass: a saw under a fixed low-pass. */
function bass(t, midi, dur, gain) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  filter.connect(amp).connect(musicGain);
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = hz(midi);
  osc.connect(filter);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A hit of filtered noise: the kit's snare and hats, the drum's body. */
function drum(t, gain, dur, freq, sweep, filter) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.frequency.setValueAtTime(freq, t);
  biquad.frequency.exponentialRampToValueAtTime(Math.max(40, sweep), t + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(biquad).connect(amp).connect(musicGain);
  src.start(t);
  src.stop(t + dur + 0.02);
}

/** The kettle drum: a sine falling to pitch over a low thump. */
function timpani(t, midi, gain) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(hz(midi) * 1.6, t);
  osc.frequency.exponentialRampToValueAtTime(hz(midi), t + 0.09);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  osc.connect(amp).connect(musicGain);
  osc.start(t);
  osc.stop(t + 0.6);
  drum(t, gain * 0.5, 0.16, 240, 70, 'lowpass');
}

/** The room tune's kick: a sine dropping below the bass. */
function kick(t, gain) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(46, t + 0.13);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(amp).connect(musicGain);
  osc.start(t);
  osc.stop(t + 0.18);
}

/** The title's orchestral loop: 16 beats at 84 bpm in D minor. */
function titleTheme() {
  const beat = 60 / 84;
  const events = [];
  const at = (beats) => beats * beat;

  const bars = [
    { root: 38, chord: [62, 65, 69] }, // D minor
    { root: 34, chord: [58, 62, 65] }, // B flat
    { root: 41, chord: [57, 60, 65] }, // F
    { root: 33, chord: [57, 61, 64] }, // A, the major turn home
  ];

  bars.forEach((bar, i) => {
    const start = at(i * 4);
    events.push({ at: start, play: (t) => strings(t, bar.root, beat * 3.7, 0.14, 520, 0.1) });
    for (const midi of bar.chord) {
      events.push({ at: start + 0.03, play: (t) => strings(t, midi, beat * 3.5, 0.06, 1900, 0.24) });
    }
  });

  // Kettle drums: a boom on the downbeat, small rolls carrying into the next bar.
  events.push({ at: 0, play: (t) => timpani(t, 38, 0.4) });
  for (let i = 0; i < 4; i++) {
    events.push({ at: at(2.4 + i * 0.18), play: (t) => timpani(t, 38, 0.1 + i * 0.04) });
  }
  events.push({ at: at(4), play: (t) => timpani(t, 34, 0.3) });
  events.push({ at: at(8), play: (t) => timpani(t, 41, 0.34) });
  events.push({ at: at(12), play: (t) => timpani(t, 33, 0.34) });
  for (let i = 0; i < 3; i++) {
    events.push({ at: at(14 + i * 0.22), play: (t) => timpani(t, 33, 0.12 + i * 0.06) });
  }

  // A brass line climbing over the four chords.
  const line = [
    [0, 69, 1.4], [1.5, 65, 0.8], [2.5, 64, 1.2],
    [4, 62, 1.4], [5.5, 65, 0.8], [6.5, 67, 1.2],
    [8, 69, 1.4], [9.5, 72, 0.8], [10.5, 70, 1.2],
    [12, 69, 1], [13, 73, 1], [14, 76, 1.8],
  ];
  for (const [beatAt, midi, beats] of line) {
    events.push({ at: at(beatAt), play: (t) => brass(t, midi, beats * beat * 0.95, 0.12) });
    events.push({ at: at(beatAt), play: (t) => strings(t, midi - 12, beats * beat, 0.045, 2300, 0.05) });
  }

  return { length: at(16), events };
}

/** The kitchen loop: 16 beats at 132 bpm in A minor over a small kit. */
function roomTheme() {
  const beat = 60 / 132;
  const events = [];
  const at = (beats) => beats * beat;

  const bars = [
    { root: 45, tones: [57, 60, 64] }, // A minor
    { root: 41, tones: [57, 60, 65] }, // F
    { root: 48, tones: [55, 60, 64] }, // C
    { root: 43, tones: [55, 59, 62] }, // G
  ];
  const arp = [0, 1, 2, 1, 0, 2, 1, 2];

  bars.forEach((bar, b) => {
    for (let i = 0; i < 8; i++) {
      const start = at(b * 4 + i * 0.5);
      const root = i % 2 ? bar.root + 12 : bar.root;
      events.push({ at: start, play: (t) => bass(t, root, beat * 0.42, 0.1) });
      const midi = bar.tones[arp[i]] + 12;
      events.push({ at: start, play: (t) => pluck(t, midi, 0.15, 0.075) });
    }
  });

  // Kit: kick on the beat, snare on two and four, hats between.
  for (let b = 0; b < 16; b++) {
    if (b % 2 === 0) events.push({ at: at(b), play: (t) => kick(t, 0.22) });
    if (b % 4 === 1 || b % 4 === 3) {
      events.push({ at: at(b), play: (t) => drum(t, 0.09, 0.11, 2400, 900, 'bandpass') });
    }
    events.push({ at: at(b + 0.5), play: (t) => drum(t, 0.035, 0.04, 7000, 5000, 'highpass') });
  }

  // A syncopated hook over the chords.
  const hook = [
    [0, 69, 0.45], [0.5, 72, 0.45], [1, 76, 0.9], [2, 74, 0.45], [2.5, 72, 0.45], [3, 69, 0.9],
    [4, 65, 0.45], [4.5, 69, 0.45], [5, 72, 0.9], [6, 69, 0.9], [7, 65, 0.9],
    [8, 67, 0.45], [8.5, 72, 0.45], [9, 76, 0.9], [10, 79, 0.9], [11, 76, 0.9],
    [12, 74, 0.45], [12.5, 71, 0.45], [13, 67, 0.9], [14, 74, 1.5],
  ];
  for (const [beatAt, midi, beats] of hook) {
    events.push({ at: at(beatAt), play: (t) => brass(t, midi, beats * beat * 0.9, 0.085) });
  }

  return { length: at(16), events };
}

/** The living room's lounge loop: 16 swung beats at 112 bpm in C. */
function livingTheme() {
  const beat = 60 / 112;
  const events = [];
  const at = (beats) => beats * beat;
  // The offbeats land a little late, so the room shuffles rather than marches.
  const swing = (beats) => at(beats + (beats % 1 === 0.5 ? 0.09 : 0));

  const bars = [
    { root: 48, tones: [60, 64, 67, 71] }, // C major 7
    { root: 45, tones: [57, 60, 64, 67] }, // A minor 7
    { root: 50, tones: [62, 65, 69, 72] }, // D minor 7
    { root: 43, tones: [55, 59, 62, 65] }, // G 7, the turn home
  ];

  // A soft string pad: one long swell per bar keeps the room furnished.
  bars.forEach((bar, b) => {
    for (const midi of bar.tones.slice(0, 3)) {
      events.push({ at: at(b * 4), play: (t) => strings(t, midi, beat * 3.9, 0.035, 1200, 0.5) });
    }
  });

  // A walking bass on the beat, stepping a fifth and an octave between roots.
  const walk = [0, 7, 12, 7];
  bars.forEach((bar, b) => {
    walk.forEach((step, i) => {
      events.push({ at: at(b * 4 + i), play: (t) => bass(t, bar.root + step - 12, beat * 0.85, 0.11) });
    });
  });

  // Swung chord strums: the pluck arpeggio answers between the bass notes.
  const arp = [0, 2, 1, 3, 2, 1, 3, 0];
  bars.forEach((bar, b) => {
    for (let i = 0; i < 8; i++) {
      const midi = bar.tones[arp[i]] + 12;
      events.push({ at: swing(b * 4 + i * 0.5), play: (t) => pluck(t, midi, beat * 0.24, 0.06) });
    }
  });

  // Brushes: a soft swish on every beat, a snare on two and four, and a
  // quiet hat on each swung offbeat.
  for (let b = 0; b < 16; b++) {
    events.push({ at: at(b), play: (t) => drum(t, 0.045, 0.13, 2600, 1400, 'lowpass') });
    if (b % 4 === 1 || b % 4 === 3) {
      events.push({ at: at(b), play: (t) => drum(t, 0.07, 0.12, 1900, 700, 'bandpass') });
    }
    events.push({ at: swing(b + 0.5), play: (t) => drum(t, 0.022, 0.05, 8000, 6500, 'highpass') });
  }

  // The melody: an easy brass line that leans on the sevenths under it.
  const line = [
    [0, 71, 0.9], [1, 72, 0.9], [2, 71, 1.4], [3.5, 67, 0.4],
    [4, 69, 2.2], [7, 71, 0.9],
    [8, 72, 0.9], [9, 74, 0.9], [10, 72, 1.4], [11.5, 69, 0.4],
    [12, 71, 1.4], [13, 67, 0.9], [14, 59, 1.6],
  ];
  for (const [beatAt, midi, beats] of line) {
    const start = swing(beatAt);
    events.push({ at: start, play: (t) => brass(t, midi, beats * beat * 0.95, 0.075) });
    events.push({ at: start, play: (t) => pluck(t, midi - 12, beats * beat, 0.04) });
  }

  return { length: at(16), events };
}

/** The living room boss: 16 heavy beats at 144 bpm in E minor, all floor. */
function hearthTheme() {
  const beat = 60 / 144;
  const events = [];
  const at = (beats) => beats * beat;

  const bars = [
    { root: 40, tones: [64, 67, 71] }, // E minor
    { root: 36, tones: [60, 64, 67] }, // C
    { root: 43, tones: [62, 67, 71] }, // G
    { root: 38, tones: [62, 66, 69] }, // D
  ];

  // The floor itself is the kit: a drum on every beat and a timpani on the bar.
  bars.forEach((bar, b) => {
    for (let i = 0; i < 4; i++) {
      events.push({ at: at(b * 4 + i), play: (t) => kick(t, i % 2 === 0 ? 0.26 : 0.17) });
    }
    events.push({ at: at(b * 4 + 2.5), play: (t) => drum(t, 0.11, 0.16, 900, 180, 'lowpass') });
    events.push({ at: at(b * 4 + 3), play: (t) => timpani(t, bar.root, 0.28) });
  });

  // A low march: basses on every half beat, stepping the fifth and the octave.
  bars.forEach((bar, b) => {
    for (let i = 0; i < 8; i++) {
      const step = i % 2 === 0 ? 0 : 7;
      const lift = i === 3 || i === 7 ? 12 : 0;
      const midi = bar.root + step - 12 + lift;
      events.push({ at: at(b * 4 + i * 0.5), play: (t) => bass(t, midi, beat * 0.4, 0.12) });
    }
  });

  // Call and answer: the brass barks on the beat, the organ answers off it.
  const call = [
    [0, 64, 0.45], [0.75, 67, 0.3], [1.5, 71, 0.45], [2.25, 69, 0.3], [2.75, 67, 0.8],
    [4, 64, 0.45], [4.75, 67, 0.3], [5.5, 72, 0.45], [6.25, 71, 0.3], [6.75, 67, 0.8],
    [8, 67, 0.45], [8.75, 71, 0.3], [9.5, 74, 0.45], [10.25, 72, 0.3], [10.75, 71, 0.8],
    [12, 69, 0.45], [12.75, 71, 0.3], [13.5, 74, 0.9], [14.5, 71, 1.2],
  ];
  for (const [beatAt, midi, beats] of call) {
    events.push({ at: at(beatAt), play: (t) => brass(t, midi, beats * beat * 0.95, 0.1) });
    events.push({ at: at(beatAt + 0.25), play: (t) => pluck(t, midi + 12, beat * 0.28, 0.055) });
  }

  return { length: at(16), events };
}

/** The boss fight loop: 16 beats at 168 bpm in D minor, all drive. */
function bossTheme() {
  const beat = 60 / 168;
  const events = [];
  const at = (beats) => beats * beat;

  const bars = [
    { root: 38, chord: [62, 65, 69] }, // D minor
    { root: 34, chord: [58, 62, 65] }, // B flat
    { root: 31, chord: [55, 58, 62] }, // G minor
    { root: 33, chord: [57, 61, 64] }, // A, the dominant pulling home
  ];

  // Low brass ostinato pumping eighths: the whole fight in one motion.
  bars.forEach((bar, b) => {
    for (let i = 0; i < 8; i++) {
      const start = at(b * 4 + i * 0.5);
      const midi = i % 4 === 3 ? bar.root + 12 : bar.root;
      events.push({ at: start, play: (t) => brass(t, midi, beat * 0.3, 0.1) });
    }
  });

  // String tremolo: fast eighths on the top two chord tones.
  bars.forEach((bar, b) => {
    for (let i = 0; i < 8; i++) {
      const midi = bar.chord[i % 2] + 12;
      events.push({ at: at(b * 4 + i * 0.5), play: (t) => strings(t, midi, beat * 0.34, 0.05, 2400, 0.02) });
    }
  });

  // Kit: kick on every beat, snare on two and four, hats on the offbeats.
  for (let b = 0; b < 16; b++) {
    events.push({ at: at(b), play: (t) => kick(t, 0.3) });
    if (b % 4 === 1 || b % 4 === 3) {
      events.push({ at: at(b), play: (t) => drum(t, 0.14, 0.1, 2600, 900, 'bandpass') });
    }
    events.push({ at: at(b + 0.5), play: (t) => drum(t, 0.05, 0.03, 8000, 6000, 'highpass') });
  }

  // Timpani on every bar, then a warning roll into the boss's dive.
  for (let b = 0; b < 4; b++) {
    events.push({ at: at(b * 4), play: (t) => timpani(t, bars[b].root, 0.36) });
  }
  for (let i = 0; i < 6; i++) {
    events.push({ at: at(12 + i * 0.25), play: (t) => timpani(t, 33, 0.14 + i * 0.03) });
  }

  // A brass alarm climbing through the last two bars.
  const alarm = [
    [8, 69, 0.6], [8.75, 72, 0.5], [9.5, 76, 0.5], [10.25, 79, 0.5], [11, 81, 0.9],
    [12, 76, 0.5], [12.75, 74, 0.5], [13.5, 72, 0.5], [14.25, 69, 1.2],
  ];
  for (const [beatAt, midi, beats] of alarm) {
    events.push({ at: at(beatAt), play: (t) => brass(t, midi, beats * beat, 0.12) });
  }

  return { length: at(16), events };
}

const TRACKS = { title: titleTheme, kitchen: roomTheme, living: livingTheme, boss: bossTheme, hearth: hearthTheme };

/** Queue whole loops of the current tune up to the lookahead. */
function pumpMusic() {
  if (!ctx || !music || !musicGain) return;
  // A backgrounded tab leaves the clock behind; skip to now rather than pile
  // up a burst of loops that would all sound at once.
  if (music.nextLoopAt < ctx.currentTime - 0.25) music.nextLoopAt = ctx.currentTime + 0.05;
  let guard = 0;
  while (music.nextLoopAt < ctx.currentTime + MUSIC_LOOKAHEAD && guard < 4) {
    const loopStart = music.nextLoopAt;
    for (const ev of music.events) {
      try {
        ev.play(loopStart + ev.at);
      } catch {
        // A refused note is dropped; the rest of the tune keeps going.
      }
    }
    music.nextLoopAt += music.length;
    guard += 1;
  }
}

/**
 * Stop queueing loops, then fade out and detach the tune's own channel. Every
 * loop is queued in one go, so a tune that is merely not rescheduled would keep
 * sounding notes queued for the rest of its loop: the channel is what silences
 * them, at once, without a click.
 */
function haltMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = 0;
  }
  music = null;
  const channel = musicGain;
  musicGain = null;
  if (!channel) return;
  const now = ctx.currentTime;
  try {
    channel.gain.cancelScheduledValues(now);
    channel.gain.setValueAtTime(channel.gain.value, now);
    channel.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
  } catch {
    // A refused ramp still leaves the channel detached below.
  }
  // Detaching drops every note already queued on it, so none can leak into
  // the next tune; the fade first keeps the cut from clicking.
  window.setTimeout(() => channel.disconnect(), 400);
}

/** Start the current tune again from its first loop, e.g. when audio wakes. */
function restartMusic() {
  const name = music && music.name;
  if (!name) return;
  haltMusic();
  playMusic(name);
}

/** Switch to a looping tune, or hold it until the first gesture wakes audio. */
export function playMusic(name) {
  wantedMusic = name;
  if (!ctx) return;
  if (music && music.name === name) return;
  haltMusic();
  const build = TRACKS[name];
  if (!build) return;
  const tune = build();
  const channel = ctx.createGain();
  channel.gain.value = MUSIC_GAIN;
  channel.connect(musicBus);
  musicGain = channel;
  music = { name, length: tune.length, events: tune.events, nextLoopAt: ctx.currentTime + 0.16 };
  pumpMusic();
  musicTimer = setInterval(pumpMusic, 90);
}
