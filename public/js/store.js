// Per-device storage (favorites, setlists, per-song key & tempo, preferences).
const KEY = 'yuletrack:v1';
const defaults = () => ({ favorites: [], sets: [], songs: {}, prefs: { countIn: true, click: true } });

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const s = { ...defaults(), ...JSON.parse(raw) };
    s.prefs = { ...defaults().prefs, ...s.prefs };
    return s;
  } catch {
    return defaults();
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
}

export const store = {
  get prefs() { return state.prefs; },
  setPref(k, v) { state.prefs[k] = v; save(); },

  isFavorite: (id) => state.favorites.includes(id),
  toggleFavorite(id) {
    state.favorites = state.favorites.includes(id) ? state.favorites.filter((f) => f !== id) : [...state.favorites, id];
    save();
    return state.favorites.includes(id);
  },

  song: (id) => state.songs[id] || {},
  setSong(id, patch) { state.songs[id] = { ...state.songs[id], ...patch }; save(); },

  get sets() { return state.sets; },
  set: (sid) => state.sets.find((s) => s.id === sid),
  createSet(name) {
    const s = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim() || 'My setlist', songs: [] };
    state.sets.push(s); save(); return s;
  },
  deleteSet(sid) { state.sets = state.sets.filter((s) => s.id !== sid); save(); },
  renameSet(sid, name) { const s = this.set(sid); if (s) { s.name = name; save(); } },
  addToSet(sid, songId) { const s = this.set(sid); if (s) { s.songs.push(songId); save(); } },
  removeFromSet(sid, i) { const s = this.set(sid); if (s) { s.songs.splice(i, 1); save(); } },
  moveInSet(sid, i, d) {
    const s = this.set(sid); const j = i + d;
    if (!s || j < 0 || j >= s.songs.length) return;
    [s.songs[i], s.songs[j]] = [s.songs[j], s.songs[i]]; save();
  },
};
