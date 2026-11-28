// Style engine: rewrites a song's chords for a genre (jazzy, gospel, ...).
// Works on the song's original key; the player transposes afterwards.
//
// Per-song overrides (see SONG_FORMAT.md):
//   header   jazz: G7=G13, Am=Am9        replace a chord everywhere in that style
//   inline   [G7:4|jazz=Dm7+G7]          replace one row; "+" splits it evenly
import { parseChord, parseKey, isNoChord, keyPrefersFlats } from './theory.js';

export const STYLES = [
  { id: 'traditional', name: 'Traditional', blurb: 'Chords as written', lh: '' },
  { id: 'jazz', name: 'Jazzy', blurb: '7ths, 9ths & 13ths with ii–V lead-ins', lh: 'Comp lightly on beats 2 and 4' },
  { id: 'gospel', name: 'Gospel', blurb: 'add9, sus & passing chords', lh: 'Octave bass, walk up into each chord' },
  { id: 'pop', name: 'Pop ballad', blurb: 'sus2 & add9 over a stepwise bass', lh: 'Steady eighth-note pulse on the bass' },
  { id: 'classical', name: 'Classical', blurb: 'Secondary dominants & cadences', lh: 'Broken chord: 1–5–8–5' },
  { id: 'boogie', name: 'Boogie', blurb: "6ths & 7ths, rock 'n' roll bass", lh: 'Boogie: R–3–5–6–♭7–6–5–3 in eighths' },
  { id: 'lofi', name: 'Lo-fi', blurb: 'Lush maj9, m11 & 13 chords', lh: 'Hold the shell, roll the right hand slowly' },
  { id: 'bossa', name: 'Bossa nova', blurb: 'm7 & 7♭9 with a Latin feel', lh: 'Root on 1, fifth on the “and” of 2' },
  { id: 'stride', name: 'Stride', blurb: '6ths & 7ths, stride left hand', lh: 'Low bass on 1 & 3, chord on 2 & 4' },
  { id: 'musicbox', name: 'Music box', blurb: 'High, sparse & delicate', lh: 'Light single notes, no low bass', register: 'high' },
];
export const STYLE_IDS = STYLES.map((s) => s.id);
export const styleById = (id) => STYLES.find((s) => s.id === id) || STYLES[0];

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const DOM = new Set(['7', '9', '13', '7b9', '7sus4', '9sus4']);
const MAJ = new Set(['', 'maj7', '6', 'add9', '69', 'sus2', 'maj9']);
const MIN = new Set(['m', 'm7', 'm6', 'm9', 'madd9', 'm11', 'mmaj7']);
const DIM = new Set(['dim', 'dim7', 'm7b5']);

/** Parse "G7=G13, Am=Am9" header overrides. */
export function parseOverrideMap(str) {
  const map = {};
  for (const part of (str || '').split(',')) {
    const m = /^\s*([^=\s]+)\s*=\s*(\S+)\s*$/.exec(part);
    if (m) map[m[1]] = m[2];
  }
  return map;
}

function context(key) {
  const k = parseKey(key) || { pc: 0, minor: false };
  const names = keyPrefersFlats(key) ? FLAT : SHARP;
  const name = (pc, q = '', bassPc = null) => names[(pc + 120) % 12] + q + (bassPc === null ? '' : '/' + names[(bassPc + 120) % 12]);
  return { tonic: k.pc, minor: k.minor, name };
}

function category(c) {
  if (DOM.has(c.quality)) return 'dom';
  if (DIM.has(c.quality)) return 'dim';
  if (MIN.has(c.quality)) return 'min';
  if (c.quality === 'sus4') return 'sus';
  if (c.quality === 'aug') return 'aug';
  return 'maj';
}

/** New chord quality for a style, from the chord's role in the key. */
function restyle(style, c, info) {
  const { cat, deg, tonic, minorKey, last, nextMinor, functionalDom } = info;
  const q = c.quality;
  const isV = cat === 'dom' || functionalDom;
  switch (style) {
    case 'jazz':
      if (isV) return nextMinor || minorKey && deg === 7 ? '7b9' : deg === 7 ? '13' : '9';
      if (cat === 'maj') return tonic && last ? '69' : 'maj7';
      if (cat === 'min') return deg === 2 ? 'm9' : tonic ? 'm6' : 'm7';
      if (cat === 'dim') return q === 'dim' ? 'dim7' : q;
      if (cat === 'sus') return '9sus4';
      return q;
    case 'gospel':
      if (isV) return deg === 7 ? '13' : '9';
      if (cat === 'maj') return 'add9';
      if (cat === 'min') return 'm7';
      if (cat === 'dim') return 'dim7';
      if (cat === 'sus') return '9sus4';
      return q;
    case 'pop':
      if (isV) return deg === 7 && !minorKey ? '' : q === '' ? '' : '7';
      if (cat === 'maj') return tonic ? 'add9' : deg === 5 ? 'sus2' : '';
      if (cat === 'min') return deg === 9 && !minorKey ? 'm7' : 'm';
      return q;
    case 'classical':
      if (isV) return '7';
      if (cat === 'maj') return '';
      if (cat === 'min') return 'm';
      if (cat === 'dim') return 'dim7';
      return q;
    case 'boogie':
      if (isV) return '7';
      if (cat === 'maj') return tonic ? '6' : '7';
      if (cat === 'min') return 'm7';
      if (cat === 'dim') return 'dim7';
      return q;
    case 'lofi':
      if (isV) return deg === 7 ? '13' : '9';
      if (cat === 'maj') return 'maj9';
      if (cat === 'min') return deg === 2 ? 'm11' : 'm9';
      if (cat === 'dim') return 'dim7';
      if (cat === 'sus') return '9sus4';
      return q;
    case 'bossa':
      if (isV) return nextMinor ? '7b9' : '9';
      if (cat === 'maj') return tonic ? '69' : 'maj7';
      if (cat === 'min') return tonic ? 'm6' : 'm7';
      if (cat === 'dim') return 'dim7';
      return q;
    case 'stride':
      if (isV) return '7';
      if (cat === 'maj') return tonic || deg === 5 ? '6' : '7';
      if (cat === 'min') return tonic ? 'm6' : 'm7';
      if (cat === 'dim') return 'dim7';
      return q;
    case 'musicbox':
      if (cat === 'maj') return tonic && last ? 'add9' : '';
      if (cat === 'min') return 'm';
      if (isV) return '7';
      return q;
    default:
      return q;
  }
}

/** Optional split of a long row into two chords (lead-ins, passing chords, cadences). */
function splitFor(style, c, info, ctx) {
  const { cat, deg, tonic, functionalDom, next } = info;
  if (!next) return null;
  const toNext = (next.root - c.root + 12) % 12;
  const nextDeg = (next.root - ctx.tonic + 12) % 12;
  const resolves = (cat === 'dom' || functionalDom) && toNext === 5;
  const nextCat = category(next);
  const secDomOfNext = (q) => ctx.name(next.root + 7, q);
  switch (style) {
    case 'jazz':
    case 'lofi':
    case 'bossa':
      if (resolves) {
        const ii = style === 'lofi' ? 'm9' : 'm7';
        return [ctx.name(c.root + 7, ii), null];
      }
      if (style === 'jazz' && tonic && cat === 'maj' && toNext !== 0 && (nextCat === 'min' || nextCat === 'maj') && nextDeg !== 7) {
        return [null, secDomOfNext(nextCat === 'min' ? '7b9' : '7')];
      }
      return null;
    case 'gospel':
      if (resolves) return [ctx.name(c.root, '9sus4'), null];
      if (tonic && cat === 'maj' && toNext === 5) return [null, ctx.name(c.root, '7')];
      if (deg === 5 && cat === 'maj' && nextDeg === 0) return [null, ctx.name(c.root + 1, 'dim7')];
      return null;
    case 'classical':
      if (resolves && deg === 7 && nextDeg === 0 && !ctx.minor) return [ctx.name(ctx.tonic, '', c.root), null];
      if (deg === 5 && cat === 'maj' && nextDeg === 7) return [null, ctx.name(c.root + 1, 'dim7')];
      if (cat !== 'dom' && !functionalDom && toNext !== 0 && nextDeg !== 0 && nextDeg !== 7 && (nextCat === 'min' || nextCat === 'maj')) {
        return [null, secDomOfNext('7')];
      }
      return null;
    case 'pop':
      if (resolves && deg === 7) return [ctx.name(c.root, 'sus4'), null];
      return null;
    default:
      return null;
  }
}

/** Stepwise bass for the pop style: pick root, 3rd or 5th as the bass note. */
function popBass(segments, ctx) {
  let prev = null;
  for (const s of segments) {
    if (isNoChord(s.chord)) continue;
    const c = parseChord(s.chord);
    if (!c || c.bass !== null) { prev = c ? c.bass ?? c.root : prev; continue; }
    const third = c.quality.startsWith('m') && !c.quality.startsWith('maj') ? 3 : 4;
    const options = [[c.root, 0]];
    if (!c.quality.includes('sus')) options.push([(c.root + third) % 12, 0.9]);
    if (!['dim', 'aug'].includes(c.quality)) options.push([(c.root + 7) % 12, 1.8]);
    if (prev === null) { prev = c.root; continue; }
    let best = options[0];
    let bestCost = Infinity;
    for (const [pc, pen] of options) {
      const d = Math.abs(pc - prev) % 12;
      const step = Math.min(d, 12 - d);
      const cost = (step <= 2 ? step : step + 3) + pen;
      if (cost < bestCost) { bestCost = cost; best = [pc, pen]; }
    }
    if (best[0] !== c.root) s.chord = `${s.chord}/${ctx.name(best[0])}`;
    prev = best[0];
  }
}
/**
 * Arrange a parsed song in a style. Returns flattened rows with recomputed starts:
 * { chord, beats, lyric, placeholder, section, sectionIndex, start, cont, src }
 */
export function arrange(song, styleId) {
  const style = STYLE_IDS.includes(styleId) ? styleId : 'traditional';
  const ctx = context(song.meta.key);
  const headerMap = parseOverrideMap(song.meta[style]);
  const rows = song.rows;
  const out = [];

  rows.forEach((r, i) => {
    const base = { ...r, cont: false, src: i };
    const alt = r.alts && r.alts[style];
    const push = (parts) => {
      const each = r.beats / parts.length;
      parts.forEach((chord, k) => out.push({ ...base, chord, beats: each, cont: k > 0, lyric: k ? '' : r.lyric, placeholder: k ? undefined : r.placeholder }));
    };
    if (style === 'traditional' || isNoChord(r.chord)) return push([alt ? alt.split('+') : [r.chord]].flat());
    if (alt) return push(alt.split('+'));
    if (headerMap[r.chord]) return push(headerMap[r.chord].split('+'));

    const c = parseChord(r.chord);
    if (!c) return push([r.chord]);
    const nextRow = rows.slice(i + 1).find((x) => !isNoChord(x.chord));
    const next = nextRow && nextRow.sectionIndex === r.sectionIndex ? parseChord(nextRow.chord) : null;
    const nextAny = nextRow ? parseChord(nextRow.chord) : null;
    const deg = (c.root - ctx.tonic + 12) % 12;
    const cat = category(c);
    const info = {
      cat, deg, next,
      tonic: deg === 0 && (cat === 'maj' ? !ctx.minor : cat === 'min' ? ctx.minor : false),
      minorKey: ctx.minor,
      last: !next,
      nextMinor: !!nextAny && category(nextAny) === 'min',
      functionalDom: cat === 'maj' && c.quality === '' && (deg === 7 || (!!nextAny && (nextAny.root - c.root + 12) % 12 === 5 && deg !== 0 && deg !== 5)),
    };
    const q = restyle(style, c, info);
    const main = ctx.name(c.root, q, c.bass);
    const split = r.beats >= 4 && r.beats % 2 === 0 ? splitFor(style, c, info, ctx) : null;
    if (split) push(split.map((s) => s || main));
    else push([main]);
  });

  if (style === 'pop') popBass(out, ctx);
  let start = 0;
  for (const r of out) { r.start = start; start += r.beats; }
  return out;
}
