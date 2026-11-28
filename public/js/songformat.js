// Parser for Yule-Track song files (public/songs/*.txt). See SONG_FORMAT.md.
import { isValidChord, isNoChord, parseKey, parseChord } from './theory.js';

const REQUIRED = ['title', 'key', 'bpm', 'time', 'category', 'license', 'rank'];

/**
 * Parse song text. Returns { meta, sections, rows, totalBeats, errors }.
 * rows is the flattened play order: { chord, beats, lyric, placeholder, section, sectionIndex, start }.
 */
export function parseSong(text, id = '') {
  const errors = [];
  const meta = { id };
  const norm = text.replace(/\r\n?/g, '\n');
  const split = norm.indexOf('\n---');
  if (split < 0) {
    return { meta, sections: [], rows: [], totalBeats: 0, errors: ['missing "---" line between header and body'] };
  }
  const header = norm.slice(0, split);
  const body = norm.slice(norm.indexOf('\n', split + 1) + 1);

  for (const line of header.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const m = /^\s*([a-zA-Z]+)\s*:\s*(.*)$/.exec(line);
    if (!m) { errors.push(`bad header line: ${line}`); continue; }
    meta[m[1].toLowerCase()] = m[2].trim();
  }
  for (const f of REQUIRED) if (!meta[f]) errors.push(`missing header "${f}"`);
  meta.bpm = Number(meta.bpm);
  meta.rank = Number(meta.rank);
  if (!(meta.bpm >= 30 && meta.bpm <= 260)) errors.push(`bpm out of range: ${meta.bpm}`);
  const ts = /^(\d+)\/(\d+)$/.exec(meta.time || '');
  if (!ts) errors.push(`bad time signature: ${meta.time}`);
  meta.beatsPerBar = ts ? Number(ts[1]) : 4;
  if (meta.key && !parseKey(meta.key)) errors.push(`bad key: ${meta.key}`);
  if (meta.category && !['sacred', 'secular'].includes(meta.category)) errors.push(`category must be sacred|secular`);
  if (meta.license && !['pd', 'placeholder'].includes(meta.license)) errors.push(`license must be pd|placeholder`);

  const sections = [];
  let current = null;
  const startSection = (name) => {
    current = { name, rows: [] };
    sections.push(current);
  };

  // Strip comments, then tokenise {Section} directives and [Chord:beats]lyric runs.
  const src = body.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');
  const re = /\{([^}]*)\}|\[([^\]:|]+):([\d.]+)((?:\|[a-z]+=[^\]|]+)*)\]([^[{]*)/g;
  let m;
  let last = 0;
  while ((m = re.exec(src))) {
    const gap = src.slice(last, m.index).trim();
    if (gap) errors.push(`text outside a chord token: "${gap.slice(0, 40)}"`);
    last = re.lastIndex;
    if (m[1] !== undefined) {
      const d = m[1].trim();
      const rep = /^repeat\s+(.+)$/i.exec(d);
      if (rep) {
        const name = rep[1].trim();
        const src2 = [...sections].reverse().find((s) => s.name.toLowerCase() === name.toLowerCase());
        if (!src2) { errors.push(`{repeat ${name}}: no earlier section named "${name}"`); continue; }
        sections.push({ name: src2.name, rows: src2.rows.map((r) => ({ ...r })), repeat: true });
        current = null;
      } else {
        startSection(d);
      }
      continue;
    }
    const chord = m[2].trim();
    const beats = Number(m[3]);
    const lyric = m[5].replace(/\s+/g, ' ').trim();
    let alts;
    for (const a of m[4].split('|').filter(Boolean)) {
      const [style, value] = a.split('=');
      (alts ||= {})[style.trim()] = value.trim();
      for (const ch of value.split('+')) if (!isValidChord(ch.trim())) errors.push(`unknown chord "${ch}" in ${style} override`);
    }
    if (!current) startSection('Intro');
    if (!isValidChord(chord)) errors.push(`unknown chord "${chord}" in ${current.name}`);
    if (!(beats > 0 && beats <= 32)) errors.push(`bad beat count ${m[3]} for ${chord}`);
    current.rows.push({ chord: isNoChord(chord) ? 'N.C.' : chord, beats, lyric, ...(alts ? { alts } : {}) });
  }
  const tail = src.slice(last).trim();
  if (tail) errors.push(`text outside a chord token: "${tail.slice(0, 40)}"`);

  // Placeholder lyrics: "_" becomes a slot label like "Verse 1 · line 3".
  for (const s of sections) {
    let n = 0;
    for (const r of s.rows) {
      if (r.lyric === '_') { n++; r.placeholder = `${s.name} · line ${n}`; r.lyric = ''; }
    }
  }

  const rows = [];
  let start = 0;
  sections.forEach((s, si) => {
    if (!s.rows.length) errors.push(`empty section "${s.name}"`);
    for (const r of s.rows) {
      rows.push({ ...r, section: s.name, sectionIndex: si, start });
      start += r.beats;
    }
  });
  if (!rows.length) errors.push('song has no rows');
  if (meta.license === 'pd' && rows.some((r) => r.placeholder)) errors.push('pd song contains "_" placeholder lyrics');

  return { meta, sections, rows, totalBeats: start, errors };
}

/** Difficulty from chord vocabulary and how often chords change. */
export function difficulty(song) {
  const chords = song.rows.map((r) => r.chord).filter((c) => !isNoChord(c));
  const unique = [...new Set(chords)];
  const colorful = unique.filter((c) => {
    const p = parseChord(c);
    return p && (!['', 'm', '7'].includes(p.quality) || p.bass !== null);
  }).length;
  const bars = song.totalBeats / (song.meta.beatsPerBar || 4);
  const changesPerBar = chords.length / Math.max(bars, 1);
  const bpmFactor = Math.max(0, (song.meta.bpm - 100) / 60);
  const score = unique.length + colorful * 1.5 + changesPerBar * 3 + bpmFactor;
  const level = score < 9 ? 'easy' : score < 15 ? 'medium' : 'hard';
  return { level, score: Math.round(score * 10) / 10, chords: unique };
}
