// Tiny Web Audio piano-ish synth for tap-to-hear chords and the count-in click.
let ctx = null;
let master = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -18;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function pianoNote(midi, when, gain = 0.22, dur = 2.4) {
  const out = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(5200, freq(midi) * 7), when);
  lp.frequency.exponentialRampToValueAtTime(Math.max(500, freq(midi) * 2), when + dur);
  out.gain.setValueAtTime(0.0001, when);
  out.gain.exponentialRampToValueAtTime(gain, when + 0.006);
  out.gain.exponentialRampToValueAtTime(gain * 0.35, when + 0.35);
  out.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  lp.connect(out);
  out.connect(master);
  // Fundamental plus a few slightly detuned partials for a warm, bell-free tone.
  [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12], [1.002, 'sine', 0.5]].forEach(([m, type, g]) => {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = type;
    o.frequency.value = freq(midi) * m;
    og.gain.value = g;
    o.connect(og); og.connect(lp);
    o.start(when); o.stop(when + dur + 0.05);
  });
}

export function unlockAudio() { ensure(); }

/** Play a chord: left-hand notes first, then a quick roll up the right hand. */
export function playChord(notes, lh = []) {
  if (!ensure()) return;
  const t = ctx.currentTime + 0.02;
  lh.forEach((n, i) => pianoNote(n, t + 0.02 * i, 0.22, 2.8));
  notes.forEach((n, i) => pianoNote(n, t + 0.04 + 0.025 * i, 0.2));
}

export function click(accent = false) {
  if (!ensure()) return;
  const t = ctx.currentTime + 0.005;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.value = accent ? 1760 : 1175;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(accent ? 0.18 : 0.1, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + 0.08);
}
