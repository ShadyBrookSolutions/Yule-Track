// Router, song library and setlists.
import { store } from './store.js';
import { openPlayer, closePlayer } from './player.js';
import { unlockAudio } from './engine.js';

// Unlock audio on the first touch/click anywhere (iOS and Chrome autoplay rules).
const unlockOnce = () => {
  if (unlockAudio()) ['pointerdown', 'touchend', 'click', 'keydown'].forEach((t) => document.removeEventListener(t, unlockOnce, true));
};
['pointerdown', 'touchend', 'click', 'keydown'].forEach((t) => document.addEventListener(t, unlockOnce, true));

const app = document.getElementById('app');
let catalog = [];
const filters = { q: '', level: 'all', category: 'all', favorites: false };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

export function sheet(html, onMount) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  document.body.appendChild(wrap);
  onMount?.(wrap.querySelector('.sheet'), close);
  return close;
}

export const songById = (id) => catalog.find((s) => s.id === id);

/** Bottom sheet that adds a song to an existing or new setlist. */
export function addToSetSheet(songId) {
  const song = songById(songId);
  const list = store.sets.map((s) => `<button class="opt" data-sid="${s.id}"><span>${esc(s.name)}</span><small>${s.songs.length} songs</small></button>`).join('');
  sheet(`<h2>Add to setlist</h2>
    <form class="set-new"><input name="name" placeholder="New setlist name" aria-label="New setlist name" maxlength="60"><button class="btn">Create</button></form>
    ${list || '<p class="sheet-note">No setlists yet. Create one above.</p>'}`, (el, close) => {
    el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const s = store.createSet(e.target.name.value);
      store.addToSet(s.id, songId);
      close(); toast(`Added to “${s.name}”`);
    });
    el.querySelectorAll('[data-sid]').forEach((b) => b.addEventListener('click', () => {
      store.addToSet(b.dataset.sid, songId);
      close(); toast(`${song ? song.title : 'Song'} added`);
    }));
  });
}

function topbar(active) {
  return `<header class="topbar"><h1 class="brand">Yule<span>·</span>Track</h1>
    <nav class="tabs"><a href="#/" class="${active === 'songs' ? 'active' : ''}">Songs</a><a href="#/sets" class="${active === 'sets' ? 'active' : ''}">Setlists</a></nav></header>`;
}

function songItem(s, extra = '') {
  const fav = store.isFavorite(s.id);
  const t = store.song(s.id);
  return `<li class="song-item"><a href="#/song/${s.id}${extra}"><span class="rank">${s.rank}</span><span>
      <div class="song-title">${esc(s.title)}</div>
      <div class="song-meta"><span class="pill ${s.difficulty}">${s.difficulty}</span>
        <span>Key ${esc(t.key || s.key)}</span><span>· ${s.chords.length} chords</span><span>· ${s.category}</span>
        ${s.license === 'placeholder' ? '<span class="pill pending">lyrics pending</span>' : ''}</div></span></a>
    <button class="star" data-fav="${s.id}" aria-pressed="${fav}" aria-label="Favorite ${esc(s.title)}">${fav ? '★' : '☆'}</button></li>`;
}

function filtered() {
  const q = filters.q.trim().toLowerCase();
  return catalog.filter((s) =>
    (!q || s.title.toLowerCase().includes(q) || s.aka.toLowerCase().includes(q)) &&
    (filters.level === 'all' || s.difficulty === filters.level) &&
    (filters.category === 'all' || s.category === filters.category) &&
    (!filters.favorites || store.isFavorite(s.id)));
}

function chip(group, value, label) {
  const on = group === 'favorites' ? filters.favorites : filters[group] === value;
  return `<button class="chip" data-group="${group}" data-value="${value}" aria-pressed="${on}">${label}</button>`;
}

function renderLibrary() {
  app.innerHTML = `${topbar('songs')}<main class="library">
    <input class="search" type="search" placeholder="Search 100 Christmas songs" aria-label="Search songs" value="${esc(filters.q)}">
    <div class="filters">${chip('favorites', 'on', '★ Favorites')}${chip('level', 'easy', 'Easy')}${chip('level', 'medium', 'Medium')}${chip('level', 'hard', 'Hard')}${chip('category', 'sacred', 'Sacred')}${chip('category', 'secular', 'Secular')}</div>
    <div class="count"></div><ul class="song-list"></ul></main>`;
  const listEl = app.querySelector('.song-list');
  const countEl = app.querySelector('.count');
  const draw = () => {
    const items = filtered();
    countEl.textContent = `${items.length} song${items.length === 1 ? '' : 's'}`;
    listEl.innerHTML = items.length ? items.map((s) => songItem(s)).join('') : `<li class="empty">${filters.favorites ? 'Tap ☆ on a song to add favorites.' : 'No songs match.'}</li>`;
  };
  app.querySelector('.search').addEventListener('input', (e) => { filters.q = e.target.value; draw(); });
  app.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
    const g = c.dataset.group;
    // Every chip is a toggle: tap again to clear that filter.
    if (g === 'favorites') filters.favorites = !filters.favorites;
    else filters[g] = filters[g] === c.dataset.value ? 'all' : c.dataset.value;
    app.querySelectorAll(`.chip[data-group="${g}"]`).forEach((o) => o.setAttribute('aria-pressed', g === 'favorites' ? filters.favorites : o.dataset.value === filters[g]));
    draw();
  }));
  listEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav]');
    if (!b) return;
    e.preventDefault();
    const on = store.toggleFavorite(b.dataset.fav);
    b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆';
    if (filters.favorites) draw();
  });
  draw();
}

function renderSets() {
  const cards = store.sets.map((s) => `<li class="set-card"><a href="#/set/${s.id}"><h3>${esc(s.name)}</h3><p>${s.songs.length} song${s.songs.length === 1 ? '' : 's'}</p></a>
    ${s.songs.length ? `<a class="btn small" href="#/song/${s.songs[0]}?set=${s.id}&i=0" style="flex:none">▶ Play</a>` : ''}</li>`).join('');
  app.innerHTML = `${topbar('sets')}<main class="library">
    <form class="set-new"><input name="name" placeholder="New setlist (e.g. Christmas Eve service)" aria-label="New setlist name" maxlength="60"><button class="btn">Create</button></form>
    <ul class="song-list">${cards || '<li class="empty">Build a setlist for a party or a service.<br>Songs play one after another.</li>'}</ul></main>`;
  app.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const s = store.createSet(e.target.name.value);
    location.hash = `#/set/${s.id}`;
  });
}

function renderSet(sid) {
  const set = store.set(sid);
  if (!set) { location.hash = '#/sets'; return; }
  const rows = set.songs.map((id, i) => {
    const s = songById(id);
    return `<li class="set-row"><span class="rank">${i + 1}</span><a href="#/song/${id}?set=${sid}&i=${i}" style="text-decoration:none"><div class="song-title">${esc(s ? s.title : id)}</div>
      <div class="song-meta">${s ? `Key ${esc(store.song(id).key || s.key)} · ${s.difficulty}` : ''}</div></a>
      <span class="ctrls"><button class="icon-btn" data-mv="${i}" data-d="-1" aria-label="Move up">↑</button><button class="icon-btn" data-mv="${i}" data-d="1" aria-label="Move down">↓</button><button class="icon-btn" data-rm="${i}" aria-label="Remove">✕</button></span></li>`;
  }).join('');
  app.innerHTML = `${topbar('sets')}<main class="library">
    <div class="set-head"><a class="icon-btn" href="#/sets" aria-label="Back" style="display:grid;place-items:center;text-decoration:none">‹</a><h2>${esc(set.name)}</h2>
      ${set.songs.length ? `<a class="btn small" href="#/song/${set.songs[0]}?set=${sid}&i=0">▶ Play all</a>` : ''}</div>
    <ul class="song-list">${rows || '<li class="empty">Open any song and tap the ＋ button to add it here.</li>'}</ul>
    <div style="display:flex;gap:8px;margin-top:18px"><a class="btn ghost small" href="#/">＋ Add songs</a><button class="btn ghost small" data-rename>Rename</button><button class="btn ghost small" data-delete>Delete setlist</button></div></main>`;
  app.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => { store.moveInSet(sid, +b.dataset.mv, +b.dataset.d); renderSet(sid); }));
  app.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { store.removeFromSet(sid, +b.dataset.rm); renderSet(sid); }));
  app.querySelector('[data-rename]').addEventListener('click', () => {
    const n = prompt('Setlist name', set.name);
    if (n && n.trim()) { store.renameSet(sid, n.trim()); renderSet(sid); }
  });
  app.querySelector('[data-delete]').addEventListener('click', () => {
    if (confirm(`Delete “${set.name}”?`)) { store.deleteSet(sid); location.hash = '#/sets'; }
  });
}

function route() {
  const [path, query = ''] = location.hash.replace(/^#/, '').split('?');
  const params = new URLSearchParams(query);
  const parts = path.split('/').filter(Boolean);
  if (parts[0] !== 'song') closePlayer();
  if (parts[0] === 'song' && parts[1]) {
    openPlayer(app, parts[1], { set: params.get('set'), index: Number(params.get('i') || 0) });
  } else if (parts[0] === 'sets') {
    renderSets();
  } else if (parts[0] === 'set' && parts[1]) {
    renderSet(parts[1]);
  } else {
    renderLibrary();
  }
  if (parts[0] !== 'song') window.scrollTo(0, 0);
}

async function start() {
  try {
    const res = await fetch('songs/catalog.json', { cache: 'no-cache' });
    catalog = await res.json();
  } catch {
    app.innerHTML = '<p class="empty">Could not load the song list. Check your connection and reload.</p>';
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}
start();
