// Validates every song file and writes public/songs/catalog.json.
// Usage: node scripts/build.js [--check] [file ...]
//   --check  validate only (exit 1 on any error), don't write the catalog
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSong, difficulty } from '../public/js/songformat.js';
import { voiceSequence, voiceHands, isValidChord } from '../public/js/theory.js';
import { arrange, STYLE_IDS, parseOverrideMap } from '../public/js/styles.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'songs');
const args = process.argv.slice(2);
const check = args.includes('--check');
const only = args.filter((a) => !a.startsWith('--')).map((a) => basename(a, '.txt'));
const files = readdirSync(dir).filter((f) => f.endsWith('.txt') && (!only.length || only.includes(basename(f, '.txt'))));

let bad = 0;
const catalog = [];
const ranks = new Map();
for (const f of files.sort()) {
  const id = basename(f, '.txt');
  const song = parseSong(readFileSync(join(dir, f), 'utf8'), id);
  const errs = [...song.errors];
  if (!/^[a-z0-9-]+$/.test(id)) errs.push('file name must be lowercase-kebab-case');
  const voiced = voiceSequence(song.rows.map((r) => r.chord));
  song.rows.forEach((r, i) => { if (r.chord !== 'N.C.' && !voiced[i]) errs.push(`could not voice ${r.chord}`); });
  // Every style must produce valid, voiceable chords at every complexity level.
  for (const st of STYLE_IDS) {
    for (const [from, to] of Object.entries(parseOverrideMap(song.meta[st]))) {
      for (const ch of [from, ...to.split('+')]) if (!isValidChord(ch)) errs.push(`${st} header override: bad chord "${ch}"`);
    }
    const rows = arrange(song, st);
    if (Math.abs(rows.reduce((t, r) => t + r.beats, 0) - song.totalBeats) > 1e-6) errs.push(`${st}: beat total changed`);
    for (const lvl of [1, 4]) {
      const v = voiceHands(rows.map((r) => r.chord), { level: lvl });
      rows.forEach((r, k) => { if (r.chord !== 'N.C.' && !v[k]) errs.push(`${st} L${lvl}: could not voice ${r.chord}`); });
    }
  }
  if (ranks.has(song.meta.rank)) errs.push(`rank ${song.meta.rank} also used by ${ranks.get(song.meta.rank)}`);
  ranks.set(song.meta.rank, id);
  if (errs.length) {
    bad++;
    console.error(`✗ ${f}\n  - ${errs.join('\n  - ')}`);
    continue;
  }
  const d = difficulty(song);
  catalog.push({
    id, title: song.meta.title, rank: song.meta.rank, key: song.meta.key, bpm: song.meta.bpm,
    time: song.meta.time, category: song.meta.category, license: song.meta.license,
    difficulty: d.level, score: d.score, chords: d.chords,
    sections: song.sections.length, minutes: Math.round((song.totalBeats / song.meta.bpm) * 10) / 10,
    aka: song.meta.aka || '',
  });
}
catalog.sort((a, b) => a.rank - b.rank);
console.log(`${catalog.length} ok, ${bad} with errors (of ${files.length})`);
if (!check) writeFileSync(join(dir, 'catalog.json'), JSON.stringify(catalog));
if (bad && check) process.exitCode = 1;
