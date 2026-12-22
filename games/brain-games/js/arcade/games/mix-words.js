/* Word Scramble: tap letters in order to rebuild the word. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('mix-words', `
.mw-hint{font-size:1.15rem;background:var(--card);border-radius:16px;padding:10px 16px;box-shadow:0 4px 0 var(--edge)}
.mw-hint span{font-family:var(--font-display);font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;background:var(--cc);color:#fff;border-radius:999px;padding:2px 8px;margin-right:8px;vertical-align:2px}
.mw-slots,.mw-tiles{display:flex;gap:clamp(4px,1.6vw,8px);flex-wrap:wrap;justify-content:center}
.mw-slot{width:clamp(36px,10vw,48px);height:clamp(44px,12vw,56px);border-radius:12px;background:var(--card);box-shadow:inset 0 -4px 0 var(--soft);font-family:var(--font-display);font-weight:700;font-size:clamp(1.4rem,6vw,1.9rem);display:grid;place-items:center;color:var(--ink)}
.mw-slot.lock{color:var(--cc)}
.mw-slots.win .mw-slot{background:var(--ok-bg);color:var(--good)}
.mw-tile{width:clamp(42px,11vw,54px);height:clamp(48px,12.5vw,60px);border:0;border-radius:14px;background:var(--cc);color:#fff;font-family:var(--font-display);font-weight:700;font-size:clamp(1.4rem,6vw,1.9rem);box-shadow:0 5px 0 color-mix(in srgb,var(--cc) 65%,#000)}
.mw-tile:disabled{opacity:.15;box-shadow:none}
.mw-tile:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 color-mix(in srgb,var(--cc) 65%,#000)}
`);
/* Shared by Word Scramble and Emoji Word Puzzle */
MBG.wordBuilder = function (el, ctx, o) {
  // o: { target, letters (array), onSolved(hintsUsed), lockedPrefix }
  const target = o.target; let letters = o.letters.slice(), built = [], locked = 0, lock = false, hints = 0;
  el.innerHTML = `<div class="mw-slots" id="mwSlots" aria-live="polite"></div><div class="mw-tiles" id="mwTiles"></div>
    <div class="toolbar"><button class="cbtn white small" data-a="undo">${MBG.icon('undo')} Undo</button><button class="cbtn white small" data-a="shuffle">${MBG.icon('swap')} Shuffle</button><button class="cbtn yellow small" data-a="hint">${MBG.icon('bulb')} Show a letter</button></div>`;
  const slots = U.$('#mwSlots', el), tiles = U.$('#mwTiles', el);
  function render() {
    slots.innerHTML = target.split('').map((_, k) => `<span class="mw-slot ${k < locked ? 'lock' : ''}">${built[k] != null ? letters[built[k]] : ''}</span>`).join('');
    slots.setAttribute('aria-label', 'Your word: ' + (built.map(k => letters[k]).join('') || 'empty'));
    tiles.innerHTML = letters.map((L, k) => `<button class="mw-tile" data-k="${k}" ${built.includes(k) ? 'disabled' : ''} aria-label="Letter ${L}">${L}</button>`).join('');
  }
  function add(k) { if (lock || built.includes(k) || built.length >= target.length) return; built.push(k); MBG.sfx('pop'); render(); if (built.length === target.length) check(); }
  function check() {
    if (built.map(k => letters[k]).join('') === target) { lock = true; slots.classList.add('win'); MBG.sfx('good'); ctx.after(650, () => o.onSolved(hints)); }
    else { lock = true; MBG.sfx('bad'); slots.classList.add('shake'); ctx.oops(); ctx.after(500, () => { slots.classList.remove('shake'); built = built.slice(0, locked); lock = false; render(); }); }
  }
  function hint() {
    if (lock || locked >= target.length - 1) return; locked++; hints++; const used = []; built = [];
    for (let p = 0; p < locked; p++) { const k = letters.findIndex((L, ix) => L === target[p] && !used.includes(ix)); used.push(k); built.push(k); }
    render();
  }
  tiles.addEventListener('click', e => { const b = e.target.closest('.mw-tile'); if (b) add(+b.dataset.k); });
  el.querySelector('.toolbar').addEventListener('click', e => {
    const a = e.target.closest('button'); if (!a || lock) return;
    if (a.dataset.a === 'undo') { if (built.length > locked) { built.pop(); render(); } }
    else if (a.dataset.a === 'shuffle') { const keep = built.map(k => letters[k]); const rest = letters.filter((_, k) => !built.includes(k)); letters = keep.concat(U.shuffle(rest)); built = keep.map((_, k) => k); MBG.sfx('swoosh'); render(); }
    else if (a.dataset.a === 'hint') hint();
  });
  ctx._wordKeys = (e) => {
    if (e.key === 'Backspace') { if (built.length > locked) { built.pop(); render(); } return; }
    const L = e.key.toUpperCase(); if (L.length === 1 && /[A-Z]/.test(L)) { const k = letters.findIndex((x, ix) => x === L && !built.includes(ix)); if (k >= 0) add(k); }
  };
  if (!ctx._wordKeysOn) { ctx._wordKeysOn = true; ctx.on(window, 'keydown', e => ctx._wordKeys && ctx._wordKeys(e)); }
  render();
};
MBG.register('mix-words', {
  run(el, ctx) {
    const N = ctx.level ? 3 : ctx.quick ? 5 : 10; const len = ctx.level ? Math.min(9, 4 + Math.ceil(ctx.level / 4)) : 99;
    const fit = ctx.content.words.filter(w => w.w.length <= len && (!ctx.level || w.w.length >= Math.min(6, len - 3)));
    const pool = U.shuffle(fit.length >= N ? fit : ctx.content.words, ctx.rng).slice(0, N).sort((a, b) => a.w.length - b.w.length);
    let wi = 0, score = 0, hintTotal = 0;
    function round() {
      const item = pool[wi]; let letters; do { letters = U.shuffle(item.w.split(''), ctx.rng); } while (letters.join('') === item.w);
      ctx.progress(`Word ${wi + 1}/${N}`);
      el.innerHTML = `<p class="mw-hint"><span>Hint</span>${U.esc(item.h)}</p><div id="mwHost" style="display:grid;gap:16px;justify-items:center;width:100%"></div>`;
      MBG.wordBuilder(U.$('#mwHost', el), ctx, { target: item.w, letters, onSolved: h => {
        const pts = Math.max(25, 100 + item.w.length * 10 - h * 25); score += pts; hintTotal += h; ctx.score(score); wi++; ctx.cheer();
        if (wi < N) ctx.interstitial(`${item.w}! +${pts}`, item.f, round, 'Next word ▶'); else ctx[ctx.level ? 'win' : 'end']({ stars: hintTotal === 0 ? 3 : hintTotal < 3 ? 2 : 1, score, stats: [['Words', N], ['Hints used', hintTotal]], fact: item.f });
      } });
    }
    round();
  }
});
})();
