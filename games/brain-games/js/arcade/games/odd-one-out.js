/* Find the Odd One Out: one item in the grid differs. 60 seconds, the grid grows with each find. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('odd-one-out', `
.oo-grid{display:grid;gap:4px;background:var(--card);border-radius:20px;padding:10px;box-shadow:0 6px 0 var(--edge)}
.oo-grid button{border:0;background:none;padding:0;font-family:var(--font-display);font-weight:600;font-size:var(--fs);line-height:1;display:grid;place-items:center;border-radius:10px;color:var(--ink);min-width:0;min-height:0}
.oo-grid button:hover{background:var(--card-2)}
.oo-grid button.hit{background:var(--ok-bg)}
`);
const PAIRS = [['O', 'Q'], ['E', 'F'], ['b', 'd'], ['p', 'q'], ['M', 'N'], ['6', '9'], ['8', 'B'], ['5', 'S'], ['C', 'G'], ['V', 'U'], ['I', 'T'], ['R', 'P'], ['m', 'n'], ['u', 'v'],
  // drawings: [icon, what is different]
  ['pill', 'flip'], ['syringe', 'flip'], ['apple', 'flip'], ['berry', 'hue'], ['heart', 'hue'], ['germ', 'hue'], ['tooth', 'turn'], ['shield', 'hue'], ['fish', 'flip'], ['banana', 'flip'], ['amb', 'flip'], ['clover', 'turn'], ['thermo', 'flip'], ['bone', 'flip'], ['happy', 'wow'], ['orange', 'apple'], ['steth', 'flip'], ['leg', 'flip']];
const FX = { flip: 'scale:-1 1', hue: 'filter:hue-rotate(28deg)', turn: 'rotate:180deg' };
const cell = x => Array.isArray(x) ? `<span style="display:grid;${x[1]}">${MBG.icon(x[0])}</span>` : x;
MBG.register('odd-one-out', {
  run(el, ctx) {
    const TOTAL = 60; let over = false, left = TOTAL, finds = 0, wrong = 0, score = 0, odd = -1;
    el.innerHTML = `<div class="timebar" id="ooBar"><i style="width:100%"></i></div><div class="hud-row"><span class="pill" id="ooTime">60s</span><span class="pill" id="ooFinds">Found 0</span></div>
      <div class="board-sq oo-grid" id="ooGrid"></div>`;
    const g = U.$('#ooGrid', el);
    function round() {
      const n = Math.min(9, 3 + Math.floor((finds + ctx.diff / 4) / 2)); const pr = U.pick(PAIRS, ctx.rng), pic = pr[0].length > 1, [a, b] = U.shuffle(pic ? (FX[pr[1]] ? [[pr[0], ''], [pr[0], FX[pr[1]]]] : [[pr[0], ''], [pr[1], '']]) : pr, ctx.rng);
      odd = Math.floor(ctx.rng() * n * n);
      g.style.gridTemplateColumns = `repeat(${n},1fr)`; g.style.setProperty('--fs', `clamp(14px, ${(64 / n).toFixed(1)}vw, ${Math.round(260 / n)}px)`);
      g.innerHTML = U.range(n * n).map(i => `<button data-i="${i}" aria-label="Item ${i + 1}">${cell(i === odd ? b : a)}</button>`).join('');
      ctx.progress(`${n}×${n}`);
    }
    g.addEventListener('click', e => {
      const btn = e.target.closest('button'); if (!btn || over) return;
      if (+btn.dataset.i === odd) { finds++; const n = Math.sqrt(g.children.length); score += 50 + n * 15; ctx.score(score); btn.classList.add('hit'); ctx.sfx('good'); if (finds % 5 === 0) ctx.cheer(); U.$('#ooFinds', el).textContent = 'Found ' + finds; ctx.after(160, round); }
      else { wrong++; left -= 2; ctx.sfx('bad'); g.classList.add('shake'); ctx.after(400, () => g.classList.remove('shake')); }
    });
    const t0 = performance.now();
    ctx.tense(() => [(left - (performance.now() - t0) / 1000) / 30]); ctx.every(200, () => {
      const remain = Math.max(0, left - (performance.now() - t0) / 1000);
      U.$('#ooTime', el).textContent = Math.ceil(remain) + 's'; const bar = U.$('#ooBar', el); bar.firstElementChild.style.width = remain / TOTAL * 100 + '%'; bar.classList.toggle('low', remain < 10);
      if (remain <= 0 && !over) { over = true; left = 0; ctx.end({ score, stats: [['Found', finds], ['Wrong taps', wrong]] }); }
    });
    round();
  }
});
})();
