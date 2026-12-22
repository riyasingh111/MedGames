/* Sliding Puzzle: slide the tiles into order. Shuffled with real moves, so always solvable. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('slide-puzzle', `
.sl-board{position:relative;background:#2B57C0;border-radius:20px;padding:8px;box-shadow:0 6px 0 #1C3C8A}
.sl-in{position:relative;width:100%;height:100%}
.sl-tile{position:absolute;border:0;border-radius:12px;font-family:var(--font-display);font-weight:700;color:#fff;font-size:var(--fs);display:grid;place-items:center;transition:left .12s,top .12s;box-shadow:inset 0 -5px 0 rgba(0,0,0,.18);padding:0}
.sl-tile.ok{box-shadow:inset 0 -5px 0 rgba(0,0,0,.18),0 0 0 3px rgba(255,255,255,.75)}
@media (prefers-reduced-motion:reduce){.sl-tile{transition:none}}
`);
const ROWC = ['#FF4D5E', '#FF8A1F', '#E0A100', '#22B865', '#14A9B3'];
MBG.register('slide-puzzle', {
  run(el, ctx) {
    const L = ctx.level, n = L <= 4 ? 3 : L <= 14 ? 4 : 5, N = n * n;
    let b = U.range(N).map(i => (i + 1) % N); // 0 = empty, solved layout
    let empty = N - 1, prev = -1;
    const nbrs = i => { const r = Math.floor(i / n), c = i % n, o = []; if (r) o.push(i - n); if (r < n - 1) o.push(i + n); if (c) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; };
    for (let k = 0; k < N * 25 || b.every((v, i) => v === (i + 1) % N); k++) { const opts = nbrs(empty).filter(x => x !== prev); const t = opts[Math.floor(ctx.rng() * opts.length)]; b[empty] = b[t]; b[t] = 0; prev = empty; empty = t; }
    let moves = 0;
    const th = n === 3 ? [40, 90] : n === 4 ? [140, 280] : [300, 600];
    el.innerHTML = `<div class="hud-row"><span class="pill" id="slMoves">Moves 0</span><span class="pill">${n}×${n}</span></div><div class="board-sq sl-board" id="slBoard" style="width:min(100%,460px,calc(100dvh - 270px))"><div class="sl-in" id="slIn"></div></div><p class="fine">Tap a tile in the same row or column as the gap.</p>`;
    const inner = U.$('#slIn', el); const pct = 100 / n;
    inner.style.setProperty('--fs', `clamp(18px, ${(24 / n).toFixed(1)}vw, ${Math.round(130 / n)}px)`);
    U.range(N - 1).forEach(v => { const t = document.createElement('button'); t.className = 'sl-tile'; t.dataset.v = v + 1; t.textContent = v + 1; t.style.width = `calc(${pct}% - 6px)`; t.style.height = `calc(${pct}% - 6px)`; t.style.background = ROWC[Math.floor(v / n) % ROWC.length]; inner.appendChild(t); });
    function render() {
      b.forEach((v, i) => { if (!v) return; const t = inner.querySelector(`[data-v="${v}"]`); t.style.left = `calc(${(i % n) * pct}% + 3px)`; t.style.top = `calc(${Math.floor(i / n) * pct}% + 3px)`; t.classList.toggle('ok', v === i + 1); t.setAttribute('aria-label', `Tile ${v}`); });
      U.$('#slMoves', el).textContent = 'Moves ' + moves; ctx.progress(`${b.filter((v, i) => v && v === i + 1).length}/${N - 1} in place`);
    }
    function tap(i) {
      const r = Math.floor(i / n), c = i % n, er = Math.floor(empty / n), ec = empty % n; if (r !== er && c !== ec || i === empty) return;
      const step = r === er ? (c < ec ? -1 : 1) : (r < er ? -n : n);
      while (empty !== i) { const nx = empty + step; b[empty] = b[nx]; b[nx] = 0; empty = nx; }
      moves++; ctx.sfx('click'); render();
      if (b.every((v, k) => v === (k + 1) % N)) { ctx.sfx('good'); const stars = moves <= th[0] ? 3 : moves <= th[1] ? 2 : 1; ctx.after(500, () => ctx.win({ stars, score: n * 100 + Math.max(0, th[1] * 2 - moves), stats: [['Moves', moves], ['Size', `${n}×${n}`]] })); }
    }
    inner.addEventListener('click', e => { const t = e.target.closest('.sl-tile'); if (t) tap(b.indexOf(+t.dataset.v)); });
    ctx.on(window, 'keydown', e => { const er = Math.floor(empty / n), ec = empty % n; const m = { ArrowUp: er < n - 1 ? empty + n : -1, ArrowDown: er > 0 ? empty - n : -1, ArrowLeft: ec < n - 1 ? empty + 1 : -1, ArrowRight: ec > 0 ? empty - 1 : -1 }[e.key]; if (m !== undefined) { e.preventDefault(); if (m >= 0) tap(m); } });
    render();
  }
});
})();
