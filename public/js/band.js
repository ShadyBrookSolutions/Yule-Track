// Backing band: beat patterns (drums, bass line, chord comping) and a lookahead
// scheduler that follows the player's transport.
import { parseChord, isNoChord } from './theory.js';
import * as engine from './engine.js';

export const BEATS = [
  { id: 'ballad', name: 'Ballad', group: 'Straight' },
  { id: 'pop', name: 'Pop', group: 'Straight' },
  { id: 'sleigh', name: 'Sleigh ride', group: 'Straight' },
  { id: 'march', name: 'March / polka', group: 'Straight' },
  { id: 'wallofsound', name: 'Wall of Sound', group: 'Straight' },
  { id: 'swing', name: 'Jazz swing', group: 'Swing' },
  { id: 'shuffle', name: 'Boogie shuffle', group: 'Swing' },
  { id: 'gospel', name: 'Gospel', group: 'Swing' },
  { id: 'lofi', name: 'Lo-fi hip-hop', group: 'Swing' },
  { id: 'bossa', name: 'Bossa nova', group: 'Latin' },
  { id: 'waltz', name: 'Waltz', group: 'Triple' },
  { id: 'sixeight', name: '6/8 lilt', group: 'Triple' },
  { id: 'stride', name: 'Stride (no drums)', group: 'Piano feels' },
  { id: 'classical', name: 'Classical arpeggios', group: 'Piano feels' },
  { id: 'musicbox', name: 'Music box', group: 'Piano feels' },
];
export const beatById = (id) => BEATS.find((b) => b.id === id) || BEATS[0];

/** Default beat for a chord style and song. */
export function autoBeat(style, meta) {
  const [num, den] = (meta.time || '4/4').split('/').map(Number);
  const compound = den === 8 && num % 3 === 0;
  if (style === 'classical' || style === 'musicbox' || style === 'stride') return style;
  if (compound) return 'sixeight';
  if (num === 3) return style === 'jazz' ? 'swing' : 'waltz';
  switch (style) {
    case 'jazz': return 'swing';
    case 'boogie': return 'shuffle';
    case 'gospel': return 'gospel';
    case 'pop': return 'pop';
    case 'lofi': return 'lofi';
    case 'bossa': return 'bossa';
    default: return meta.category === 'secular' && meta.bpm >= 116 ? 'sleigh' : 'ballad';
  }
}

/** Default production preset for a chord style and song. */
export function autoProduction(style, meta, beat) {
  if (beat === 'wallofsound') return 'wallofsound';
  switch (style) {
    case 'jazz': return 'bluenote';
    case 'gospel': return 'church';
    case 'pop': return 'modernpop';
    case 'classical': return 'concert';
    case 'boogie': return 'slapback';
    case 'lofi': return 'lofitape';
    case 'bossa': return 'cafe';
    case 'stride': return 'gramophone';
    case 'musicbox': return 'attic';
    default: return meta.category === 'sacred' ? 'cathedral' : 'livingroom';
  }
}

const SWING = { swing: 2 / 3, shuffle: 2 / 3, gospel: 2 / 3, lofi: 0.6 };

// ---------------------------------------------------------------------------
// Musical helpers

function chordInfo(name) {
  if (isNoChord(name)) return null;
  const c = parseChord(name);
  if (!c) return null;
  const minor = /^m(?!aj)/.test(c.quality) || c.quality === 'dim' || c.quality === 'dim7' || c.quality === 'm7b5';
  const fifth = c.quality.includes('b5') || c.quality.startsWith('dim') ? 6 : c.quality === 'aug' ? 8 : 7;
  return { root: c.root, bass: c.bass ?? c.root, third: minor ? 3 : 4, fifth, seventh: /maj/.test(c.quality) ? 11 : 10 };
}

/** Bass MIDI note for a pitch class, near the previous bass note, in E1–G2/A2. */
function bassNote(pc, prev) {
  let n = 28 + ((pc - 28) % 12 + 12) % 12; // 28 = E1
  if (prev !== null && Math.abs(n + 12 - prev) < Math.abs(n - prev) && n + 12 <= 45) n += 12;
  return n;
}

// ---------------------------------------------------------------------------
// Patterns. Each returns events for one beat:
//   { drum, at, vel } | { bass: semitoneOffsetOrAbs, at, dur, vel } | { chord: true, at, dur, vel, arp?: index }
// `at` and `dur` are in beats; `at` is relative to the start of the beat.

function pattern(beatId, k, bpb, s) {
  const ev = [];
  const D = (drum, at, vel) => ev.push({ drum, at, vel });
  const B = (bass, at, dur, vel = 0.8) => ev.push({ bass, at, dur, vel });
  const C = (at, dur, vel = 0.6, extra = {}) => ev.push({ chord: true, at, dur, vel, ...extra });
  const sw = SWING[beatId] || 0.5;
  const back = bpb === 3 ? k > 0 : k % 2 === 1;
  const downbeat = k === 0;
  const half = bpb === 3 ? 3 : 2;
  const strong = bpb === 3 ? k === 0 : k % 2 === 0;
  const { change, chordLeft } = s;

  switch (beatId) {
    case 'ballad':
      if (downbeat) D('kick', 0, 0.7);
      if (k === 2 && bpb === 4) D('kick', 0, 0.45);
      if (back) D('rim', 0, 0.55);
      D('hat', 0, 0.28); D('hat', 0.5, 0.18);
      if (strong || change) B(k === 2 && !change ? 'fifth' : 'root', 0, Math.min(chordLeft, half), 0.75);
      if (downbeat || change) C(0, Math.min(chordLeft, bpb), 0.5);
      break;
    case 'pop':
      if (downbeat) D('kick', 0, 0.9);
      if (k === 1) D('kick', 0.5, 0.6);
      if (k === 2) D('kick', 0, 0.8);
      if (back) D('snare', 0, 0.8);
      D('hat', 0, 0.35); D('hat', 0.5, 0.22);
      B('root', 0, 0.45, 0.8); B('root', 0.5, 0.45, 0.55);
      if (strong || change) C(0, Math.min(chordLeft, 2), 0.55);
      break;
    case 'sleigh':
      if (strong) D('kick', 0, 0.75);
      if (back) D('snare', 0, 0.45);
      D('sleigh', 0, 0.75); D('sleigh', 0.5, 0.45);
      D('block', 0, back ? 0.35 : 0.5); D('block', 0.5, 0.3);
      if (strong || change) B(k === 2 && !change ? 'fifth' : 'root', 0, 0.9, 0.8);
      if (back) C(0, 0.5, 0.55);
      break;
    case 'march':
      if (strong) D('kick', 0, 0.8);
      D('snare', 0, back ? 0.55 : 0.35);
      D('snare', 0.5, 0.25);
      if (downbeat) D('crash', 0, 0.35);
      B(strong ? 'root' : 'fifth', 0, 0.5, 0.85);
      C(0.5, 0.4, 0.5);
      break;
    case 'wallofsound':
      D('kick', 0, 0.85);
      if (back) { D('snare', 0, 0.85); D('clap', 0, 0.5); }
      D('tamb', 0, 0.5); D('tamb', 0.5, back ? 0.6 : 0.35);
      D('sleigh', 0, 0.5); D('sleigh', 0.5, 0.35);
      if (downbeat) D('crash', 0, 0.25);
      B('root', 0, 0.45, 0.85); B('octave', 0.5, 0.4, 0.6);
      C(0, 0.9, 0.55);
      break;
    case 'swing':
      D('ride', 0, 0.55);
      if (back && bpb !== 3) D('ride', sw, 0.35);
      if (back) D('hat', 0, 0.3);
      D('kick', 0, 0.12);
      B(s.walk, 0, 0.92, 0.8);
      if (back) C(0, 0.4, 0.5);
      else if (change && !downbeat) C(0, 0.4, 0.5);
      if (k === bpb - 1 && Math.random() < 0.3) C(sw, 0.3, 0.4);
      break;
    case 'shuffle': {
      if (strong) D('kick', 0, 0.8);
      if (back) D('snare', 0, 0.75);
      D('hat', 0, 0.35); D('hat', sw, 0.25);
      const boogie = [0, 'third', 'fifth', 9, 10, 9, 'fifth', 'third'];
      const i = (k * 2) % 8;
      B(boogie[i], 0, sw * 0.9, 0.8); B(boogie[i + 1], sw, (1 - sw) * 0.95, 0.65);
      if (back) C(sw, 0.25, 0.55);
      break;
    }
    case 'gospel':
      if (strong) D('kick', 0, 0.8);
      if (back) D('snare', 0, 0.75);
      if (k === bpb - 1) D('snare', sw, 0.15);
      D('hat', 0, 0.3); D('hat', sw, 0.2);
      if (chordLeft <= 1 && s.next) {
        // Walk up into the next chord in triplets.
        B('next-3', 0, 0.3, 0.7); B('next-2', 1 / 3, 0.3, 0.7); B('next-1', 2 / 3, 0.3, 0.75);
      } else if (strong || change) {
        B('root', 0, 0.6, 0.85); B('octave', sw, 0.3, 0.5);
      }
      if (strong || change) C(0, 0.9, 0.55);
      if (back) C(sw, 0.3, 0.4);
      break;
    case 'lofi':
      if (downbeat) D('kick', 0, 0.85);
      if (k === 2) D('kick', 0.5, 0.7);
      if (back) D('snare', 0.03, 0.6);
      D('hat', 0, 0.28); D('hat', sw, 0.18);
      if (k === 3) D('hat', 0.85, 0.12);
      if (downbeat || change) B('root', 0, Math.min(1.5, chordLeft), 0.8);
      if (k === 2 && !change) B('root', 0.5, 1, 0.65);
      if (downbeat || change) C(0.04, Math.min(chordLeft, bpb), 0.45);
      break;
    case 'bossa': {
      const step8 = ((s.bar % 2) * bpb + k) * 2; // eighth-note index in a 2-bar clave
      const clave = [0, 3, 6, 10, 13];
      if (clave.includes(step8)) D('rim', 0, 0.55);
      if (clave.includes(step8 + 1)) D('rim', 0.5, 0.55);
      D('shaker', 0, 0.3); D('shaker', 0.5, 0.22);
      if (k % 2 === 0) D('kick', 0, 0.6);
      if (k % 2 === 1) D('kick', 0.5, 0.45);
      if (k % 2 === 0) B('root', 0, 1.4, 0.8); else B('fifth', 0.5, 0.45, 0.7);
      if (k === 0 || k === 2) C(0, 0.6, 0.45);
      if (k === 1 || k === 3) C(0.5, 0.5, 0.45);
      break;
    }
    case 'waltz':
      if (downbeat) D('kick', 0, 0.6);
      if (!downbeat) D('rim', 0, 0.35);
      D('hat', 0, 0.2);
      if (downbeat || change) B(s.bar % 2 && !change ? 'fifth' : 'root', 0, 0.95, 0.8);
      if (!downbeat) C(0, 0.75, 0.5);
      else if (change) C(0, 0.75, 0.35);
      break;
    case 'sixeight': {
      const pulse = k % 3 === 0;
      if (k === 0) D('kick', 0, 0.7);
      if (k === 3) D('rim', 0, 0.5);
      D('shaker', 0, pulse ? 0.35 : 0.2);
      if (pulse || change) B(k === 3 && !change ? 'fifth' : 'root', 0, Math.min(chordLeft, 3) * 0.95, 0.8);
      C(0, 1, pulse ? 0.5 : 0.35, { arp: k % 3 === 0 ? 0 : k % 3 === 1 ? 1 : 2 });
      break;
    }
    case 'stride':
      if (strong) B(k === 2 && !change ? 'fifth' : 'root', 0, 0.5, 0.85);
      if (back) C(0, 0.45, 0.55);
      if (back) D('brush', 0, 0.25);
      break;
    case 'classical': {
      if (downbeat || change) B('root', 0, Math.min(chordLeft, bpb === 3 ? 3 : 2), 0.65);
      if (k === 2 && bpb === 4 && !change) B('root', 0, 2, 0.5);
      const alberti = [0, 2, 1, 2];
      C(0, 0.5, 0.45, { arp: alberti[(k * 2) % 4] });
      C(0.5, 0.5, 0.38, { arp: alberti[(k * 2 + 1) % 4] });
      break;
    }
    case 'musicbox':
      C(0, 1.6, 0.5, { arp: k % 4 === 3 ? 1 : k % 3, octave: 12 });
      if (k === 0 && s.bassOn) B('root', 0, bpb, 0.35, { octave: 24 });
      break;
    default:
      if (downbeat) B('root', 0, bpb, 0.7);
      if (downbeat || change) C(0, Math.min(chordLeft, bpb), 0.5);
  }
  return ev;
}

// ---------------------------------------------------------------------------
// Scheduler

export class Band {
  constructor() {
    this.enabled = false;
    this.beat = 'ballad';
    this.timer = null;
    this.nextBeat = 0; // next integer beat index to schedule
    this.prevBass = null;
  }

  /**
   * Start following a transport.
   * song: { rows, chordNotes(i) → midi[], bpb, barOffset, totalBeats, loop() → {start,end}|null }
   * clock: { beatToTime(beat), timeToBeat(t) }
   */
  start(song, clock) {
    this.song = song;
    this.clock = clock;
    this.nextBeat = Math.ceil(clock.timeToBeat(engine.audioTime()) - 1e-6);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    engine.stopAll();
  }

  /** Call after a seek / loop wrap / tempo change so scheduling restarts cleanly. */
  resync() {
    if (!this.timer) return;
    engine.stopAll();
    this.nextBeat = Math.ceil(this.clock.timeToBeat(engine.audioTime()) - 1e-6);
    this.prevBass = null;
    this.tick();
  }

  rowAt(beat) {
    const rows = this.song.rows;
    let lo = 0;
    let hi = rows.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (rows[mid].start <= beat + 1e-6) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  tick() {
    const now = engine.audioTime();
    const horizon = now + 0.15;
    const s = this.song;
    const loop = s.loop();
    const limit = loop ? loop.end : s.totalBeats;
    while (this.nextBeat < limit && this.clock.beatToTime(this.nextBeat) < horizon) {
      this.scheduleBeat(this.nextBeat, limit);
      this.nextBeat++;
    }
  }

  scheduleBeat(b, limit) {
    const s = this.song;
    const rel = b - s.barOffset;
    if (rel < 0) return; // pickup before the first downbeat: let the count-in breathe
    const bpb = s.bpb;
    const k = ((Math.round(rel) % bpb) + bpb) % bpb;
    const bar = Math.floor(rel / bpb);
    const i = this.rowAt(b);
    const row = s.rows[i];
    const info = chordInfo(row.chord);
    const nextRow = s.rows.slice(i + 1).find((r) => !isNoChord(r.chord));
    const next = nextRow ? chordInfo(nextRow.chord) : null;
    const change = Math.abs(row.start - b) < 1e-6 || (i > 0 && row.start > b - 1 && row.start <= b);
    const chordLeft = Math.max(0.5, row.start + row.beats - b);
    const beatInChord = Math.round(b - row.start);

    // Walking bass for swing: root, chord tones, chromatic approach into the next chord.
    let walk = 'root';
    if (info) {
      if (beatInChord === 0) walk = 'root';
      else if (chordLeft <= 1 && next) walk = Math.random() < 0.5 ? 'next+1' : 'next-1';
      else walk = ['root', 'third', 'fifth', 'sixth'][beatInChord % 4];
    }
    const events = pattern(this.beat, k, bpb, { change, chordLeft, next, bar, walk, bassOn: true });
    const bpm = this.clock.bpm();
    const swingHuman = this.beat === 'lofi' ? 0.018 : 0.006;

    for (const e of events) {
      const at = b + e.at;
      if (at >= limit - 1e-6) continue;
      const t = this.clock.beatToTime(at) + (Math.random() - 0.5) * swingHuman;
      if (t < engine.audioTime() - 0.01) continue;
      const vel = Math.max(0.05, e.vel * (0.92 + Math.random() * 0.16));
      if (e.drum) { engine.drum(e.drum, t, vel); continue; }
      // Pitched parts follow the chord sounding at the event's own time.
      const ri = this.rowAt(at);
      const r = s.rows[ri];
      const ci = chordInfo(r.chord);
      if (!ci) continue;
      const durSec = Math.max(0.08, (Math.min(e.dur, r.start + r.beats - at + (e.bass !== undefined ? 0.05 : 0.02)) * 60) / bpm);
      if (e.bass !== undefined) {
        const nx = next ? next.root : ci.root;
        const pcMap = {
          root: ci.bass, fifth: ci.root + ci.fifth, third: ci.root + ci.third, sixth: ci.root + 9, octave: ci.bass,
          'next+1': nx + 1, 'next-1': nx - 1, 'next-2': nx - 2, 'next-3': nx - 3,
        };
        const pc = typeof e.bass === 'number' ? ci.root + e.bass : pcMap[e.bass];
        let n = bassNote(((pc % 12) + 12) % 12, this.prevBass);
        if (e.bass === 'octave') n += 12;
        if (e.bass !== 'octave') this.prevBass = n;
        engine.note('bass', n, t, durSec, vel);
      } else if (e.chord) {
        const notes = s.chordNotes(ri);
        if (!notes || !notes.length) continue;
        const off = e.octave || 0;
        if (e.arp !== undefined) engine.note('chords', notes[Math.min(e.arp, notes.length - 1)] + off, t, durSec, vel);
        else notes.forEach((n, j) => engine.note('chords', n + off, t + j * 0.006, durSec, vel * 0.85));
      }
    }
  }
}
