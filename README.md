# Yule-Track 🎄🎹

A phone-first Christmas piano play-along. Each song scrolls at tempo in three columns:

| Lyrics | Chord | Right hand |
|---|---|---|
| what you sing | the chord name and its beats | a mini keyboard with the keys lit and finger numbers |

## Features

- **Smooth tempo scroll** with a gold "now" band, a 50–150 % tempo slider, a one-bar
  count-in (numbers plus an optional click), tap to pause, a back-one-line button, and a
  loop for any verse or chorus.
- **Smooth inversions**: each right-hand shape is picked to move as little as possible
  from the previous chord, near middle C, with fingering (1 = thumb). Slash chords show
  the left-hand bass note.
- **Four hand levels per song**: 1 right hand only · 2 plus a left-hand bass note ·
  3 both hands (left hand root & 5th, right hand full chord) · 4 full (left-hand shell of
  root & 7th, right hand colour tones). With two hands, the right- and left-hand keyboards
  are stacked, each with finger numbers.
- **Ten chord styles per song**: Traditional, Jazzy, Gospel, Pop ballad, Classical,
  Boogie, Lo-fi, Bossa nova, Stride and Music box. A rules engine (`public/js/styles.js`)
  works out each chord's role in the key and rewrites it: extensions, ii–V lead-ins,
  passing diminished chords, cadences and a stepwise pop bass line. At levels 3–4 each
  section shows the style's left-hand pattern. You can override any chord per song
  (see SONG_FORMAT.md). Style and level are remembered per song.
- **Transpose to any key**. Chord spellings follow the new key, and the phone remembers
  the key and tempo you chose for each song.
- **Tap any keyboard** to hear the chord on the chosen instrument.
- **Backing band** (speaker button): drums, a bass line and chord comping follow the scroll,
  on the audio clock so they stay in time through loops, seeks and tempo changes.
  - 28 chord instruments (grand piano, organ, harp, strings, brass, guitars, choir, bells,
    celesta and more) and 7 bass instruments, including a plucked jazz upright from the
    FluidR3 GM soundfont ([soundfont-for-samplers](https://www.npmjs.com/package/soundfont-for-samplers), MIT). Other recordings come from the
    [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) packs (MIT),
    loaded per note from jsDelivr. The rest are synthesized.
  - 15 beats: ballad, pop, sleigh ride, march/polka, Wall of Sound, jazz swing (walking
    bass), boogie shuffle, gospel (walk-ups), lo-fi, bossa nova (clave), waltz, 6/8,
    stride, classical arpeggios and music box. Each chord style picks a sensible one,
    and you can change it per song.
  - 16 production sounds (EQ, saturation, compression, reverb, delay, chorus, tape wow,
    vinyl noise): Clean studio, Living room, Cathedral, Gospel church, Concert hall,
    Blue Note '50s, Big band hall, Wall of Sound '63, '50s slapback, Motown '65,
    '80s gated, Modern pop, Lo-fi tape, Bossa café, Gramophone 78, Music box attic.
  - A mixer with volume and mute for chords, bass, drums and master. Mute the chords to
    play them yourself over the band.
- **Walkthrough**: a 10-step guided tour on first visit, which you can replay from Settings.
- The **screen stays awake** while a song plays (Wake Lock API).
- **Library**: search, Easy/Medium/Hard (computed from chord vocabulary and how often
  the chords change), Sacred/Secular, favorites, and setlists with reordering and
  "next song" playback. Favorites and setlists are saved on the device.

## The 100 songs

The list is ranked by popularity. Songs whose lyrics are in the public domain include all
their traditional verses. Songs still under copyright (`license: placeholder`) have the
full chord chart and song structure, but every lyric line is a placeholder slot such as
"Verse 1 · line 3". To add licensed lyrics, replace each `_` in the song file with the
line, then change the license header.

All chord arrangements were written for this project and aren't copied from tab sites.
Please play-test the charts before relying on them. See [SONG_FORMAT.md](SONG_FORMAT.md)
to edit a song or add one.

## Run locally

```bash
npm start          # validates songs, builds public/songs/catalog.json, serves on :3000
npm test           # theory/parser unit tests
node scripts/build.js --check   # validate every song file, non-zero exit on errors
```

No dependencies. Node 18 or later.

## Deploy (Railway)

`railway.json` runs `npm start` with a `/healthz` health check. The server reads `PORT`
from the environment.
