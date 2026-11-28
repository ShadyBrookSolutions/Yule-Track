// Quick unit checks for the theory engine and parser: node scripts/test.js
import assert from 'node:assert/strict';
import { parseChord, transposeChord, transposeKey, voiceSequence, fingering } from '../public/js/theory.js';
import { parseSong } from '../public/js/songformat.js';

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
console.log('all tests passed');
