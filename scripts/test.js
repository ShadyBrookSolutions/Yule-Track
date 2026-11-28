// Quick unit checks for the theory engine and parser: node scripts/test.js
import assert from 'node:assert/strict';
import { parseChord, transposeChord, transposeKey, voiceSequence, fingering } from '../public/js/theory.js';
import { parseSong } from '../public/js/songformat.js';
import { voiceHands } from '../public/js/theory.js';
import { arrange, STYLE_IDS } from '../public/js/styles.js';

assert.equal(parseChord('F#m7/C#').quality, 'm7');
assert.equal(parseChord('Bbmaj7').root, 10);
assert.equal(parseChord('Cx'), null);
assert.equal(transposeKey('C', 2), 'D');
assert.equal(transposeKey('Em', 1), 'Fm');
assert.equal(transposeKey('G', -2), 'F');
assert.equal(transposeChord('G7', 2, 'D'), 'A7');
assert.equal(transposeChord('C/E', 3, 'Eb'), 'Eb/G');
assert.equal(transposeChord('Am', 1, 'Db'), 'Bbm');
assert.equal(transposeChord('Am', 6, 'F#'), 'D#m');
assert.deepEqual(fingering([60, 64, 67]), [1, 3, 5]); // C root
assert.deepEqual(fingering([64, 67, 72]), [1, 2, 5]); // C 1st inversion
assert.deepEqual(fingering([59, 65, 67]), [1, 4, 5]); // G7 B-F-G

// Smooth voice leading: C → F → G7 → C stays within a small hand span.
const v = voiceSequence(['C', 'F', 'G7', 'C']);
assert.deepEqual(v[0].notes, [60, 64, 67]);
assert.deepEqual(v[1].notes, [60, 65, 69]);
for (const x of v) assert.ok(x.notes[0] >= 53 && x.notes.at(-1) <= 79);

const s = parseSong(`title: T\nkey: C\nbpm: 90\ntime: 4/4\ncategory: secular\nlicense: placeholder\nrank: 1\n---\n{Chorus}\n[C:4]_ [G7:4]_\n{Verse 1}\n[N.C.:1]\n[F:3]_\n{repeat Chorus}`);
assert.deepEqual(s.errors, []);
assert.equal(s.totalBeats, 20);
assert.equal(s.rows[1].placeholder, 'Chorus · line 2');
assert.equal(s.sections.length, 3);
// Two-hand levels: LH below RH, RH never more than 4 notes or an octave wide.
for (const level of [1, 2, 3, 4]) {
  for (const v of voiceHands(['Cmaj9', 'Am11', 'D7b9', 'G13', 'C69', 'F#dim7', 'C/G'], { level })) {
    assert.ok(v.rh.notes.length <= 4 && v.rh.notes.at(-1) - v.rh.notes[0] <= 12);
    if (level === 1) assert.equal(v.lh, null);
    else assert.ok(v.lh.notes.at(-1) < v.rh.notes[0]);
  }
}
// Shell voicing: Cmaj9 at level 4 → LH C + B, RH without B.
const full = voiceHands(['Cmaj9'], { level: 4 })[0];
assert.deepEqual(full.lh.notes.map((n) => n % 12), [0, 11]);
assert.ok(!full.rh.notes.some((n) => n % 12 === 11));

// Styles keep every beat and honour overrides.
const sn = parseSong(`title: T\nkey: C\nbpm: 90\ntime: 4/4\ncategory: sacred\nlicense: pd\nrank: 1\njazz: F=F6\n---\n{V}\n[C:4]a [F:4]b [G7:4]c [C:4]d [Am:4|gospel=Am7+D7]e`);
assert.deepEqual(sn.errors, []);
for (const st of STYLE_IDS) assert.equal(arrange(sn, st).reduce((t, r) => t + r.beats, 0), sn.totalBeats);
assert.deepEqual(arrange(sn, 'jazz').map((r) => r.chord), ['Cmaj7', 'C7', 'F6', 'Dm7', 'G13', 'Cmaj7', 'E7b9', 'Am7']);
assert.deepEqual(arrange(sn, 'gospel').slice(-2).map((r) => r.chord), ['Am7', 'D7']);
assert.equal(arrange(sn, 'gospel').at(-1).cont, true);
console.log('all tests passed');
