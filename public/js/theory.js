// Music theory helpers: chord parsing, transposition, smooth right-hand voicings
// and fingering. Shared by the browser app and the Node build/validate scripts.

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Key names used when transposing (one spelling per pitch class).
const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_KEYS = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

// Chord qualities: intervals in semitones above the root (right hand plays these).
// Seventh chords drop the 5th so every common chord fits three fingers.
export const QUALITIES = {
  '': [0, 4, 7],
  'm': [0, 3, 7],
  '7': [0, 4, 10],
  'maj7': [0, 4, 11],
  'm7': [0, 3, 10],
  'mmaj7': [0, 3, 11],
  '6': [0, 4, 9],
  'm6': [0, 3, 9],
  'dim': [0, 3, 6],
  'dim7': [0, 3, 6, 9],
  'm7b5': [0, 3, 6, 10],
  'aug': [0, 4, 8],
  'sus4': [0, 5, 7],
  'sus2': [0, 2, 7],
  '7sus4': [0, 5, 10],
  'add9': [0, 2, 4, 7],
  'madd9': [0, 2, 3, 7],
  '9': [0, 2, 4, 10],
  'm9': [0, 2, 3, 10],
  'maj9': [0, 2, 4, 11],
  '7b9': [0, 1, 4, 10],
  '13': [0, 4, 9, 10],
};

const QUALITY_ALIASES = {
  'M': '', 'maj': '', 'min': 'm', '-': 'm', 'mi': 'm',
  'M7': 'maj7', 'Maj7': 'maj7', 'ma7': 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7',
  'min7': 'm7', '-7': 'm7', 'mi7': 'm7',
  '°': 'dim', 'o': 'dim', '°7': 'dim7', 'o7': 'dim7',
  'ø': 'm7b5', 'ø7': 'm7b5', 'm7-5': 'm7b5',
  '+': 'aug', '+5': 'aug', '#5': 'aug',
  'sus': 'sus4', '2': 'sus2', '7sus': '7sus4',
  'add2': 'add9', 'madd2': 'madd9', 'mM7': 'mmaj7', 'm(maj7)': 'mmaj7',
};

export function isNoChord(name) {
  return !name || /^(N\.?C\.?|N|-)$/i.test(name.trim());
}

function parseNote(str) {
  const m = /^([A-G])([#b]?)/.exec(str);
  if (!m) return null;
  let pc = LETTER_PC[m[1]];
  if (m[2] === '#') pc += 1;
  if (m[2] === 'b') pc -= 1;
  return { pc: (pc + 12) % 12, name: m[1] + m[2], len: m[0].length, flat: m[2] === 'b' };
}

/** Parse "F#m7/C#" → { root, rootName, quality, bass, bassName } or null. */
export function parseChord(name) {
  if (isNoChord(name)) return null;
  const [main, bassStr] = name.trim().split('/');
  const root = parseNote(main);
  if (!root) return null;
  let q = main.slice(root.len);
  if (q in QUALITY_ALIASES) q = QUALITY_ALIASES[q];
  if (!(q in QUALITIES)) return null;
  let bass = null;
  if (bassStr !== undefined) {
    bass = parseNote(bassStr);
    if (!bass || bass.len !== bassStr.length) return null;
  }
  return {
    root: root.pc, rootName: root.name, quality: q, flat: root.flat,
    bass: bass ? bass.pc : null, bassName: bass ? bass.name : null,
  };
}

export function isValidChord(name) {
  return isNoChord(name) || parseChord(name) !== null;
}

/** Parse a key like "G", "Bb", "Em" → { pc, minor }. */
export function parseKey(key) {
  const n = parseNote(key);
  if (!n) return null;
  const rest = key.slice(n.len);
  if (rest !== '' && rest !== 'm') return null;
  return { pc: n.pc, minor: rest === 'm' };
}

export function transposeKey(key, semis) {
  const k = parseKey(key);
  if (!k) return key;
  const pc = (k.pc + semis + 120) % 12;
  return k.minor ? MINOR_KEYS[pc] : MAJOR_KEYS[pc];
}

export function keyPrefersFlats(key) {
  return FLAT_KEYS.has(key);
}

/** Transpose a chord symbol by `semis`, spelling notes for `targetKey`. */
export function transposeChord(name, semis, targetKey) {
  if (isNoChord(name)) return 'N.C.';
  const c = parseChord(name);
  if (!c) return name;
  if (semis % 12 === 0) return name;
  const names = keyPrefersFlats(targetKey) ? FLAT_NAMES : SHARP_NAMES;
  const quality = name.trim().split('/')[0].slice(c.rootName.length);
  let out = names[(c.root + semis + 120) % 12] + quality;
  if (c.bass !== null) out += '/' + names[(c.bass + semis + 120) % 12];
  return out;
}

export function noteName(midi, preferFlats) {
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[midi % 12];
}

// ---------------------------------------------------------------------------
// Voicing: pick a close-position right-hand shape near middle C that moves as
// little as possible from the previous chord ("smooth inversions").

const LOW = 53;   // F3
const HIGH = 79;  // G5
const CENTER = 64; // E4

function chordPcs(c) {
  const seen = new Set();
  const pcs = [];
  for (const iv of QUALITIES[c.quality]) {
    const pc = (c.root + iv) % 12;
    if (!seen.has(pc)) { seen.add(pc); pcs.push(pc); }
  }
  // Order pitch classes upward from the root so rotations are real inversions.
  return pcs.sort((a, b) => ((a - c.root + 12) % 12) - ((b - c.root + 12) % 12));
}

function candidates(c) {
  const pcs = chordPcs(c);
  const out = [];
  for (let r = 0; r < pcs.length; r++) {
    const order = pcs.slice(r).concat(pcs.slice(0, r));
    for (let base = LOW; base <= HIGH; base++) {
      if (base % 12 !== order[0]) continue;
      const notes = [base];
      for (let i = 1; i < order.length; i++) {
        let n = notes[i - 1] + 1;
        while (n % 12 !== order[i]) n++;
        notes.push(n);
      }
      if (notes[notes.length - 1] <= HIGH && notes[notes.length - 1] - notes[0] <= 12) {
        out.push({ notes, inversion: r });
      }
    }
  }
  return out;
}

function movement(a, b) {
  // Symmetric nearest-note distance, so chords of different sizes compare fairly.
  let cost = 0;
  for (const n of a) cost += Math.min(...b.map((m) => Math.abs(m - n)));
  for (const n of b) cost += Math.min(...a.map((m) => Math.abs(m - n)));
  return cost / 2;
}

const mean = (arr) => arr.reduce((s, n) => s + n, 0) / arr.length;

/** Right-hand finger numbers (1 = thumb) for an ascending set of notes. */
export function fingering(notes) {
  if (notes.length === 1) return [1];
  if (notes.length === 2) return notes[1] - notes[0] <= 4 ? [1, 3] : [1, 5];
  if (notes.length === 3) {
    const low = notes[1] - notes[0];
    const high = notes[2] - notes[1];
    if (low <= 2) return [1, 2, high <= 4 ? 4 : 5];           // C-D-F → 1-2-4
    if (high <= 2) return [1, low >= 5 ? 4 : 3, low >= 5 ? 5 : 4]; // B-F-G → 1-4-5
    // Wide gap at the top (e.g. first inversion E-G-C) → 1-2-5, else 1-3-5.
    return high >= 5 && high > low ? [1, 2, 5] : [1, 3, 5];
  }
  return [1, 2, 3, 5];
}

/** Voice one chord given the previous voicing (or null). */
export function voiceChord(name, prev) {
  const c = parseChord(name);
  if (!c) return null;
  let best = null;
  let bestCost = Infinity;
  for (const cand of candidates(c)) {
    const center = Math.abs(mean(cand.notes) - CENTER);
    let cost;
    if (!prev) cost = center + (cand.inversion === 0 ? 0 : 2.5);
    else cost = movement(prev, cand.notes) + 0.3 * center + (cand.inversion === 0 ? 0 : 0.4);
    if (cost < bestCost) { bestCost = cost; best = cand; }
  }
  if (!best) return null;
  let bass = null;
  if (c.bass !== null) {
    bass = 48 + c.bass; // left-hand bass note in the octave below middle C
    if (bass > 52) bass -= 12;
  }
  return { notes: best.notes, fingers: fingering(best.notes), bass, inversion: best.inversion };
}

/** Voice a sequence of chord names smoothly. Returns an array aligned with input. */
export function voiceSequence(names) {
  let prev = null;
  const cache = [];
  return names.map((n) => {
    if (isNoChord(n)) return null;
    const v = voiceChord(n, prev);
    if (v) prev = v.notes;
    cache.push(v);
    return v;
  });
}

export function isBlack(midi) {
  return [1, 3, 6, 8, 10].includes(midi % 12);
}
