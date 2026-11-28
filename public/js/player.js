// The three-column scrolling player.
import { parseSong } from './songformat.js';
import { transposeChord, transposeKey, voiceHands, keyPrefersFlats, isNoChord, LEVELS } from './theory.js';
import { arrange, STYLES, styleById } from './styles.js';
import { keyboardSVG } from './keyboard.js';
import { playChord, click, unlockAudio } from './audio.js';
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
  return `<div class="row" data-i="${i}">${lyric}<div class="chord"></div><button class="kbd" type="button" aria-label="Play chord"></button></div>`;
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
      <button class="hbtn" data-addset aria-label="Add to setlist">${ICON.plus}</button>
      <button class="hbtn" data-settings aria-label="Settings">${ICON.gear}</button>
    </header>
    <div class="colheads"><span>Lyrics</span><button data-arr class="arr-btn">${esc(styleById(P.style).name)} · ${esc(LEVELS.find((l) => l.id === P.level).name)} ▾</button></div>
    <div class="stage">
      <div class="scroller"><div class="rows"><div class="spacer-top"></div>${html}<div class="spacer-bottom"></div></div></div>
      <div class="now-band"></div>
    </div>
    <footer class="p-foot">
      <div class="tempo-row"><span>Tempo</span><input type="range" min="50" max="150" step="5" value="${P.tempo}" aria-label="Tempo percent"><output></output></div>
      <div class="transport">
        <div class="key-ctl"><button data-semi="-1" aria-label="Transpose down">−</button><div class="key"><small>Key</small><span data-key></span></div><button data-semi="1" aria-label="Transpose up">+</button></div>
        <button class="round" data-prev aria-label="Back one line">${ICON.prev}</button>
        <button class="play" data-play aria-label="Play">${ICON.play}</button>
        <button class="round" data-loopcur aria-pressed="false" aria-label="Loop current section">${ICON.loop}</button>
        ${nextSong ? `<a class="round" href="#/song/${nextId}?set=${set.id}&i=${ctx.index + 1}" aria-label="Next song">${ICON.next}</a>` : ''}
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
  bindEvents(root);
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
  names.forEach((name, i) => {
    const row = P.rowEls[i];
    const same = i > 0 && names[i - 1] === name && P.rows[i - 1].sectionIndex === P.rows[i].sectionIndex;
    const ch = row.querySelector('.chord');
    ch.className = `chord${same ? ' same' : ''}${P.rows[i].cont ? ' cont' : ''}`;
    ch.innerHTML = `${esc(isNoChord(name) ? 'N.C.' : name)}<span class="beats">${beatDots(P.rows[i].beats)}</span>`;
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
  const dt = Math.min(0.1, (t - P.lastT) / 1000);
  P.lastT = t;
  P.beat += dt * bpm() / 60;
  if (P.loop && P.beat >= P.loop.end) P.beat = P.loop.start + (P.beat - P.loop.end);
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
  const begin = () => {
    clearCountIn();
    P.playing = true;
    P.lastT = performance.now();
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
}

function backLine() {
  const i = rowAt(P.beat);
  const r = P.rows[i];
  const into = P.beat - r.start;
  const target = into > 0.75 || i === 0 ? r.start : P.rows[i - 1].start;
  P.beat = target;
  P.atEnd = false;
  applyBeat();
}

function setLoop(si) {
  P.root.querySelectorAll('.loop-btn').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.loop === si)));
  P.root.querySelectorAll('.section-head').forEach((h) => h.classList.toggle('looping', +h.dataset.si === si));
  if (si === null || si === undefined) {
    P.loop = null;
  } else {
    const rows = P.rows.filter((r) => r.sectionIndex === si);
    P.loop = { si, start: rows[0].start, end: rows[rows.length - 1].start + rows[rows.length - 1].beats };
    if (P.beat < P.loop.start || P.beat >= P.loop.end) { P.beat = P.loop.start; P.atEnd = false; applyBeat(); }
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

function settingsSheet() {
  const p = store.prefs;
  const m = P.song.meta;
  sheet(`<h2>Settings</h2>
    <label class="opt"><span>Count-in before playing<br><small>One bar of numbers</small></span><input type="checkbox" class="switch" data-pref="countIn" ${p.countIn ? 'checked' : ''}></label>
    <label class="opt"><span>Count-in click sound</span><input type="checkbox" class="switch" data-pref="click" ${p.click ? 'checked' : ''}></label>
    <button class="opt" data-act="restart"><span>Restart from the top</span><small>↺</small></button>
    <button class="opt" data-act="reset"><span>Reset key &amp; tempo</span><small>${esc(m.key)} · ${m.bpm} bpm</small></button>
    <p class="sheet-note"><strong>About this arrangement.</strong> ${esc(m.credit || '')}<br>
    ${m.license === 'placeholder' ? 'Lyrics for this song are still under copyright, so only the chords and song structure are shown. Each dashed box marks where a lyric line goes once licensed.' : 'Lyrics are in the public domain. Chord arrangement written for Yule-Track.'}
    Tap any keyboard to hear the chord. Numbers are right-hand fingers (1 = thumb).</p>`, (el, close) => {
    el.querySelectorAll('[data-pref]').forEach((c) => c.addEventListener('change', () => store.setPref(c.dataset.pref, c.checked)));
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
  root.querySelector('[data-addset]').addEventListener('click', () => addToSetSheet(P.id));
  root.querySelector('[data-fav]').addEventListener('click', (e) => {
    const on = store.toggleFavorite(P.id);
    e.currentTarget.setAttribute('aria-pressed', on);
    e.currentTarget.textContent = on ? '★' : '☆';
    toast(on ? 'Added to favorites' : 'Removed from favorites');
  });
  const range = root.querySelector('.tempo-row input');
  range.addEventListener('input', () => {
    P.tempo = +range.value;
    store.setSong(P.id, { tempo: P.tempo });
    updateTempoLabel();
  });

  P.scroller.addEventListener('click', (e) => {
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
