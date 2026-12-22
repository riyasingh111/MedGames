/* Unblock Puzzle: slide blocks along their tracks to free the red car. Levels are solver-checked (tools/gen_blocks.py). */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('block-escape', `
.be-board{position:relative;background:#DCE6F2;border-radius:18px;padding:3%;box-shadow:0 6px 0 #A9BBD3;touch-action:none;user-select:none;-webkit-user-select:none}
.be-in{position:relative;width:100%;height:100%;background-image:linear-gradient(#C8D5E6 2px,transparent 2px),linear-gradient(90deg,#C8D5E6 2px,transparent 2px);background-size:calc(100%/6) calc(100%/6);border-radius:8px}
.be-exit{position:absolute;right:-3.6%;top:calc(100%/6*2 + 1%);width:4%;height:calc(100%/6 - 2%);background:#FFC93C;border-radius:0 8px 8px 0}
.be-v{position:absolute;border-radius:12px;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),inset 0 4px 0 rgba(255,255,255,.3);cursor:grab;touch-action:none;display:grid;place-items:center}
.be-v::after{content:"";position:absolute;inset:22% 18%;border-radius:6px;background:rgba(255,255,255,.28)}
.be-v.red::after{inset:24% 30% 24% 54%}
.be-v.red::before{content:"➜";position:relative;z-index:1;color:#fff;font-size:1.4rem;font-weight:700}
.be-v.go{transition:left .5s ease-in}
.be-v:focus-visible{outline:3px solid var(--ink)}
`);
const VC = ['#3D8BFF', '#2BC46B', '#9B5CF6', '#FF8A1F', '#14C2B3', '#FF5CA8', '#5B5BF0', '#A0673A'];
MBG.register('block-escape', {
  run(el, ctx) {
    const levels = ctx.content.blocks, LV = levels[(ctx.level - 1) % levels.length], N = 6;
    const start = LV.v.map(v => v.slice());
    let vs = start.map(v => v.slice()), moves = 0, won = false;
    el.innerHTML = `<div class="hud-row"><span class="pill" id="beMoves">Moves 0</span><span class="pill">Best: ${LV.min} moves</span></div>
      <div class="board-sq be-board" id="beBoard" style="width:min(100%,460px,calc(100dvh - 280px))"><div class="be-in" id="beIn"><span class="be-exit" aria-hidden="true"></span></div></div>
      <div class="toolbar"><button class="cbtn white small" id="beReset">↻ Restart</button></div><p class="fine">Drag blocks along their track. Get the red car out on the right.</p>`;
    const inner = U.$('#beIn', el); const pct = 100 / N;
    const els = vs.map((v, i) => { const d = document.createElement('div'); d.className = 'be-v' + (i === 0 ? ' red' : ''); d.tabIndex = 0; d.setAttribute('role', 'button');
      d.setAttribute('aria-label', i === 0 ? 'Red car' : `${v[2] === 3 ? 'Truck' : 'Car'}, moves ${v[3] === 'h' ? 'left and right' : 'up and down'}`);
      d.style.background = i === 0 ? '#E5322D' : VC[i % VC.length]; inner.appendChild(d); return d; });
    const pos = (i, r, c) => { const v = vs[i], d = els[i]; d.style.left = `calc(${c * pct}% + 3px)`; d.style.top = `calc(${r * pct}% + 3px)`;
      d.style.width = `calc(${(v[3] === 'h' ? v[2] : 1) * pct}% - 6px)`; d.style.height = `calc(${(v[3] === 'v' ? v[2] : 1) * pct}% - 6px)`; };
    const render = () => { vs.forEach((v, i) => pos(i, v[0], v[1])); U.$('#beMoves', el).textContent = 'Moves ' + moves; ctx.progress(`Puzzle ${(ctx.level - 1) % levels.length + 1}`); };
    function range(i) {
      const [r, c, l, o] = vs[i]; const occ = new Set();
      vs.forEach((v, j) => { if (j === i) return; for (let k = 0; k < v[2]; k++) occ.add(v[3] === 'h' ? v[0] * N + v[1] + k : (v[0] + k) * N + v[1]); });
      let lo = o === 'h' ? c : r, hi = lo;
      if (o === 'h') { while (lo > 0 && !occ.has(r * N + lo - 1)) lo--; while (hi + l < N && !occ.has(r * N + hi + l)) hi++; }
      else { while (lo > 0 && !occ.has((lo - 1) * N + c)) lo--; while (hi + l < N && !occ.has((hi + l) * N + c)) hi++; }
      return [lo, hi];
    }
    function commit(i, p) {
      const v = vs[i], old = v[3] === 'h' ? v[1] : v[0]; if (v[3] === 'h') v[1] = p; else v[0] = p;
      if (p !== old) { moves++; ctx.sfx('click'); }
      render();
      if (i === 0 && v[1] === N - 2 && !won) win();
    }
    function win() {
      won = true; const d = els[0]; d.classList.add('go'); d.style.left = '110%'; ctx.sfx('swoosh');
      const stars = moves <= LV.min ? 3 : moves <= Math.max(LV.min + 4, Math.ceil(LV.min * 1.5)) ? 2 : 1;
      ctx.after(650, () => ctx.win({ stars, score: 100 + LV.min * 25 + (stars === 3 ? 100 : 0), stats: [['Moves', moves], ['Best possible', LV.min]] }));
    }
    let drag = null;
    inner.addEventListener('pointerdown', e => {
      const d = e.target.closest('.be-v'); if (!d || won) return; const i = els.indexOf(d); e.preventDefault(); d.setPointerCapture(e.pointerId);
      const cell = inner.getBoundingClientRect().width / N; drag = { i, d, sx: e.clientX, sy: e.clientY, cell, base: vs[i][3] === 'h' ? vs[i][1] : vs[i][0], rg: range(i) };
    });
    inner.addEventListener('pointermove', e => {
      if (!drag) return; const v = vs[drag.i], delta = (v[3] === 'h' ? e.clientX - drag.sx : e.clientY - drag.sy) / drag.cell;
      const p = U.clamp(drag.base + delta, drag.rg[0], drag.rg[1]); drag.p = p;
      if (v[3] === 'h') pos(drag.i, v[0], p); else pos(drag.i, p, v[1]);
      if (drag.i === 0 && p >= N - 2 - 1e-6 && !won) { drag = null; commit(0, N - 2); }
    });
    const end = () => { if (!drag) return; const d = drag; drag = null; commit(d.i, Math.round(d.p != null ? d.p : d.base)); };
    inner.addEventListener('pointerup', end); inner.addEventListener('pointercancel', end);
    inner.addEventListener('keydown', e => {
      const d = e.target.closest('.be-v'); if (!d || won) return; const i = els.indexOf(d), v = vs[i], rg = range(i), cur = v[3] === 'h' ? v[1] : v[0];
      const dir = v[3] === 'h' ? { ArrowLeft: -1, ArrowRight: 1 }[e.key] : { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!dir) return; e.preventDefault();
      const p = U.clamp(cur + dir, rg[0], rg[1]); commit(i, p); d.focus();
    });
    U.$('#beReset', el).addEventListener('click', () => { if (won) return; vs = start.map(v => v.slice()); moves = 0; render(); });
    render();
  }
});
})();
