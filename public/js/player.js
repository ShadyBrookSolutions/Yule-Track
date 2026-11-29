// The three-column scrolling player.
import { parseSong } from './songformat.js';
import { transposeChord, transposeKey, voiceHands, keyPrefersFlats, isNoChord, LEVELS } from './theory.js';
import { arrange, STYLES, styleById } from './styles.js';
import { keyboardSVG } from './keyboard.js';
import * as engine from './engine.js';
import { playChord, click, unlockAudio } from './engine.js';
import { Band, BEATS, beatById, autoBeat, autoProduction } from './band.js';
import { startTutorial } from './tutorial.js';
import { store } from './store.js';
import { esc, toast, sheet, songById, addToSetSheet } from './app.js';

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.5" height="16" rx="1.2"/><rect x="14" y="4" width="4.5" height="16" rx="1.2"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6l-7 6 7 6M7 6v12"/></svg>',
  loop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  band: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l7 6-7 6M17 6v12"/></svg>',
};

let P = null; // current player state

export function closePlayer() {
  if (!P) return;
  stop();
  clearCountIn();
  window.removeEventListener('resize', P.onResize);
  document.removeEventListener('visibilitychange', P.onVis);
  document.removeEventListener('keydown', P.onKey);
  P = null;
}

export async function openPlayer(app, id, ctx) {
  closePlayer();
  const meta = songById(id);
  app.innerHTML = '<p class="empty">Loading…</p>';
  let song;
  try {
    const res = await fetch(`songs/${id}.txt`);
    if (!res.ok) throw new Error(res.status);
    song = parseSong(await res.text(), id);
  } catch {
    app.innerHTML = '<p class="empty">That song could not be loaded. <a href="#/">Back to songs</a></p>';
    return;
  }
  if (location.hash.split('?')[0] !== `#/song/${id}`) return; // navigated away while loading

  const saved = store.song(id);
  P = {
    id, song, meta, ctx,
    semis: saved.semis || 0,
    style: styleById(saved.style).id,
    level: LEVELS.some((l) => l.id === saved.level) ? saved.level : 1,
    tempo: saved.tempo || 100,
    beat: 0, playing: false, raf: 0, lastT: 0, current: -1,
    loop: null, wake: null, countTimers: [], lastSetTop: -1,
    beatSel: saved.beat || 'auto',
    prodSel: saved.production || 'auto',
    anchor: { time: 0, beat: 0 },
    bandPlayer: new Band(),
  };
  P.onResize = () => { measure(); applyBeat(); };
  P.onVis = () => { if (document.hidden && P.playing) pause(); };
  P.onKey = (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.code === 'ArrowLeft') backLine();
  };
  window.addEventListener('resize', P.onResize);
  document.addEventListener('visibilitychange', P.onVis);
  document.addEventListener('keydown', P.onKey);
  P.app = app;
  P.rows = arrange(song, P.style);
  render(app);
  if (!store.prefs.tutorialDone) setTimeout(() => P && P.id === id && runTutorial(), 700);
}

// ---------------------------------------------------------------------------
// Sound: engine prefs, band, transport clock

function bandPrefs() {
  return { on: true, chords: 'piano', bass: 'upright', vol: { chords: 0.8, bass: 0.8, drums: 0.7, master: 0.9 }, mute: {}, ...store.prefs.band };
}
function saveBandPrefs(patch) {
  const b = { ...bandPrefs(), ...patch };
  store.setPref('band', b);
  return b;
}
function applyEnginePrefs() {
  const b = bandPrefs();
  engine.setInstrument('chords', b.chords);
  engine.setInstrument('bass', b.bass);
  engine.setMix({ vol: b.vol, mute: b.mute });
}
applyEnginePrefs();

const effBeat = () => (P.beatSel === 'auto' ? autoBeat(P.style, P.song.meta) : P.beatSel);
const effProduction = () => (P.prodSel === 'auto' ? autoProduction(P.style, P.song.meta, effBeat()) : P.prodSel);

const clock = {
  bpm: () => bpm(),
  beatToTime: (b) => P.anchor.time + ((b - P.anchor.beat) * 60) / bpm(),
  timeToBeat: (t) => P.anchor.beat + ((t - P.anchor.time) * bpm()) / 60,
};

/** Re-anchor the transport at the current beat (after seek, loop wrap or tempo change). */
function retime() {
  if (!P) return;
  P.anchor = { time: engine.audioTime(), beat: P.beat };
  if (P.playing && bandPrefs().on) P.bandPlayer.resync();
}

function bandSong() {
  const rows = P.rows.map((r, i) => ({ start: r.start, beats: r.beats, chord: P.names[i] }));
  let lead = 0;
  for (const r of P.rows) { if (r.chord === 'N.C.') lead += r.beats; else break; }
  const bpb = P.song.meta.beatsPerBar || 4;
  return {
    rows, bpb, barOffset: lead % bpb, totalBeats: P.song.totalBeats,
    chordNotes: (i) => P.voicings[i] && P.voicings[i].rh.notes,
    loop: () => P.loop,
  };
}

function startBand() {
  const b = bandPrefs();
  if (!b.on || !P.playing) return;
  P.bandPlayer.beat = effBeat();
  P.bandPlayer.start(bandSong(), clock);
}

/** Download the recordings this song needs for the chosen instruments. */
async function preloadSound() {
  if (!P || !engine.ensure()) return;
  const chordNotes = new Set();
  for (const v of P.voicings) if (v) { v.rh.notes.forEach((n) => { chordNotes.add(n); chordNotes.add(n + 12); }); v.lh?.notes.forEach((n) => chordNotes.add(n)); }
  const bassNotes = [];
  for (let n = 28; n <= 52; n++) bassNotes.push(n);
  const name = engine.instrumentById(bandPrefs().chords).name;
  let shown = false;
  const progress = (d, total) => {
    if (total > 4 && d < total) { shown = true; setLoading(`Loading ${name} ${Math.round((d / total) * 100)}%`); }
  };
  const [a, b] = await Promise.all([
    engine.preload('chords', [...chordNotes], progress),
    bandPrefs().on ? engine.preload('bass', bassNotes) : Promise.resolve({ failed: 0 }),
  ]);
  if (shown || a.failed || b.failed) setLoading(a.failed || b.failed ? 'Some sounds could not load, using synth instead' : '', a.failed || b.failed ? 3000 : 0);
}
function setLoading(msg, hideAfter = 0) {
  const el = P?.root?.querySelector('.loading');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('hidden', !msg);
  clearTimeout(setLoading.t);
  if (msg && hideAfter) setLoading.t = setTimeout(() => el.classList.add('hidden'), hideAfter);
}

function toggleBand() {
  const on = !bandPrefs().on;
  saveBandPrefs({ on });
  P.root.querySelector('[data-band]').setAttribute('aria-pressed', on);
  updateSoundChip();
  engine.ensure();
  engine.applyProduction(effProduction());
  if (on) { preloadSound(); startBand(); toast(`Band on · ${beatById(effBeat()).name}`); }
  else { P.bandPlayer.stop(); toast('Band off'); }
}

function updateSoundChip() {
  const chip = P.root.querySelector('[data-sound]');
  if (!chip) return;
  const b = bandPrefs();
  chip.innerHTML = `${ICON.sound}<span>${b.on ? esc(beatById(effBeat()).name) : 'Band off'} · ${esc(engine.instrumentById(b.chords).name)}</span> ▾`;
}

function runTutorial() {
  if (!P) return;
  pause();
  startTutorial(P.root, () => store.setPref('tutorialDone', true));
}

// ---------------------------------------------------------------------------

const currentKey = () => transposeKey(P.song.meta.key, P.semis);
const bpm = () => Math.round(P.song.meta.bpm * P.tempo / 100);

function beatDots(n) {
  if (n > 8 || n !== Math.floor(n)) return `${n} beats`;
  return '•'.repeat(n);
}

function rowHTML(r, i) {
  let lyric;
  if (r.placeholder) lyric = `<div class="lyric placeholder">${esc(r.placeholder)}</div>`;
  else if (r.cont) lyric = `<div class="lyric cont"></div>`;
  else if (!r.lyric) lyric = `<div class="lyric instrumental">♪</div>`;
  else lyric = `<div class="lyric">${esc(r.lyric)}</div>`;
  return `<div class="row${r.cont ? ' cont-row' : ''}" data-i="${i}">${lyric}<div class="chord"></div><button class="kbd" type="button" aria-label="Play chord"></button></div>`;
}

function render(app) {
  const { song, ctx } = P;
  const set = ctx.set ? store.set(ctx.set) : null;
  P.set = set;
  let html = '';
  let lastSection = -1;
  P.rows.forEach((r, i) => {
    if (r.sectionIndex !== lastSection) {
      lastSection = r.sectionIndex;
      const hint = P.level >= 3 && styleById(P.style).lh ? `<small class="lh-hint">LH: ${esc(styleById(P.style).lh)}</small>` : '';
      html += `<div class="section-head" data-si="${r.sectionIndex}"><span>${esc(r.section)}${hint}</span><button class="loop-btn" data-loop="${r.sectionIndex}" aria-pressed="false">⟲ Loop</button></div>`;
    }
    html += rowHTML(r, i);
  });
  const nextId = set && set.songs[ctx.index + 1];
  const nextSong = nextId && songById(nextId);
  html += `<div class="endcard">✦ The End ✦<br>${nextSong
    ? `<a class="btn" href="#/song/${nextId}?set=${set.id}&i=${ctx.index + 1}">Next: ${esc(nextSong.title)} ▸</a>`
    : '<button class="btn" data-restart>Play again</button>'}</div>`;

  const fav = store.isFavorite(P.id);
  app.innerHTML = `<div class="player">
    <header class="p-head">
      <a class="hbtn" href="${set ? `#/set/${set.id}` : '#/'}" aria-label="Back">${ICON.back}</a>
      <div class="p-title"><h1>${esc(song.meta.title)}</h1><p>${set ? `${esc(set.name)} · ${ctx.index + 1} of ${set.songs.length} · ` : ''}${song.meta.time} · <span data-bpm></span> bpm${song.meta.license === 'placeholder' ? ' · lyrics pending' : ''}</p></div>
      <button class="hbtn" data-fav aria-pressed="${fav}" aria-label="Favorite" style="font-size:22px">${fav ? '★' : '☆'}</button>
      ${nextSong ? `<a class="hbtn" href="#/song/${nextId}?set=${set.id}&i=${ctx.index + 1}" aria-label="Next song in setlist">${ICON.next}</a>` : `<button class="hbtn" data-addset aria-label="Add to setlist">${ICON.plus}</button>`}
      <button class="hbtn" data-settings aria-label="Settings">${ICON.gear}</button>
    </header>
    <div class="toolbar">
      <button class="tchip" data-arr aria-label="Arrangement: style and hands">${ICON.band}<span>${esc(styleById(P.style).name)} · ${esc(LEVELS.find((l) => l.id === P.level).name)}</span> ▾</button>
      <button class="tchip" data-sound aria-label="Sound and band"></button>
    </div>
    <div class="colheads" aria-hidden="true"><span>Lyrics</span><span>Chord</span><span>${P.level >= 2 ? 'Hands' : 'Right hand'}</span></div>
    <div class="stage">
      <div class="scroller"><div class="rows"><div class="spacer-top"></div>${html}<div class="spacer-bottom"></div></div></div>
      <div class="now-band"></div>
      <div class="loading hidden" role="status"></div>
    </div>
    <footer class="p-foot">
      <div class="tempo-row"><span>Tempo</span><input type="range" min="50" max="150" step="5" value="${P.tempo}" aria-label="Tempo percent"><output></output></div>
      <div class="transport">
        <div class="key-ctl"><button data-semi="-1" aria-label="Transpose down">−</button><div class="key"><small>Key</small><span data-key></span></div><button data-semi="1" aria-label="Transpose up">+</button></div>
        <button class="round" data-prev aria-label="Back one line">${ICON.prev}</button>
        <button class="play" data-play aria-label="Play">${ICON.play}</button>
        <button class="round" data-loopcur aria-pressed="false" aria-label="Loop current section">${ICON.loop}</button>
        <button class="round" data-band aria-pressed="${bandPrefs().on}" aria-label="Backing band">${ICON.sound}</button>
      </div>
    </footer></div>`;

  const root = app.querySelector('.player');
  P.root = root;
  P.scroller = root.querySelector('.scroller');
  P.band = root.querySelector('.now-band');
  P.rowEls = [...root.querySelectorAll('.row')];
  P.playBtn = root.querySelector('[data-play]');

  updateChords();
  updateTempoLabel();
  updateSoundChip();
  bindEvents(root);
  engine.applyProduction(effProduction());
  if (engine.hasAudio()) preloadSound();
  measure();
  applyBeat(true);
  if (document.fonts?.ready) document.fonts.ready.then(() => { if (P) { measure(); applyBeat(true); } });
}

/** Fill chord names and keyboard diagrams for the current transposition. */
function updateChords() {
  const key = currentKey();
  const flats = keyPrefersFlats(key);
  const names = P.rows.map((r) => transposeChord(r.chord, P.semis, key));
  const voicings = voiceHands(names, { level: P.level, register: styleById(P.style).register });
  P.voicings = voicings;
  P.names = names;
  names.forEach((name, i) => {
    const row = P.rowEls[i];
    const same = i > 0 && names[i - 1] === name && P.rows[i - 1].sectionIndex === P.rows[i].sectionIndex;
    const ch = row.querySelector('.chord');
    ch.className = `chord${same ? ' same' : ''}${P.rows[i].cont ? ' cont' : ''}`;
    ch.innerHTML = `${esc(isNoChord(name) ? 'N.C.' : name)}<span class="beats">${beatDots(P.rows[i].beats)}</span>`
      + (isNoChord(name) ? '' : `<button class="row-play" type="button" data-rowplay="${i}" aria-label="Play ${esc(name)}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></button>`);
    const kb = row.querySelector('.kbd');
    const v = voicings[i];
    if (!v) { kb.className = 'kbd nc'; kb.innerHTML = '—'; kb.disabled = true; return; }
    kb.className = `kbd${v.lh ? ' two' : ''}`;
    kb.disabled = false;
    if (v.lh) {
      kb.innerHTML = `<span class="hand"><b>R</b>${keyboardSVG(v.rh, flats, 'R')}</span><span class="hand"><b>L</b>${keyboardSVG(v.lh, flats, 'L')}</span>`;
    } else {
      kb.innerHTML = keyboardSVG(v.rh, flats, 'R') + (v.bassName ? `<span class="lh">LH: ${esc(name.split('/')[1])}</span>` : '');
    }
  });
  P.root.querySelector('[data-key]').textContent = key;
}

function updateTempoLabel() {
  P.root.querySelector('.tempo-row output').textContent = `${P.tempo}% · ${bpm()}`;
  P.root.querySelector('[data-bpm]').textContent = bpm();
}

function measure() {
  const h = P.scroller.clientHeight;
  P.nowOffset = Math.round(h * 0.3);
  P.root.querySelector('.spacer-top').style.height = `${P.nowOffset}px`;
  P.root.querySelector('.spacer-bottom').style.height = `${Math.max(0, h - P.nowOffset - 80)}px`;
  P.tops = P.rowEls.map((el) => el.offsetTop);
  P.heights = P.rowEls.map((el) => el.offsetHeight);
  // Where each row "hands over" to the next (includes any section heading in between).
  P.nexts = P.tops.map((t, i) => (i + 1 < P.tops.length ? P.tops[i + 1] : t + P.heights[i]));
}

function rowAt(beat) {
  const rows = P.rows;
  let i = Math.max(0, Math.min(P.current, rows.length - 1));
  while (i > 0 && rows[i].start > beat) i--;
  while (i < rows.length - 1 && rows[i].start + rows[i].beats <= beat) i++;
  return i;
}

function yForBeat(beat) {
  const i = rowAt(beat);
  const r = P.rows[i];
  const frac = Math.min(1, Math.max(0, (beat - r.start) / r.beats));
  return P.tops[i] + frac * (P.nexts[i] - P.tops[i]) - P.nowOffset;
}

function beatForY(scrollTop) {
  const y = scrollTop + P.nowOffset;
  const rows = P.rows;
  for (let i = 0; i < rows.length; i++) {
    if (y < P.nexts[i] || i === rows.length - 1) {
      const frac = Math.min(1, Math.max(0, (y - P.tops[i]) / Math.max(1, P.nexts[i] - P.tops[i])));
      return rows[i].start + frac * rows[i].beats * 0.999;
    }
  }
  return 0;
}

function highlight(i) {
  if (i === P.current) return;
  P.rowEls.forEach((el, j) => {
    el.classList.toggle('now', j === i);
    el.classList.toggle('past', j < i);
  });
  P.current = i;
  P.band.style.top = `${P.nowOffset}px`;
  P.band.style.height = `${P.heights[i]}px`;
  // Keep the footer loop button in sync with the section we're in.
  const si = P.rows[i].sectionIndex;
  P.root.querySelector('[data-loopcur]').setAttribute('aria-pressed', P.loop ? 'true' : 'false');
  P.currentSection = si;
}

function applyBeat(force) {
  if (force) P.current = -1;
  const top = Math.round(yForBeat(P.beat));
  P.lastSetTop = top;
  P.scroller.scrollTop = top;
  highlight(rowAt(P.beat));
}

// ---------------------------------------------------------------------------
// Transport

function frame(t) {
  if (!P || !P.playing) return;
  P.beat = clock.timeToBeat(engine.audioTime());
  if (P.loop && P.beat >= P.loop.end) {
    P.beat = P.loop.start + (P.beat - P.loop.end);
    retime();
  }
  if (P.beat >= P.song.totalBeats) {
    P.beat = P.song.totalBeats - 0.001;
    applyBeat();
    pause();
    P.scroller.scrollTo({ top: P.scroller.scrollHeight, behavior: 'smooth' });
    P.atEnd = true;
    P.ignoreScrollUntil = performance.now() + 1200;
    return;
  }
  applyBeat();
  P.raf = requestAnimationFrame(frame);
}

function clearCountIn() {
  if (!P) return;
  P.countTimers.forEach(clearTimeout);
  P.countTimers = [];
  document.querySelectorAll('.countin').forEach((e) => e.remove());
  P.counting = false;
}

function play() {
  unlockAudio();
  if (P.atEnd) { P.beat = P.loop ? P.loop.start : 0; P.atEnd = false; applyBeat(true); }
  setPlayIcon(true);
  engine.applyProduction(effProduction());
  preloadSound();
  const begin = () => {
    clearCountIn();
    P.playing = true;
    P.anchor = { time: engine.audioTime(), beat: P.beat };
    startBand();
    P.raf = requestAnimationFrame(frame);
    requestWake();
  };
  if (!store.prefs.countIn) return begin();
  P.counting = true;
  const n = Math.min(P.song.meta.beatsPerBar, 6) || 4;
  const ms = 60000 / bpm();
  const overlay = document.createElement('div');
  overlay.className = 'countin';
  document.body.appendChild(overlay);
  for (let k = 0; k < n; k++) {
    P.countTimers.push(setTimeout(() => {
      overlay.innerHTML = `<span>${k + 1}</span>`;
      if (store.prefs.click) click(k === 0);
    }, k * ms));
  }
  P.countTimers.push(setTimeout(begin, n * ms));
}

function pause() {
  if (!P) return;
  clearCountIn();
  P.playing = false;
  cancelAnimationFrame(P.raf);
  P.bandPlayer.stop();
  setPlayIcon(false);
  releaseWake();
}
const stop = pause;

function togglePlay() {
  if (P.playing || P.counting) pause(); else play();
}

function setPlayIcon(on) {
  P.playBtn.innerHTML = on ? ICON.pause : ICON.play;
  P.playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
}

function seek(beat) {
  P.beat = Math.max(0, beat);
  P.atEnd = false;
  if (P.loop && (P.beat < P.loop.start || P.beat >= P.loop.end)) setLoop(null);
  applyBeat();
  retime();
}

function backLine() {
  const i = rowAt(P.beat);
  const r = P.rows[i];
  const into = P.beat - r.start;
  const target = into > 0.75 || i === 0 ? r.start : P.rows[i - 1].start;
  P.beat = target;
  P.atEnd = false;
  applyBeat();
  retime();
}

function setLoop(si) {
  P.root.querySelectorAll('.loop-btn').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.loop === si)));
  P.root.querySelectorAll('.section-head').forEach((h) => h.classList.toggle('looping', +h.dataset.si === si));
  if (si === null || si === undefined) {
    P.loop = null;
  } else {
    const rows = P.rows.filter((r) => r.sectionIndex === si);
    P.loop = { si, start: rows[0].start, end: rows[rows.length - 1].start + rows[rows.length - 1].beats };
    if (P.beat < P.loop.start || P.beat >= P.loop.end) { P.beat = P.loop.start; P.atEnd = false; applyBeat(); retime(); }
    toast(`Looping ${P.song.sections[si].name}`);
  }
  P.root.querySelector('[data-loopcur]').setAttribute('aria-pressed', P.loop ? 'true' : 'false');
}

async function requestWake() {
  try {
    if ('wakeLock' in navigator && !P.wake) {
      P.wake = await navigator.wakeLock.request('screen');
      P.wake.addEventListener('release', () => { if (P) P.wake = null; });
    }
  } catch { /* not supported or denied: fine */ }
}
function releaseWake() {
  try { P.wake?.release(); } catch { /* ignore */ }
  P.wake = null;
}

function transpose(d) {
  let s = P.semis + d;
  if (s > 6) s -= 12;
  if (s < -5) s += 12;
  P.semis = s;
  store.setSong(P.id, { semis: s, key: s ? currentKey() : undefined });
  updateChords();
  measure();
  applyBeat(true);
  retime();
  if (engine.hasAudio()) preloadSound();
}

function arrangementSheet() {
  const styles = STYLES.map((st) => `<button class="style-opt" data-style="${st.id}" aria-pressed="${st.id === P.style}"><strong>${esc(st.name)}</strong><small>${esc(st.blurb)}</small></button>`).join('');
  const levels = LEVELS.map((l) => `<button class="level-opt" data-level="${l.id}" aria-pressed="${l.id === P.level}"><strong>${l.id}</strong><span>${esc(l.name)}</span></button>`).join('');
  sheet(`<h2>Arrangement</h2>
    <p class="sheet-label">Hands</p><div class="level-grid">${levels}</div>
    <p class="sheet-note" data-level-blurb>${esc(LEVELS.find((l) => l.id === P.level).blurb)}</p>
    <p class="sheet-label">Style</p><div class="style-grid">${styles}</div>
    <p class="sheet-note">Styles rewrite the chords automatically from each chord's role in the key. Saved for this song on this device.</p>`, (el, close) => {
    el.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => { close(); setArrangement(P.style, +b.dataset.level); }));
    el.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', () => { close(); setArrangement(b.dataset.style, P.level); }));
  });
}

function setArrangement(style, level) {
  const wasPlaying = P.playing;
  pause();
  P.style = style;
  P.level = level;
  store.setSong(P.id, { style, level });
  P.rows = arrange(P.song, style);
  P.loop = null;
  P.current = -1;
  render(P.app);
  toast(`${styleById(style).name} · ${LEVELS.find((l) => l.id === level).name}`);
  if (wasPlaying) play();
}

function options(list, selected, groupKey) {
  let html = '';
  let group = null;
  for (const it of list) {
    if (groupKey && it[groupKey] !== group) {
      if (group !== null) html += '</optgroup>';
      group = it[groupKey];
      html += `<optgroup label="${esc(group)}">`;
    }
    html += `<option value="${it.id}"${it.id === selected ? ' selected' : ''}>${esc(it.name)}</option>`;
  }
  return html + (group !== null ? '</optgroup>' : '');
}

function soundSheet() {
  const b = bandPrefs();
  const autoB = beatById(autoBeat(P.style, P.song.meta)).name;
  const autoP = engine.productionById(autoProduction(P.style, P.song.meta, effBeat())).name;
  const slider = (part, label) => `<div class="mix-row"><button class="mute" data-mute="${part}" aria-pressed="${!!b.mute[part]}" aria-label="Mute ${label}">${b.mute[part] ? '🔇' : '🔊'}</button>
    <label for="vol-${part}">${label}</label><input id="vol-${part}" type="range" min="0" max="1" step="0.05" value="${b.vol[part]}" data-vol="${part}"></div>`;
  sheet(`<h2>Sound &amp; band</h2>
    <label class="opt"><span>Play along with the band<br><small>Drums, bass and chords follow the scroll</small></span><input type="checkbox" class="switch" data-bandon ${b.on ? 'checked' : ''}></label>
    <div class="field"><label for="sel-chords">Chord instrument</label><select id="sel-chords" data-inst="chords">${options(engine.INSTRUMENTS, b.chords, 'group')}</select></div>
    <div class="field"><label for="sel-bass">Bass instrument</label><select id="sel-bass" data-inst="bass">${options(engine.BASS_INSTRUMENTS, b.bass)}</select></div>
    <div class="field"><label for="sel-beat">Beat</label><select id="sel-beat" data-beat><option value="auto">Auto: ${esc(autoB)}</option>${options(BEATS, P.beatSel, 'group')}</select></div>
    <div class="field"><label for="sel-prod">Production sound</label><select id="sel-prod" data-prod><option value="auto">Auto: ${esc(autoP)}</option>${options(engine.PRODUCTIONS, P.prodSel)}</select>
      <small class="field-note" data-prodnote>${esc(engine.productionById(effProduction()).blurb)}</small></div>
    <p class="sheet-label">Mixer</p>
    ${slider('chords', 'Chords')}${slider('bass', 'Bass')}${slider('drums', 'Drums')}${slider('master', 'Master')}
    <button class="btn ghost-dark" data-preview>▶ Test sound</button>
    <p class="sheet-note">No sound? Turn the volume up. On iPhone, also check the silent switch on the side; Yule-Track asks to play through it, but older iOS versions may still mute.</p>
    <p class="sheet-note">Beat and production are saved for this song; instruments and mixer apply to every song. Mute “Chords” to play the chords yourself over bass and drums.</p>`, (el) => {
    engine.ensure();
    const refresh = () => { updateSoundChip(); if (P.playing && bandPrefs().on) { P.bandPlayer.beat = effBeat(); } };
    el.querySelector('[data-bandon]').addEventListener('change', (e) => { if (e.target.checked !== bandPrefs().on) toggleBand(); });
    el.querySelectorAll('[data-inst]').forEach((s) => s.addEventListener('change', () => {
      saveBandPrefs({ [s.dataset.inst]: s.value });
      engine.setInstrument(s.dataset.inst, s.value);
      preloadSound().then(() => s.dataset.inst === 'chords' && previewChord());
      refresh();
    }));
    el.querySelector('[data-beat]').addEventListener('change', (e) => {
      P.beatSel = e.target.value;
      store.setSong(P.id, { beat: P.beatSel });
      refresh();
      if (P.prodSel === 'auto') engine.applyProduction(effProduction());
    });
    el.querySelector('[data-prod]').addEventListener('change', (e) => {
      P.prodSel = e.target.value;
      store.setSong(P.id, { production: P.prodSel });
      engine.applyProduction(effProduction());
      el.querySelector('[data-prodnote]').textContent = engine.productionById(effProduction()).blurb;
      previewChord();
    });
    el.querySelectorAll('[data-vol]').forEach((r) => r.addEventListener('input', () => {
      const vol = { ...bandPrefs().vol, [r.dataset.vol]: +r.value };
      saveBandPrefs({ vol });
      engine.setMix({ vol });
    }));
    el.querySelectorAll('[data-mute]').forEach((m) => m.addEventListener('click', () => {
      const mute = { ...bandPrefs().mute, [m.dataset.mute]: !bandPrefs().mute[m.dataset.mute] };
      saveBandPrefs({ mute });
      engine.setMix({ mute });
      m.setAttribute('aria-pressed', !!mute[m.dataset.mute]);
      m.textContent = mute[m.dataset.mute] ? '🔇' : '🔊';
    }));
    el.querySelector('[data-preview]').addEventListener('click', previewChord);
  });
}

/** Play one row's chord, held for as long as it lasts at the current tempo. */
function playRow(i, btn) {
  const v = P.voicings[i];
  if (!v) return;
  const secs = Math.min(4, Math.max(0.9, (P.rows[i].beats * 60) / bpm()));
  playChord(v.rh.notes, v.lh ? v.lh.notes : [], secs);
  btn.classList.add('on');
  P.rowEls[i].querySelector('.kbd')?.classList.add('playing');
  setTimeout(() => { btn.classList.remove('on'); P.rowEls[i]?.querySelector('.kbd')?.classList.remove('playing'); }, secs * 1000);
}

function previewChord() {
  const v = P.voicings[Math.max(0, P.current)] || P.voicings.find(Boolean);
  if (v) playChord(v.rh.notes, v.lh ? v.lh.notes : []);
}

function settingsSheet() {
  const p = store.prefs;
  const m = P.song.meta;
  sheet(`<h2>Settings</h2>
    <label class="opt"><span>Count-in before playing<br><small>One bar of numbers</small></span><input type="checkbox" class="switch" data-pref="countIn" ${p.countIn ? 'checked' : ''}></label>
    <label class="opt"><span>Count-in click sound</span><input type="checkbox" class="switch" data-pref="click" ${p.click ? 'checked' : ''}></label>
    <button class="opt" data-act="sound"><span>Sound, instruments &amp; band</span><small>›</small></button>
    <button class="opt" data-act="tutorial"><span>Show the walkthrough again</span><small>?</small></button>
    <button class="opt" data-act="addset"><span>Add to a setlist</span><small>＋</small></button>
    <button class="opt" data-act="restart"><span>Restart from the top</span><small>↺</small></button>
    <button class="opt" data-act="reset"><span>Reset key &amp; tempo</span><small>${esc(m.key)} · ${m.bpm} bpm</small></button>
    <p class="sheet-note"><strong>About this arrangement.</strong> ${esc(m.credit || '')}<br>
    ${m.license === 'placeholder' ? 'Lyrics for this song are still under copyright, so only the chords and song structure are shown. Each dashed box marks where a lyric line goes once licensed.' : 'Lyrics are in the public domain. Chord arrangement written for Yule-Track.'}
    Tap any keyboard to hear the chord. Finger numbers: 1 = thumb … 5 = little finger, on either hand.</p>
    <p class="sheet-note">Instrument recordings: tonejs-instruments and FluidR3 GM via soundfont-for-samplers (both MIT), loaded from jsDelivr. Drums and some instruments are synthesized.</p>`, (el, close) => {
    el.querySelectorAll('[data-pref]').forEach((c) => c.addEventListener('change', () => store.setPref(c.dataset.pref, c.checked)));
    el.querySelector('[data-act=sound]').addEventListener('click', () => { close(); soundSheet(); });
    el.querySelector('[data-act=tutorial]').addEventListener('click', () => { close(); runTutorial(); });
    el.querySelector('[data-act=addset]').addEventListener('click', () => { close(); addToSetSheet(P.id); });
    el.querySelector('[data-act=restart]').addEventListener('click', () => { close(); pause(); setLoop(null); seek(0); });
    el.querySelector('[data-act=reset]').addEventListener('click', () => {
      close();
      P.tempo = 100;
      P.root.querySelector('.tempo-row input').value = 100;
      store.setSong(P.id, { tempo: 100 });
      updateTempoLabel();
      transpose(-P.semis);
    });
  });
}

function bindEvents(root) {
  P.playBtn.addEventListener('click', togglePlay);
  root.querySelector('[data-prev]').addEventListener('click', backLine);
  root.querySelector('[data-loopcur]').addEventListener('click', () => setLoop(P.loop ? null : P.rows[rowAt(P.beat)].sectionIndex));
  root.querySelectorAll('[data-semi]').forEach((b) => b.addEventListener('click', () => transpose(+b.dataset.semi)));
  root.querySelector('[data-settings]').addEventListener('click', settingsSheet);
  root.querySelectorAll('[data-arr]').forEach((b) => b.addEventListener('click', arrangementSheet));
  root.querySelector('[data-addset]')?.addEventListener('click', () => addToSetSheet(P.id));
  root.querySelector('[data-sound]').addEventListener('click', soundSheet);
  root.querySelector('[data-band]').addEventListener('click', toggleBand);
  root.querySelector('[data-fav]').addEventListener('click', (e) => {
    const on = store.toggleFavorite(P.id);
    e.currentTarget.setAttribute('aria-pressed', on);
    e.currentTarget.textContent = on ? '★' : '☆';
    toast(on ? 'Added to favorites' : 'Removed from favorites');
  });
  const range = root.querySelector('.tempo-row input');
  range.addEventListener('input', () => {
    if (P.playing) P.beat = clock.timeToBeat(engine.audioTime());
    P.tempo = +range.value;
    store.setSong(P.id, { tempo: P.tempo });
    updateTempoLabel();
    retime();
  });

  P.scroller.addEventListener('click', (e) => {
    const rp = e.target.closest('[data-rowplay]');
    if (rp) { playRow(+rp.dataset.rowplay, rp); return; }
    const kb = e.target.closest('.kbd');
    if (kb && !kb.disabled) {
      const i = +kb.closest('.row').dataset.i;
      const v = P.voicings[i];
      if (v) {
        playChord(v.rh.notes, v.lh ? v.lh.notes : []);
        kb.classList.add('playing');
        setTimeout(() => kb.classList.remove('playing'), 450);
      }
      return;
    }
    const loopBtn = e.target.closest('[data-loop]');
    if (loopBtn) {
      const si = +loopBtn.dataset.loop;
      setLoop(P.loop && P.loop.si === si ? null : si);
      return;
    }
    if (e.target.closest('[data-restart]')) { setLoop(null); seek(0); play(); return; }
    if (P.playing || P.counting) { pause(); return; }
    const row = e.target.closest('.row');
    if (row) seek(P.rows[+row.dataset.i].start);
  });

  // Dragging the page while playing pauses; while paused, scrolling scrubs.
  P.scroller.addEventListener('scroll', () => {
    if (Math.abs(P.scroller.scrollTop - P.lastSetTop) < 3) return;
    if (P.ignoreScrollUntil && performance.now() < P.ignoreScrollUntil) return;
    if (P.playing) pause();
    if (P.counting) return;
    P.beat = beatForY(P.scroller.scrollTop);
    P.atEnd = false;
    highlight(rowAt(P.beat));
  }, { passive: true });
}
