// Step-by-step walkthrough of the player: dims the screen, spotlights one
// control at a time and explains it. Replay it from Settings.

const STEPS = [
  { target: null, title: 'Welcome to Yule-Track 🎄', body: 'Each row is one chord. Read across: the words you sing, the chord name, then where your fingers go. When you press play, the rows scroll by at the song’s tempo.' },
  { target: '.row .kbd', title: 'Your fingers', body: 'The lit keys are the notes to play. The numbers are fingers: 1 is your thumb, 5 is your little finger. Tap any keyboard to hear the chord.' },
  { target: '.row .chord', title: 'Chord & beats', body: 'The chord’s name. The dots underneath show how many beats to hold it.' },
  { target: '.section-head', title: 'Sections', body: 'Verses and choruses are separated by a gold line. Tap “Loop” to practise one section over and over.' },
  { target: '[data-arr]', title: 'Style & hands', body: 'Make it Jazzy, Gospel, Bossa nova and more. Start with the right hand only, then add the left hand when you’re ready.' },
  { target: '[data-sound]', title: 'Sound & band', body: 'Pick an instrument (piano, strings, choir, bells…), a backing beat, and a production sound like Big band or ’80s.' },
  { target: '[data-band]', title: 'Backing band', body: 'Turn the band on to play along with drums, bass and chords. Mute the chords in the mixer to play them yourself.' },
  { target: '.tempo-row', title: 'Tempo', body: 'Slow down to learn a song, then speed back up. 100% is the song’s normal speed.' },
  { target: '.key-ctl', title: 'Key', body: 'Move the song up or down to suit your voice. The chords and fingering update automatically.' },
  { target: '[data-play]', title: 'Play', body: 'Press play. You get a one-bar count-in, then the music scrolls. Tap the page to pause, or drag to scroll back. Have fun!' },
];

export function startTutorial(root, onDone) {
  document.querySelectorAll('.tour').forEach((t) => t.remove());
  let i = 0;
  const wrap = document.createElement('div');
  wrap.className = 'tour';
  wrap.innerHTML = `<div class="tour-spot"></div>
    <div class="tour-card" role="dialog" aria-modal="true" aria-live="polite">
      <div class="tour-step"></div><h3></h3><p></p>
      <div class="tour-actions"><button class="tour-skip" type="button">Skip</button><span></span>
        <button class="tour-back" type="button">Back</button><button class="tour-next btn" type="button">Next</button></div>
    </div>`;
  document.body.appendChild(wrap);
  const spot = wrap.querySelector('.tour-spot');
  const card = wrap.querySelector('.tour-card');

  const finish = () => {
    wrap.remove();
    window.removeEventListener('resize', show);
    onDone?.();
  };

  function show() {
    const step = STEPS[i];
    card.querySelector('.tour-step').textContent = `${i + 1} of ${STEPS.length}`;
    card.querySelector('h3').textContent = step.title;
    card.querySelector('p').textContent = step.body;
    card.querySelector('.tour-back').style.visibility = i ? 'visible' : 'hidden';
    card.querySelector('.tour-next').textContent = i === STEPS.length - 1 ? 'Let’s play' : 'Next';
    const el = step.target && root.querySelector(step.target);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (el) {
      const r = el.getBoundingClientRect();
      const pad = 6;
      Object.assign(spot.style, { display: 'block', left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
      // Card goes on whichever side of the target has more room.
      const below = r.bottom + 14;
      const cardH = card.offsetHeight || 180;
      card.style.top = vh - below > cardH + 16 ? `${below}px` : `${Math.max(12, r.top - cardH - 14)}px`;
    } else {
      Object.assign(spot.style, { display: 'block', left: `${vw / 2}px`, top: `${vh / 2}px`, width: '0px', height: '0px' });
      card.style.top = `${Math.max(16, vh / 2 - 110)}px`;
    }
    card.querySelector('.tour-next').focus({ preventScroll: true });
  }

  wrap.querySelector('.tour-next').addEventListener('click', () => { if (++i >= STEPS.length) finish(); else show(); });
  wrap.querySelector('.tour-back').addEventListener('click', () => { if (i > 0) { i--; show(); } });
  wrap.querySelector('.tour-skip').addEventListener('click', finish);
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(); });
  window.addEventListener('resize', show);
  show();
  requestAnimationFrame(show); // re-measure after the card has laid out
}
