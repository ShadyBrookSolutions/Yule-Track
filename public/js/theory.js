// Music theory helpers: chord parsing, transposition, smooth right-hand voicings
// and fingering. Shared by the browser app and the Node build/validate scripts.

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Key names used when transposing (one spelling per pitch class).
const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_KEYS = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

// Chord qualities: [interval, role] pairs. Roles decide which notes each hand
// keeps when a chord has more notes than fingers (see ROLE_PRIORITY).
const Q = (...pairs) => pairs;
export const QUALITIES = {
  '': Q([0, 'R'], [4, '3'], [7, '5']),
  'm': Q([0, 'R'], [3, '3'], [7, '5']),
  '7': Q([0, 'R'], [4, '3'], [7, '5'], [10, '7']),
  'maj7': Q([0, 'R'], [4, '3'], [7, '5'], [11, '7']),
  'm7': Q([0, 'R'], [3, '3'], [7, '5'], [10, '7']),
  'mmaj7': Q([0, 'R'], [3, '3'], [7, '5'], [11, '7']),
  '6': Q([0, 'R'], [4, '3'], [7, '5'], [9, '6']),
  'm6': Q([0, 'R'], [3, '3'], [7, '5'], [9, '6']),
  '69': Q([0, 'R'], [4, '3'], [7, '5'], [9, '6'], [2, '9']),
  'dim': Q([0, 'R'], [3, '3'], [6, 'b5']),
  'dim7': Q([0, 'R'], [3, '3'], [6, 'b5'], [9, 'bb7']),
  'm7b5': Q([0, 'R'], [3, '3'], [6, 'b5'], [10, '7']),
  'aug': Q([0, 'R'], [4, '3'], [8, '#5']),
  'sus4': Q([0, 'R'], [5, 'sus4'], [7, '5']),
  'sus2': Q([0, 'R'], [2, 'sus2'], [7, '5']),
  '7sus4': Q([0, 'R'], [5, 'sus4'], [7, '5'], [10, '7']),
  '9sus4': Q([0, 'R'], [5, 'sus4'], [7, '5'], [10, '7'], [2, '9']),
  'add9': Q([0, 'R'], [4, '3'], [7, '5'], [2, '9']),
  'madd9': Q([0, 'R'], [3, '3'], [7, '5'], [2, '9']),
  '9': Q([0, 'R'], [4, '3'], [7, '5'], [10, '7'], [2, '9']),
  'm9': Q([0, 'R'], [3, '3'], [7, '5'], [10, '7'], [2, '9']),
  'maj9': Q([0, 'R'], [4, '3'], [7, '5'], [11, '7'], [2, '9']),
  'm11': Q([0, 'R'], [3, '3'], [7, '5'], [10, '7'], [2, '9'], [5, '11']),
  '7b9': Q([0, 'R'], [4, '3'], [7, '5'], [10, '7'], [1, 'b9']),
  '13': Q([0, 'R'], [4, '3'], [7, '5'], [10, '7'], [2, '9'], [9, '13']),
};

// Most characteristic notes first; the root and plain 5th are the first to go.
const ROLE_PRIORITY = ['3', 'sus4', 'sus2', 'b5', '#5', 'bb7', '7', '6', 'b9', '13', '9', '11', '5', 'R'];

const QUALITY_ALIASES = {
  'M': '', 'maj': '', 'min': 'm', '-': 'm', 'mi': 'm',
  'M7': 'maj7', 'Maj7': 'maj7', 'ma7': 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7',
  'min7': 'm7', '-7': 'm7', 'mi7': 'm7',
  '°': 'dim', 'o': 'dim', '°7': 'dim7', 'o7': 'dim7',
  'ø': 'm7b5', 'ø7': 'm7b5', 'm7-5': 'm7b5', '6/9': '69', '6add9': '69', '9sus': '9sus4',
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
// Voicing. Right hand: close-position shape that moves as little as possible
// from the previous chord ("smooth inversions"). Left hand: open shape whose
// bass note moves smoothly. Complexity levels:
//   1  right hand only (root + 2 most characteristic notes)
//   2  left-hand bass note + right hand 3 notes
//   3  left hand root & 5th (or octave) + right hand up to 4 notes
//   4  left hand shell (root & 7th) + right hand colour notes

export const LEVELS = [
  { id: 1, name: 'Right hand', blurb: 'Three-note shapes, right hand only' },
  { id: 2, name: '+ Bass note', blurb: 'Left hand adds the root' },
  { id: 3, name: 'Both hands', blurb: 'LH root & 5th, RH full chord' },
  { id: 4, name: 'Full', blurb: 'LH root & 7th, RH colour tones' },
];

const RANGES = {
  normal: { low: 53, high: 79, center: 64 },
  full: { low: 55, high: 84, center: 67 },
  high: { low: 67, high: 93, center: 77 },
};

function tones(c) {
  return QUALITIES[c.quality].map(([iv, role]) => ({ pc: (c.root + iv) % 12, role }));
}

/** Choose `n` pitch classes for the right hand by role priority. */
function pickPcs(c, n, { includeRoot, exclude = [] }) {
  const t = tones(c).filter((x) => !exclude.includes(x.role));
  const sorted = t.slice().sort((a, b) => ROLE_PRIORITY.indexOf(a.role) - ROLE_PRIORITY.indexOf(b.role));
  let chosen;
  if (includeRoot) {
    chosen = [t.find((x) => x.role === 'R'), ...sorted.filter((x) => x.role !== 'R').slice(0, n - 1)];
  } else {
    chosen = sorted.filter((x) => x.role !== 'R').slice(0, n);
    // Plain triads with the root in the bass still want three notes up top.
    if (chosen.length < Math.min(n, 3)) chosen.push(t.find((x) => x.role === 'R'));
  }
  const seen = new Set();
  return chosen.filter((x) => x && !seen.has(x.pc) && seen.add(x.pc)).map((x) => x.pc);
}

function closeCandidates(pcs, range) {
  const out = [];
  for (let r = 0; r < pcs.length; r++) {
    const order = pcs.slice(r).concat(pcs.slice(0, r));
    for (let base = range.low; base <= range.high; base++) {
      if (base % 12 !== order[0]) continue;
      const notes = [base];
      for (let i = 1; i < order.length; i++) {
        let n = notes[i - 1] + 1;
        while (n % 12 !== order[i]) n++;
        notes.push(n);
      }
      if (notes[notes.length - 1] <= range.high && notes[notes.length - 1] - notes[0] <= 12) out.push({ notes, inversion: r });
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

function smoothest(pcs, prev, range, rootPc) {
  let best = null;
  let bestCost = Infinity;
  for (const cand of closeCandidates(pcs.slice().sort((a, b) => a - b), range)) {
    const center = Math.abs(mean(cand.notes) - range.center);
    const rootPos = cand.notes[0] % 12 === rootPc ? 0 : 1;
    const cost = prev ? movement(prev, cand.notes) + 0.3 * center + 0.4 * rootPos : center + 2.5 * rootPos;
    if (cost < bestCost) { bestCost = cost; best = cand; }
  }
  return best ? best.notes : null;
}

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

/** Left-hand fingers, listed low to high (5 = pinky on the bass note). */
export function lhFingering(notes) {
  if (notes.length === 1) return [5];
  if (notes.length === 2) return notes[1] - notes[0] <= 4 ? [3, 1] : [5, 1];
  if (notes.length === 3) return notes[2] - notes[1] <= 5 ? [5, 2, 1] : [5, 3, 1];
  return [5, 3, 2, 1];
}

function lhShape(c, level) {
  if (level <= 2) return [0];
  const t = tones(c);
  const has = (role) => t.find((x) => x.role === role);
  if (c.bass !== null) return [0, 12];
  if (level === 3) return has('5') ? [0, 7] : [0, 12];
  const sev = has('7') || has('6') || has('bb7');
  if (sev) return [0, (sev.pc - c.root + 12) % 12];
  return has('5') ? [0, 7, 12] : [0, 12];
}

/**
 * Voice a sequence of chord names for both hands.
 * opts: { level: 1-4, register: 'normal' | 'high' }
 * Returns per chord: { rh: {notes, fingers}, lh: {notes, fingers} | null, bassName } or null for N.C.
 */
export function voiceHands(names, opts = {}) {
  const level = opts.level || 1;
  const range = opts.register === 'high' ? RANGES.high : level >= 3 ? RANGES.full : RANGES.normal;
  const lhLow = opts.register === 'high' ? 48 : 38;
  const lhCenter = opts.register === 'high' ? 53 : 45;
  let prevRH = null;
  let prevBass = null;
  return names.map((name) => {
    if (isNoChord(name)) return null;
    const c = parseChord(name);
    if (!c) return null;
    let pcs;
    if (level === 1) pcs = pickPcs(c, 3, { includeRoot: true });
    else if (level === 2) pcs = pickPcs(c, 3, { includeRoot: false });
    else if (level === 3) pcs = pickPcs(c, 4, { includeRoot: false });
    else {
      const shape = lhShape(c, 4);
      const lhRoles = shape.length === 2 && shape[1] !== 12 ? ['7', '6', 'bb7'] : [];
      pcs = pickPcs(c, 4, { includeRoot: false, exclude: lhRoles });
    }
    const rhNotes = smoothest(pcs, prevRH, range, c.root);
    if (!rhNotes) return null;
    prevRH = rhNotes;
    const out = { rh: { notes: rhNotes, fingers: fingering(rhNotes) }, lh: null, bassName: c.bassName };
    if (level >= 2) {
      const bassPc = c.bass !== null ? c.bass : c.root;
      let bass = lhLow + ((bassPc - lhLow) % 12 + 12) % 12;
      // Pick the octave closest to the previous bass (or the centre).
      const target = prevBass ?? lhCenter;
      if (Math.abs(bass + 12 - target) < Math.abs(bass - target) && bass + 12 <= lhLow + 14) bass += 12;
      prevBass = bass;
      let notes = lhShape(c, level).map((iv) => bass + iv);
      // Keep the left hand below the right hand.
      notes = notes.filter((n, i) => i === 0 || n < rhNotes[0]);
      out.lh = { notes, fingers: lhFingering(notes) };
    }
    return out;
  });
}

/** Right-hand only, smooth inversions (level 1). Kept for scripts/tests. */
export function voiceSequence(names) {
  return voiceHands(names, { level: 1 }).map((v) => v && { notes: v.rh.notes, fingers: v.rh.fingers });
}

export function isBlack(midi) {
  return [1, 3, 6, 8, 10].includes(midi % 12);
}
