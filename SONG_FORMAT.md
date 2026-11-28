# Song file format

Each song is one plain-text file in `public/songs/`, named in lowercase kebab case
(`silent-night.txt`). Run `npm run build` (or `node scripts/build.js --check <file>`)
to validate. Songs with errors are left out of the catalog.

```
title: Silent Night
key: C
bpm: 84
time: 3/4
category: sacred          # sacred | secular
license: pd               # pd = public-domain lyrics | placeholder = lyrics pending licence
rank: 1                   # popularity rank 1–100, unique
credit: Words: Joseph Mohr (1818) ...   # optional
aka: Stille Nacht         # optional, extra search terms
---
{Verse 1}
[C:6]Silent night, [C:6]holy night,
[G7:6]All is calm, [C:6]all is bright.

{Chorus}
[F:4]Gloria [C:4]in excelsis Deo

{Verse 2}
...
{repeat Chorus}
```

## Body rules

- `{Name}` starts a section (`Verse 1`, `Chorus`, `Refrain`, `Bridge`, `Intro`, `Outro`).
  Each section can be looped in the app.
- `{repeat Chorus}` copies the most recent section with that name, so a repeated
  chorus only has to be written once.
- `[Chord:beats]lyric` is one row on screen: the lyric sung over that chord, and how
  many beats (quarter notes, or the bottom number of the time signature) the chord lasts.
  Beats can be fractional (`1.5`). Line breaks in the file don't matter.
- Start a new row whenever the chord changes. Split a long hold into several rows with
  the same chord at natural phrase breaks, so no row lasts more than about 2 bars.
- `[N.C.:1]A-` is a row with no chord, used for pickup notes before the first chord.
- `[G7:4]` with no lyric is an instrumental row (an intro or a turnaround).
- `_` as the lyric is a **placeholder** for licensed lyrics (`license: placeholder`).
  The app shows the slot as "Verse 1 · line 3". Swap in the real words once licensed,
  then change `license:` to `pd` (or a future `licensed` value).
- A line starting with `#` is a comment.

## Chords

Roots `A`–`G` with `#` or `b`. Qualities: *(major)*, `m`, `7`, `maj7`, `m7`, `mmaj7`, `6`,
`m6`, `dim`, `dim7`, `m7b5`, `aug`, `sus4`, `sus2`, `7sus4`, `add9`, `madd9`, `9`,
`m9`, `maj9`, `m11`, `69`, `9sus4`, `7b9`, `13`. Slash chords such as `C/G` show the left-hand bass note.

The app works out the right-hand voicing (the smoothest inversion from the previous
chord) and the finger numbers itself, and transposes everything, so song files only
contain chord names.

## Style overrides

The app rewrites every song in ten styles automatically (`traditional`, `jazz`, `gospel`,
`pop`, `classical`, `boogie`, `lofi`, `bossa`, `stride`, `musicbox`). If an automatic
chord sounds wrong, override it:

```
jazz: G7=G13, Am=Am9          # header: replace a chord everywhere in that style
gospel: F=F/G
---
[G7:4|jazz=Dm7+G7]Sleep in    # inline: replace one row in one style
[C:6|bossa=C69|lofi=Cmaj9]peace
```

`+` splits a row into equal parts, for example a ii–V inside one bar. Overrides are
checked by `npm run build`.

## Arranging guidelines

- Use the traditional, singable key. Prefer easy keys (C, G, F, D, Bb) for beginners.
- Keep the harmony simple and standard: mostly I, IV, V7, vi and ii, with a passing
  chord only where it really belongs to the song.
- Write your own arrangement. Don't copy a chart from a tab site.
