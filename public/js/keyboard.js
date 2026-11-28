// Renders a small SVG keyboard with the chord's keys lit and finger numbers.
import { isBlack, noteName } from './theory.js';

const WW = 12;   // white key width
const WH = 46;   // white key height
const BW = 7.4;  // black key width
const BH = 28;   // black key height
const isWhite = (m) => !isBlack(m);

export function keyboardSVG(voicing, preferFlats, hand = 'R') {
  const { notes, fingers } = voicing;
  let lo = notes[0] - 1;
  let hi = notes[notes.length - 1] + 1;
  while (!isWhite(lo)) lo--;
  while (!isWhite(hi)) hi++;
  // Show at least 9 white keys so every diagram has the same scale.
  let whites = 0;
  for (let m = lo; m <= hi; m++) if (isWhite(m)) whites++;
  let toggle = true;
  while (whites < 9) {
    if (toggle) { do hi++; while (!isWhite(hi)); } else { do lo--; while (!isWhite(lo)); }
    whites++; toggle = !toggle;
  }
  const lit = new Map(notes.map((n, i) => [n, fingers[i]]));
  const W = whites * WW;
  let x = 0;
  const xs = new Map();
  for (let m = lo; m <= hi; m++) if (isWhite(m)) { xs.set(m, x); x += WW; }

  let white = '';
  let black = '';
  for (let m = lo; m <= hi; m++) {
    const f = lit.get(m);
    if (isWhite(m)) {
      const kx = xs.get(m);
      white += `<rect x="${kx + 0.5}" y="0.5" width="${WW - 1}" height="${WH - 1}" rx="1.6" class="${f ? 'k-w on' : 'k-w'}"/>`;
      if (m === 60) white += `<circle cx="${kx + WW / 2}" cy="${WH - 4}" r="1.5" class="k-mid"/>`;
      if (f) white += `<circle cx="${kx + WW / 2}" cy="${WH - 11}" r="5.2" class="k-dot"/><text x="${kx + WW / 2}" y="${WH - 7.6}" class="k-num">${f}</text>`;
    } else {
      const left = xs.get(m - 1);
      if (left === undefined) continue;
      const bx = left + WW - BW / 2;
      black += `<rect x="${bx}" y="0" width="${BW}" height="${BH}" rx="1.2" class="${f ? 'k-b on' : 'k-b'}"/>`;
      if (f) black += `<circle cx="${bx + BW / 2}" cy="${BH - 7}" r="4.4" class="k-dot b"/><text x="${bx + BW / 2}" y="${BH - 4.1}" class="k-num s">${f}</text>`;
    }
  }
  const label = notes.map((n) => noteName(n, preferFlats)).join(' ');
  const handName = hand === 'L' ? 'Left' : 'Right';
  return `<svg class="hand-${hand}" viewBox="0 0 ${W} ${WH}" role="img" aria-label="${handName} hand ${label}, fingers ${fingers.join(' ')}">
<style>.k-w{fill:#fbf6ea;stroke:#3a3428;stroke-width:.8}.k-w.on{fill:#f0cf7a}.k-b{fill:#1d1a14}.k-b.on{fill:#d9a93b;stroke:#1d1a14;stroke-width:.6}.k-dot{fill:#133324}.k-dot.b{fill:#133324}.k-num{fill:#f5ecd7;font:700 7.4px Inter,system-ui,sans-serif;text-anchor:middle}.k-num.s{font-size:6.4px}.k-mid{fill:#b9ab89}.hand-L .k-w.on{fill:#9fd0b2}.hand-L .k-b.on{fill:#3f9a68}</style>
${white}${black}</svg>`;
}
