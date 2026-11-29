// Audio engine: sampled + synthesized instruments, a synthesized drum kit, three
// mixer buses (chords, bass, drums) and genre "production" presets (EQ,
// saturation, compression, reverb, delay, chorus, tape wow, vinyl noise).
//
// Samples: tonejs-instruments packs (MIT), loaded per note from jsDelivr's npm
// mirror on first use and cached by the browser.
import { SAMPLE_PACKS } from './samples.js';

const SAMPLE_BASE = (typeof window !== 'undefined' && window.YULE_SAMPLE_BASE) || 'https://cdn.jsdelivr.net/npm/';

// ---------------------------------------------------------------------------
// Catalogues

const S = (pack, trim = 1, sustain = false) => ({ type: 'sample', layers: [{ pack, min: 0, max: 127 }], trim, sustain });
const L = (layers, trim = 1, sustain = true) => ({ type: 'sample', layers, trim, sustain });
const Y = (voice, trim = 1) => ({ type: 'synth', voice, trim });

export const INSTRUMENTS = [
  { id: 'piano', name: 'Grand piano', group: 'Keys', ...S('piano', 1.1) },
  { id: 'epiano', name: 'Electric piano', group: 'Keys', ...Y('epiano', 0.9) },
  { id: 'organ', name: 'Pipe organ', group: 'Keys', ...S('organ', 0.45, true) },
  { id: 'harmonium', name: 'Harmonium', group: 'Keys', ...S('harmonium', 0.55, true) },
  { id: 'celesta', name: 'Celesta', group: 'Bells & mallets', ...Y('celesta') },
  { id: 'musicbox', name: 'Music box', group: 'Bells & mallets', ...Y('musicbox') },
  { id: 'vibes', name: 'Vibraphone', group: 'Bells & mallets', ...Y('vibes') },
  { id: 'glock', name: 'Glockenspiel', group: 'Bells & mallets', ...Y('glock', 0.8) },
  { id: 'xylophone', name: 'Xylophone', group: 'Bells & mallets', ...S('xylophone', 0.8) },
  { id: 'bells', name: 'Church bells', group: 'Bells & mallets', ...Y('bells', 0.8) },
  { id: 'harp', name: 'Harp', group: 'Strings & choir', ...S('harp', 1.1) },
  { id: 'strings', name: 'String section', group: 'Strings & choir', ...L([{ pack: 'cello', min: 0, max: 57 }, { pack: 'violin', min: 58, max: 127 }], 0.7) },
  { id: 'violin', name: 'Violin', group: 'Strings & choir', ...S('violin', 0.7, true) },
  { id: 'cello', name: 'Cello', group: 'Strings & choir', ...S('cello', 0.8, true) },
  { id: 'choir', name: 'Choir “aah”', group: 'Strings & choir', ...Y('choir', 0.8) },
  { id: 'pad', name: 'Warm pad', group: 'Strings & choir', ...Y('pad', 0.8) },
  { id: 'nylon', name: 'Nylon guitar', group: 'Guitars', ...S('guitar-nylon', 1.1) },
  { id: 'acoustic', name: 'Steel guitar', group: 'Guitars', ...S('guitar-acoustic', 1) },
  { id: 'jazzguitar', name: 'Jazz guitar', group: 'Guitars', ...S('guitar-electric', 1) },
  { id: 'flute', name: 'Flute', group: 'Winds & brass', ...S('flute', 0.6, true) },
  { id: 'clarinet', name: 'Clarinet', group: 'Winds & brass', ...S('clarinet', 0.6, true) },
  { id: 'sax', name: 'Saxophone', group: 'Winds & brass', ...S('saxophone', 0.6, true) },
  { id: 'trumpet', name: 'Trumpet', group: 'Winds & brass', ...S('trumpet', 0.55, true) },
  { id: 'horn', name: 'French horn', group: 'Winds & brass', ...S('french-horn', 0.6, true) },
  { id: 'trombone', name: 'Trombone', group: 'Winds & brass', ...S('trombone', 0.6, true) },
  { id: 'brass', name: 'Brass section', group: 'Winds & brass', ...L([{ pack: 'trombone', min: 0, max: 55 }, { pack: 'french-horn', min: 56, max: 64 }, { pack: 'trumpet', min: 65, max: 127 }], 0.55) },
  { id: 'woodwinds', name: 'Woodwinds', group: 'Winds & brass', ...L([{ pack: 'bassoon', min: 0, max: 54 }, { pack: 'clarinet', min: 55, max: 67 }, { pack: 'flute', min: 68, max: 127 }], 0.6) },
  { id: 'synth80s', name: '’80s poly synth', group: 'Synth', ...Y('synth80s', 0.6) },
];

export const BASS_INSTRUMENTS = [
  // Plucked jazz upright, darkened and shortened for a muted, thumpy pizzicato.
  { id: 'upright', name: 'Upright bass (jazz pizz)', ...S('fluid:acoustic_bass', 1.5), lp: 950, decay: 0.38 },
  { id: 'bowed', name: 'Bowed contrabass', ...S('contrabass', 1.2, true) },
  { id: 'electric', name: 'Electric bass', ...S('bass-electric', 1) },
  { id: 'tuba', name: 'Tuba', ...S('tuba', 0.8, true) },
  { id: 'bassoon', name: 'Bassoon', ...S('bassoon', 0.8, true) },
  { id: 'pianobass', name: 'Piano left hand', ...S('piano', 1) },
  { id: 'synthbass', name: 'Synth bass', ...Y('synthbass', 0.8) },
];

// Production presets. eq: [lowGain, midFreq, midGain, highGain] in dB.
export const PRODUCTIONS = [
  { id: 'studio', name: 'Clean studio', blurb: 'Natural, balanced room', eq: [0, 1000, 0, 0], hp: 30, lp: 18000, drive: 0, comp: [-18, 2], rev: { decay: 1.2, pre: 0.01, tone: 0.6, mix: [0.18, 0.05, 0.12] }, width: 1 },
  { id: 'livingroom', name: 'Living room', blurb: 'Warm, close and cosy', eq: [2, 2500, -1, -2], hp: 40, lp: 12000, drive: 0.05, comp: [-16, 1.8], rev: { decay: 0.7, pre: 0.005, tone: 0.35, mix: [0.16, 0.04, 0.1] }, width: 0.8 },
  { id: 'cathedral', name: 'Cathedral', blurb: 'Huge stone reverb for carols', eq: [1, 800, -1, 1], hp: 40, lp: 16000, drive: 0, comp: [-20, 2], rev: { decay: 5.5, pre: 0.04, tone: 0.45, mix: [0.42, 0.18, 0.3] }, width: 1 },
  { id: 'church', name: 'Gospel church', blurb: 'Big warm sanctuary', eq: [3, 900, 1, 0], hp: 35, lp: 15000, drive: 0.12, comp: [-20, 3], rev: { decay: 3, pre: 0.025, tone: 0.5, mix: [0.3, 0.1, 0.22] }, width: 1 },
  { id: 'concert', name: 'Concert hall', blurb: 'Orchestral hall, wide and airy', eq: [0, 1200, 0, 1.5], hp: 30, lp: 18000, drive: 0, comp: [-22, 1.5], rev: { decay: 2.6, pre: 0.03, tone: 0.6, mix: [0.3, 0.12, 0.2] }, width: 1.2 },
  { id: 'bluenote', name: 'Blue Note ’50s', blurb: 'Warm tape, narrow stereo, small room', eq: [2, 1800, 1.5, -4], hp: 60, lp: 9000, drive: 0.25, comp: [-18, 2.5], rev: { decay: 0.9, pre: 0.012, tone: 0.3, mix: [0.2, 0.05, 0.18] }, width: 0.35 },
  { id: 'bigband', name: 'Big band hall', blurb: 'Bright brass room, swinging', eq: [1, 2800, 2, 2], hp: 40, lp: 16000, drive: 0.1, comp: [-18, 2.5], rev: { decay: 2.2, pre: 0.02, tone: 0.6, mix: [0.26, 0.08, 0.2] }, width: 1.1 },
  { id: 'wallofsound', name: 'Wall of Sound ’63', blurb: 'Echo chamber, mono, squashed', eq: [3, 1500, 2, -1], hp: 50, lp: 11000, drive: 0.35, comp: [-28, 6], rev: { decay: 3.2, pre: 0.02, tone: 0.45, mix: [0.45, 0.25, 0.45] }, delay: { time: 0.12, fb: 0.2, mix: 0.18 }, width: 0 },
  { id: 'slapback', name: '’50s slapback', blurb: 'Sun Studio echo, rock ’n’ roll', eq: [1, 2200, 2, -1], hp: 60, lp: 10000, drive: 0.3, comp: [-16, 3], rev: { decay: 0.6, pre: 0.005, tone: 0.4, mix: [0.12, 0.04, 0.1] }, delay: { time: 0.11, fb: 0.1, mix: 0.28 }, width: 0.4 },
  { id: 'motown', name: 'Motown ’65', blurb: 'Punchy, tambourine-bright, mono-ish', eq: [2, 2500, 2.5, 1], hp: 50, lp: 12000, drive: 0.25, comp: [-22, 4], rev: { decay: 1.6, pre: 0.015, tone: 0.5, mix: [0.22, 0.06, 0.2] }, width: 0.5 },
  { id: 'eighties', name: '’80s gated', blurb: 'Gated reverb, chorus, glossy highs', eq: [2, 1000, -1.5, 4], hp: 35, lp: 19000, drive: 0.05, comp: [-22, 4], rev: { decay: 0.45, pre: 0.01, tone: 0.8, mix: [0.3, 0.05, 0.55], gated: true }, chorus: 0.45, delay: { time: 0.375, fb: 0.3, mix: 0.12 }, width: 1.3 },
  { id: 'modernpop', name: 'Modern pop', blurb: 'Tight, bright, wide and loud', eq: [3, 400, -2, 3.5], hp: 30, lp: 20000, drive: 0.1, comp: [-24, 5], rev: { decay: 1.3, pre: 0.02, tone: 0.75, mix: [0.2, 0.03, 0.12] }, width: 1.3 },
  { id: 'lofitape', name: 'Lo-fi tape', blurb: 'Wobbly cassette, vinyl crackle, dusty', eq: [3, 1200, 1, -6], hp: 90, lp: 4200, drive: 0.4, comp: [-20, 3], rev: { decay: 1.1, pre: 0.01, tone: 0.25, mix: [0.18, 0.04, 0.14] }, wow: 0.0018, noise: 0.05, width: 0.7 },
  { id: 'cafe', name: 'Bossa café', blurb: 'Intimate, soft and breathy', eq: [1, 3000, -1, -1.5], hp: 50, lp: 13000, drive: 0.05, comp: [-18, 2], rev: { decay: 0.8, pre: 0.01, tone: 0.45, mix: [0.18, 0.05, 0.12] }, width: 0.9 },
  { id: 'gramophone', name: 'Gramophone 78', blurb: '1920s shellac: thin, mono, crackly', eq: [-6, 1500, 6, -10], hp: 300, lp: 3500, drive: 0.3, comp: [-18, 3], rev: { decay: 0.5, pre: 0.005, tone: 0.3, mix: [0.08, 0.03, 0.06] }, noise: 0.09, wow: 0.001, width: 0 },
  { id: 'attic', name: 'Music box attic', blurb: 'Small wooden room, delicate', eq: [-3, 3000, 1, 2], hp: 120, lp: 16000, drive: 0, comp: [-18, 1.5], rev: { decay: 1.4, pre: 0.008, tone: 0.65, mix: [0.3, 0.1, 0.2] }, noise: 0.015, width: 0.9 },
];

export const instrumentById = (id) => INSTRUMENTS.find((i) => i.id === id) || INSTRUMENTS[0];
export const bassById = (id) => BASS_INSTRUMENTS.find((i) => i.id === id) || BASS_INSTRUMENTS[0];
export const productionById = (id) => PRODUCTIONS.find((p) => p.id === id) || PRODUCTIONS[0];

// ---------------------------------------------------------------------------
// Context and graph

let ctx = null;
let G = null; // graph nodes
const state = { chords: 'piano', bass: 'upright', production: 'studio' };

export const audioTime = () => (ctx ? ctx.currentTime : 0);

/** Debug: peak output level since the last call (0..1). */
export function meterPeak() {
  if (!ctx || !G) return -1;
  if (!G.analyser) { G.analyser = ctx.createAnalyser(); G.analyser.fftSize = 2048; G.limiter.connect(G.analyser); }
  const d = new Float32Array(G.analyser.fftSize);
  G.analyser.getFloatTimeDomainData(d);
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v));
  return m;
}
if (typeof window !== 'undefined') window.__yuleMeter = meterPeak;
export const hasAudio = () => !!ctx;

// iOS mutes Web Audio when the ringer switch is on silent unless the page's audio
// session is "playback". Safari 17+ exposes navigator.audioSession; older iOS is
// switched over by playing a silent looping <audio> element from a user gesture.
let silentEl = null;
function unmuteIOS() {
  try {
    if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
  } catch { /* not supported */ }
  if (!/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  if (!silentEl) {
    // 0.1 s of silence, 8 kHz mono WAV.
    const n = 800;
    const buf = new Uint8Array(44 + n);
    const dv = new DataView(buf.buffer);
    const w = (o, str) => [...str].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true);
    dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); w(36, 'data'); dv.setUint32(40, n, true);
    buf.fill(128, 44);
    silentEl = document.createElement('audio');
    silentEl.setAttribute('x-webkit-airplay', 'deny');
    silentEl.preload = 'auto';
    silentEl.loop = true;
    silentEl.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  silentEl.play().catch(() => {});
}

export function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    unmuteIOS();
    ctx = new AC({ latencyHint: 'interactive' });
    build();
    applyProduction(state.production);
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

/** Call from any user gesture: creates/resumes audio and primes iOS output. */
export function unlockAudio() {
  const c = ensure();
  if (!c) return null;
  unmuteIOS();
  // A one-sample silent buffer started inside the gesture fully unlocks older WebKit.
  const b = c.createBuffer(1, 1, c.sampleRate);
  const src = c.createBufferSource();
  src.buffer = b;
  src.connect(c.destination);
  src.start(0);
  return c;
}

function build() {
  const g = {};
  g.input = ctx.createGain();
  g.hp = ctx.createBiquadFilter(); g.hp.type = 'highpass';
  g.low = ctx.createBiquadFilter(); g.low.type = 'lowshelf'; g.low.frequency.value = 180;
  g.mid = ctx.createBiquadFilter(); g.mid.type = 'peaking'; g.mid.Q.value = 0.8;
  g.high = ctx.createBiquadFilter(); g.high.type = 'highshelf'; g.high.frequency.value = 6000;
  g.lp = ctx.createBiquadFilter(); g.lp.type = 'lowpass'; g.lp.Q.value = 0.5;
  g.shaper = ctx.createWaveShaper(); g.shaper.oversample = '2x';
  // Tape wow: a short modulated delay.
  g.wow = ctx.createDelay(0.05); g.wow.delayTime.value = 0.004;
  g.wowLfo = ctx.createOscillator(); g.wowLfo.frequency.value = 0.55;
  g.wowDepth = ctx.createGain(); g.wowDepth.gain.value = 0;
  g.wowLfo.connect(g.wowDepth).connect(g.wow.delayTime); g.wowLfo.start();
  g.comp = ctx.createDynamicsCompressor(); g.comp.attack.value = 0.01; g.comp.release.value = 0.2; g.comp.knee.value = 8;
  g.makeup = ctx.createGain();
  g.master = ctx.createGain();
  g.limiter = ctx.createDynamicsCompressor(); g.limiter.threshold.value = -2; g.limiter.ratio.value = 20; g.limiter.attack.value = 0.002; g.limiter.release.value = 0.1;
  g.input.connect(g.hp).connect(g.low).connect(g.mid).connect(g.high).connect(g.lp).connect(g.shaper).connect(g.wow).connect(g.comp).connect(g.makeup).connect(g.master).connect(g.limiter).connect(ctx.destination);

  // Effects returns feed the production input so they get the same EQ and squash.
  g.reverb = ctx.createConvolver();
  g.reverbReturn = ctx.createGain();
  g.reverb.connect(g.reverbReturn).connect(g.input);
  g.delay = ctx.createDelay(1.5);
  g.delayFb = ctx.createGain();
  g.delayTone = ctx.createBiquadFilter(); g.delayTone.type = 'lowpass'; g.delayTone.frequency.value = 3500;
  g.delayReturn = ctx.createGain(); g.delayReturn.gain.value = 0;
  g.delay.connect(g.delayTone).connect(g.delayFb).connect(g.delay);
  g.delayTone.connect(g.delayReturn).connect(g.input);

  // Vinyl/tape noise bed.
  g.noise = ctx.createBufferSource(); g.noise.buffer = crackleBuffer(); g.noise.loop = true;
  g.noiseGain = ctx.createGain(); g.noiseGain.gain.value = 0;
  g.noise.connect(g.noiseGain).connect(g.master); g.noise.start();

  // Buses: volume → mute → (chorus for chords) → pan → dry + sends.
  g.bus = {};
  for (const part of ['chords', 'bass', 'drums', 'fx']) {
    const b = {};
    b.vol = ctx.createGain();
    b.mute = ctx.createGain();
    b.pan = ctx.createStereoPanner();
    b.vol.connect(b.mute);
    if (part === 'chords') {
      b.chorusDry = ctx.createGain();
      b.chorusWet = ctx.createGain(); b.chorusWet.gain.value = 0;
      b.chorusDelay = ctx.createDelay(0.05); b.chorusDelay.delayTime.value = 0.018;
      b.chorusLfo = ctx.createOscillator(); b.chorusLfo.frequency.value = 0.8;
      b.chorusDepth = ctx.createGain(); b.chorusDepth.gain.value = 0.003;
      b.chorusLfo.connect(b.chorusDepth).connect(b.chorusDelay.delayTime); b.chorusLfo.start();
      b.mute.connect(b.chorusDry).connect(b.pan);
      b.mute.connect(b.chorusDelay).connect(b.chorusWet).connect(b.pan);
    } else {
      b.mute.connect(b.pan);
    }
    b.revSend = ctx.createGain();
    b.delSend = ctx.createGain(); b.delSend.gain.value = 0;
    b.pan.connect(g.input);
    b.pan.connect(b.revSend).connect(g.reverb);
    b.pan.connect(b.delSend).connect(g.delay);
    g.bus[part] = b;
  }
  g.bus.fx.vol.gain.value = 0.8;
  G = g;
  setMix(mixState);
}

// ---------------------------------------------------------------------------
// Production presets

const irCache = new Map();
function impulse({ decay, pre, tone, gated }) {
  const key = `${decay}|${pre}|${tone}|${!!gated}`;
  if (irCache.has(key)) return irCache.get(key);
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * (decay + pre + 0.05));
  const buf = ctx.createBuffer(2, len, rate);
  const preN = Math.floor(pre * rate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    const a = 0.05 + tone * 0.9; // one-pole lowpass amount: darker → smoother
    for (let i = preN; i < len; i++) {
      const t = (i - preN) / rate;
      let env = gated ? (t < decay * 0.85 ? 0.7 : Math.max(0, 0.7 * (1 - (t - decay * 0.85) / (decay * 0.15)))) : Math.exp((-6.9 * t) / decay);
      lp += a * ((Math.random() * 2 - 1) - lp);
      d[i] = lp * env;
    }
  }
  irCache.set(key, buf);
  return buf;
}

function satCurve(amount) {
  const n = 2048;
  const curve = new Float32Array(n);
  const k = 1 + amount * 12;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = amount ? Math.tanh(k * x) / Math.tanh(k) : x;
  }
  return curve;
}

function crackleBuffer() {
  const rate = ctx.sampleRate;
  const len = rate * 4;
  const buf = ctx.createBuffer(1, len, rate);
  const d = buf.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    lp += 0.08 * ((Math.random() * 2 - 1) - lp);
    d[i] = lp * 0.25;
    if (Math.random() < 0.00035) {
      const amp = 0.3 + Math.random() * 0.7;
      for (let j = 0; j < 30 && i + j < len; j++) d[i + j] += amp * (Math.random() * 2 - 1) * (1 - j / 30);
    }
  }
  return buf;
}

const BUS_PAN = { chords: -0.22, bass: 0, drums: 0.12, fx: 0.18 };

export function applyProduction(id) {
  state.production = id;
  if (!ctx) return;
  const p = productionById(id);
  const t = ctx.currentTime;
  const set = (param, v) => param.setTargetAtTime(v, t, 0.05);
  set(G.hp.frequency, p.hp);
  set(G.low.gain, p.eq[0]);
  set(G.mid.frequency, p.eq[1]);
  set(G.mid.gain, p.eq[2]);
  set(G.high.gain, p.eq[3]);
  set(G.lp.frequency, p.lp);
  G.shaper.curve = satCurve(p.drive);
  set(G.comp.threshold, p.comp[0]);
  set(G.comp.ratio, p.comp[1]);
  set(G.makeup.gain, 1 + Math.max(0, -p.comp[0] - 16) * 0.025 * (p.comp[1] / 3));
  G.reverb.buffer = impulse(p.rev);
  set(G.reverbReturn.gain, 1);
  const mix = p.rev.mix;
  set(G.bus.chords.revSend.gain, mix[0]);
  set(G.bus.bass.revSend.gain, mix[1]);
  set(G.bus.drums.revSend.gain, mix[2]);
  set(G.bus.fx.revSend.gain, mix[0]);
  const dl = p.delay || { time: 0.25, fb: 0, mix: 0 };
  set(G.delay.delayTime, dl.time);
  set(G.delayFb.gain, dl.fb);
  set(G.delayReturn.gain, dl.mix ? 1 : 0);
  for (const part of ['chords', 'bass', 'drums', 'fx']) set(G.bus[part].delSend.gain, dl.mix * (part === 'bass' ? 0.3 : 1));
  set(G.bus.chords.chorusWet.gain, p.chorus || 0);
  set(G.wowDepth.gain, p.wow || 0);
  set(G.noiseGain.gain, p.noise || 0);
  for (const part of Object.keys(BUS_PAN)) set(G.bus[part].pan.pan, BUS_PAN[part] * p.width);
  G.width = p.width;
}

// ---------------------------------------------------------------------------
// Mixer

const mixState = { vol: { chords: 0.8, bass: 0.8, drums: 0.7, master: 0.9 }, mute: {} };
export function setMix(m) {
  Object.assign(mixState.vol, m.vol || {});
  mixState.mute = { ...(m.mute || mixState.mute) };
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const part of ['chords', 'bass', 'drums']) {
    G.bus[part].vol.gain.setTargetAtTime(mixState.vol[part] ** 1.6, t, 0.03);
    G.bus[part].mute.gain.setTargetAtTime(mixState.mute[part] ? 0 : 1, t, 0.02);
  }
  G.master.gain.setTargetAtTime(mixState.mute.master ? 0 : mixState.vol.master ** 1.6, t, 0.03);
}

// ---------------------------------------------------------------------------
// Samples

const NOTE_FILE = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
const FLAT_FILE = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const fileFor = (midi) => `${NOTE_FILE[midi % 12]}${Math.floor(midi / 12) - 1}`;
const flatFileFor = (midi) => `${FLAT_FILE[midi % 12]}${Math.floor(midi / 12) - 1}`;
const buffers = new Map(); // `${pack}:${midi}` → AudioBuffer | Promise | 'error'
let failures = 0;

function nearestSample(pack, midi) {
  const notes = SAMPLE_PACKS[pack].notes;
  let note = midi;
  // Keep very low/high notes in the recorded range by octaves.
  while (note < notes[0] - 4) note += 12;
  while (note > notes[notes.length - 1] + 4) note -= 12;
  let best = notes[0];
  for (const n of notes) if (Math.abs(n - note) < Math.abs(best - note)) best = n;
  return { sample: best, rate: Math.pow(2, (note - best) / 12) };
}

function loadSample(pack, sample) {
  const key = `${pack}:${sample}`;
  const have = buffers.get(key);
  if (have) return have instanceof Promise ? have : Promise.resolve(have);
  const { v } = SAMPLE_PACKS[pack];
  const url = pack.startsWith('fluid:')
    ? `${SAMPLE_BASE}soundfont-for-samplers@${v}/FluidR3_GM/${pack.slice(6)}-mp3/${flatFileFor(sample)}.mp3`
    : `${SAMPLE_BASE}tonejs-instrument-${pack}-mp3@${v}/${fileFor(sample)}.mp3`;
  const p = fetch(url)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
    .then((buf) => { buffers.set(key, buf); return buf; })
    .catch(() => { failures++; buffers.set(key, 'error'); return 'error'; });
  buffers.set(key, p);
  return p;
}

function layerFor(inst, midi) {
  return inst.layers.find((l) => midi >= l.min && midi <= l.max) || inst.layers[0];
}

/** Load the recordings needed to play `notes` on an instrument. Resolves to {loaded, failed}. */
export async function preload(part, notes, onProgress) {
  if (!ensure()) return { loaded: 0, failed: 0 };
  const inst = part === 'bass' ? bassById(state.bass) : instrumentById(state.chords);
  if (inst.type !== 'sample') return { loaded: 0, failed: 0 };
  const jobs = new Map();
  for (const n of notes) {
    const layer = layerFor(inst, n);
    const { sample } = nearestSample(layer.pack, n);
    jobs.set(`${layer.pack}:${sample}`, [layer.pack, sample]);
  }
  let done = 0;
  let failed = 0;
  await Promise.all([...jobs.values()].map(([pack, s]) => loadSample(pack, s).then((r) => {
    done++;
    if (r === 'error') failed++;
    onProgress?.(done, jobs.size);
  })));
  return { loaded: done - failed, failed };
}

export function setInstrument(part, id) { state[part] = id; }
export const currentInstrument = (part) => state[part];
export const sampleFailures = () => failures;

// ---------------------------------------------------------------------------
// Voices

const live = new Set(); // { stop(t), end } for stopAll()
export const stats = { notes: 0, drums: 0, samples: 0, synth: 0 };
if (typeof window !== 'undefined') window.__yuleStats = stats;

function track(v) {
  live.add(v);
  setTimeout(() => live.delete(v), Math.max(0, (v.end - ctx.currentTime) * 1000) + 600);
  return v;
}

/** Stop everything scheduled or sounding (quick fade). */
export function stopAll() {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const v of live) v.stop(t);
  live.clear();
}

function envGain(dest, t, peak, attack) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.connect(dest);
  return g;
}

function playSample(inst, midi, t, dur, vel, dest) {
  const layer = layerFor(inst, midi);
  const { sample, rate } = nearestSample(layer.pack, midi);
  const buf = buffers.get(`${layer.pack}:${sample}`);
  if (!(buf instanceof AudioBuffer)) {
    if (!buf) loadSample(layer.pack, sample);
    // Not loaded yet (or offline): fall back to the synth piano so nothing is silent.
    return synthVoice(inst.sustain ? 'pad' : 'epiano', midi, t, dur, vel * 0.8, dest);
  }
  stats.samples++;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const peak = vel * inst.trim;
  const g = envGain(dest, t, peak, inst.sustain ? 0.03 : 0.004);
  if (inst.lp) {
    // Tone control: a lowpass that closes slightly after the attack (muted, felt-y pluck).
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(inst.lp * 2.2, t);
    f.frequency.setTargetAtTime(inst.lp, t + 0.01, 0.06);
    src.connect(f).connect(g);
  } else {
    src.connect(g);
  }
  if (inst.decay) g.gain.setTargetAtTime(peak * 0.05, t + 0.03, inst.decay);
  const rel = inst.decay ? 0.12 : inst.sustain ? 0.25 : 0.35;
  const end = t + dur + rel;
  if (inst.decay) {
    // Already decaying: just damp the string at the end of the note.
    g.gain.setTargetAtTime(0.0001, t + dur, rel / 3);
  } else {
    g.gain.setValueAtTime(peak, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  src.start(t);
  src.stop(end + 0.05);
  return { end, stop: (now) => { try { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0.0001, now, 0.03); src.stop(now + 0.15); } catch { /* already stopped */ } } };
}

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function osc(type, f, t, end, dest, detune = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  o.detune.value = detune;
  o.connect(dest);
  o.start(t);
  o.stop(end + 0.05);
  return o;
}

/** Synthesized voices for instruments without samples. */
function synthVoice(kind, midi, t, dur, vel, dest) {
  const f = freq(midi);
  const out = ctx.createGain();
  out.connect(dest);
  const nodes = [];
  let end;
  const amp = (peak, attack, decayTo, decayT, release) => {
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(peak, t + attack);
    out.gain.setTargetAtTime(Math.max(0.0001, peak * decayTo), t + attack, decayT);
    end = t + dur + release;
    out.gain.setTargetAtTime(0.0001, t + dur, release / 4);
  };
  const fm = (ratio, index, idxDecay, carrierType = 'sine') => {
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    mod.frequency.value = f * ratio;
    modGain.gain.setValueAtTime(f * index, t);
    modGain.gain.setTargetAtTime(f * index * 0.15, t, idxDecay);
    mod.connect(modGain);
    const car = ctx.createOscillator();
    car.type = carrierType;
    car.frequency.value = f;
    modGain.connect(car.frequency);
    car.connect(out);
    nodes.push(mod, car);
  };
  switch (kind) {
    case 'epiano':
      fm(1, 1.6, 0.35); fm(14, 0.25, 0.04);
      amp(vel * 0.5, 0.004, 0.25, 0.9, 0.5);
      break;
    case 'celesta':
      fm(4, 0.9, 0.08);
      amp(vel * 0.45, 0.002, 0.05, 0.5, 0.4);
      break;
    case 'musicbox':
      fm(3, 1.2, 0.05); fm(5.01, 0.4, 0.03);
      amp(vel * 0.4, 0.001, 0.02, 0.45, 0.3);
      break;
    case 'glock':
      fm(3.5, 1.4, 0.06);
      amp(vel * 0.38, 0.001, 0.08, 0.7, 0.5);
      break;
    case 'bells':
      fm(1.41, 3, 0.6); fm(2.76, 1, 0.3);
      amp(vel * 0.35, 0.002, 0.2, 1.6, 1.4);
      break;
    case 'vibes': {
      fm(4, 0.5, 0.1);
      amp(vel * 0.45, 0.003, 0.3, 1.2, 0.8);
      const trem = ctx.createOscillator(); trem.frequency.value = 5.2;
      const tg = ctx.createGain(); tg.gain.value = 0.18;
      trem.connect(tg).connect(out.gain); nodes.push(trem);
      break;
    }
    case 'pad':
    case 'choir':
    case 'synth80s': {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = kind === 'pad' ? 1400 : kind === 'choir' ? 2600 : 900;
      lp.Q.value = kind === 'synth80s' ? 6 : 0.7;
      if (kind === 'synth80s') {
        lp.frequency.setValueAtTime(600, t);
        lp.frequency.exponentialRampToValueAtTime(4200, t + 0.03);
        lp.frequency.setTargetAtTime(1300, t + 0.03, 0.25);
      }
      let chain = lp;
      if (kind === 'choir') {
        // Two vowel formants ("ah") in parallel.
        const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 800; f1.Q.value = 5;
        const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 6;
        const sum = ctx.createGain(); sum.gain.value = 2.2;
        lp.connect(f1).connect(sum); lp.connect(f2).connect(sum);
        chain = sum;
        const vib = ctx.createOscillator(); vib.frequency.value = 5;
        const vg = ctx.createGain(); vg.gain.value = 6;
        vib.connect(vg); nodes.push(vib);
        nodes.vib = vg;
      }
      chain.connect(out);
      const wave = kind === 'synth80s' ? 'sawtooth' : 'sawtooth';
      for (const d of kind === 'synth80s' ? [-9, 9] : [-7, 0, 7]) {
        const o = ctx.createOscillator(); o.type = wave; o.frequency.value = f; o.detune.value = d;
        if (nodes.vib) nodes.vib.connect(o.detune);
        o.connect(lp); nodes.push(o);
      }
      const attack = kind === 'synth80s' ? 0.01 : kind === 'choir' ? 0.25 : 0.35;
      amp(vel * (kind === 'synth80s' ? 0.22 : 0.18), attack, kind === 'synth80s' ? 0.6 : 0.9, 0.8, kind === 'synth80s' ? 0.3 : 0.7);
      break;
    }
    case 'synthbass': {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
      lp.frequency.setValueAtTime(1600, t); lp.frequency.setTargetAtTime(300, t, 0.08);
      lp.connect(out);
      for (const [type, mult] of [['sawtooth', 1], ['sine', 0.5]]) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mult; o.connect(lp); nodes.push(o);
      }
      amp(vel * 0.5, 0.005, 0.6, 0.3, 0.12);
      break;
    }
    default: // simple piano-ish fallback
      fm(1, 0.8, 0.2); fm(2, 0.3, 0.1);
      amp(vel * 0.45, 0.004, 0.3, 0.6, 0.4);
  }
  for (const n of nodes) if (n.start) { n.start(t); n.stop(end + 0.1); }
  return { end, stop: (now) => { out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(0.0001, now, 0.03); for (const n of nodes) if (n.stop) try { n.stop(now + 0.15); } catch { /* */ } } };
}

/** Play one note on a part ('chords' | 'bass' | 'fx' for tap-to-hear). */
export function note(part, midi, t, dur, vel = 0.7) {
  if (!ensure()) return;
  const inst = part === 'bass' ? bassById(state.bass) : instrumentById(state.chords);
  const dest = G.bus[part].vol;
  stats.notes++;
  const v = inst.type === 'sample' ? playSample(inst, midi, t, dur, vel, dest) : synthVoice(inst.voice, midi, t, dur, vel * inst.trim, dest);
  if (v) track(v);
}

// ---------------------------------------------------------------------------
// Drum kit (synthesized)

let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

const DRUM_PAN = { kick: 0, snare: 0.05, rim: 0.05, brush: 0.05, clap: 0, hat: 0.35, openhat: 0.35, ride: -0.35, shaker: 0.5, sleigh: -0.5, tamb: 0.55, clave: -0.25, block: -0.3, crash: -0.4 };

export function drum(type, t, vel = 0.8) {
  if (!ensure()) return;
  stats.drums++;
  const pan = ctx.createStereoPanner();
  pan.pan.value = (DRUM_PAN[type] || 0) * (G.width ?? 1);
  pan.connect(G.bus.drums.vol);
  const g = ctx.createGain();
  g.connect(pan);
  const nz = (filterType, f, q, attack, decay, peak, start = t) => {
    const s = ctx.createBufferSource(); s.buffer = noise();
    const bf = ctx.createBiquadFilter(); bf.type = filterType; bf.frequency.value = f; bf.Q.value = q;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, start);
    e.gain.exponentialRampToValueAtTime(peak, start + attack);
    e.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
    s.connect(bf).connect(e).connect(g);
    s.start(start, Math.random() * 0.5); s.stop(start + attack + decay + 0.05);
  };
  const tone = (type2, f1, f2, decay, peak, start = t) => {
    const o = ctx.createOscillator(); o.type = type2;
    o.frequency.setValueAtTime(f1, start);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, start + decay * 0.6);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, start);
    e.gain.exponentialRampToValueAtTime(peak, start + 0.002);
    e.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    o.connect(e).connect(g);
    o.start(start); o.stop(start + decay + 0.05);
  };
  const v = vel;
  switch (type) {
    case 'kick': tone('sine', 140, 45, 0.45, v * 1.1); tone('triangle', 900, 200, 0.02, v * 0.25); break;
    case 'snare': nz('bandpass', 1900, 0.8, 0.001, 0.17, v * 0.7); tone('triangle', 200, 170, 0.09, v * 0.35); break;
    case 'rim': tone('square', 1700, 1700, 0.025, v * 0.18); nz('bandpass', 3200, 4, 0.001, 0.03, v * 0.25); break;
    case 'brush': nz('lowpass', 4500, 0.5, 0.025, 0.22, v * 0.28); break;
    case 'clap': for (let i = 0; i < 3; i++) nz('bandpass', 1200, 1.2, 0.001, i === 2 ? 0.16 : 0.012, v * 0.55, t + i * 0.011); break;
    case 'hat': nz('highpass', 7500, 1, 0.001, 0.045, v * 0.32); break;
    case 'openhat': nz('highpass', 7000, 1, 0.001, 0.32, v * 0.28); break;
    case 'ride':
      nz('highpass', 6000, 0.8, 0.001, 0.55, v * 0.16);
      for (const fr of [3150, 4570, 5930]) tone('square', fr, fr, 0.5, v * 0.025);
      break;
    case 'crash': nz('highpass', 4500, 0.7, 0.002, 1.4, v * 0.35); break;
    case 'shaker': nz('bandpass', 6500, 1.5, 0.012, 0.06, v * 0.3); break;
    case 'tamb':
      nz('highpass', 8500, 1, 0.001, 0.12, v * 0.3);
      for (const fr of [6200, 7900]) tone('sine', fr, fr, 0.1, v * 0.05);
      break;
    case 'sleigh':
      for (let i = 0; i < 3; i++) {
        const s = t + i * 0.012 + Math.random() * 0.004;
        nz('bandpass', 8000 + Math.random() * 1500, 3, 0.001, 0.09, v * 0.18, s);
        tone('sine', 5200 + Math.random() * 2600, 5200, 0.12, v * 0.035, s);
      }
      break;
    case 'clave': tone('sine', 2500, 2500, 0.06, v * 0.4); break;
    case 'block': tone('sine', 1100 + Math.random() * 40, 1000, 0.05, v * 0.45); nz('bandpass', 1500, 6, 0.001, 0.02, v * 0.2); break;
    default: break;
  }
  track({ end: t + 1.5, stop: (now) => { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.02); } });
}

// ---------------------------------------------------------------------------
// Convenience for the UI

/** Play a chord on the chords instrument: left hand, then a quick roll up the right hand. */
export function playChord(rh, lh = [], dur = 1.6) {
  if (!unlockAudio()) return;
  const t = ctx.currentTime + 0.04;
  lh.forEach((n, i) => note('fx', n, t + 0.02 * i, dur, 0.6));
  rh.forEach((n, i) => note('fx', n, t + 0.05 + 0.03 * i, dur, 0.55));
}

export function click(accent = false) {
  if (!ensure()) return;
  drum(accent ? 'clave' : 'rim', ctx.currentTime + 0.01, accent ? 0.9 : 0.8);
}
