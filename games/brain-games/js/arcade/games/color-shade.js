/* Find the Different Color: one square is a slightly different shade. 60 seconds. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('color-shade', `
.cs-grid{display:grid;gap:6px;background:var(--card);border-radius:20px;padding:10px;box-shadow:0 6px 0 var(--edge)}
.cs-grid button{border:0;border-radius:12%;padding:0;min-width:0;min-height:0;box-shadow:inset 0 -4px 0 rgba(0,0,0,.08)}
.cs-grid button:active{transform:scale(.95)}
`);
MBG.register('color-shade', {
  run(el, ctx) {
    const TOTAL = 60; let over = false, left = TOTAL, rounds = 0, wrong = 0, score = 0, odd = -1;
    el.innerHTML = `<div class="timebar" id="csBar"><i style="width:100%"></i></div><div class="hud-row"><span class="pill" id="csTime">60s</span><span class="pill" id="csRound">Round 1</span></div><div class="board-sq cs-grid" id="csGrid"></div>`;
    const g = U.$('#csGrid', el);
    function round() {
      const n = Math.min(9, 2 + Math.floor((rounds + 1) / 2)), diff = Math.max(3, 22 - rounds * 1.1 - Math.min(8, ctx.diff * .4));
      const hue = Math.floor(ctx.rng() * 360), sat = U.int(55, 80, ctx.rng), light = U.int(42, 58, ctx.rng), sign = ctx.rng() < .5 ? -1 : 1;
      odd = Math.floor(ctx.rng() * n * n);
      g.style.gridTemplateColumns = `repeat(${n},1fr)`;
      g.innerHTML = U.range(n * n).map(i => `<button data-i="${i}" style="background:hsl(${hue} ${sat}% ${i === odd ? light + sign * diff : light}%)" aria-label="Square ${i + 1}"></button>`).join('');
      U.$('#csRound', el).textContent = 'Round ' + (rounds + 1); ctx.progress(`${n}×${n}`);
    }
    g.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || over) return;
      if (+b.dataset.i === odd) { rounds++; score += 40 + rounds * 10; ctx.score(score); ctx.sfx('good'); if (rounds % 6 === 0) ctx.cheer(); round(); }
      else { wrong++; left -= 3; ctx.sfx('bad'); const o = g.children[odd]; o.style.outline = '4px solid #fff'; o.style.boxShadow = '0 0 0 7px var(--ink)'; ctx.after(500, () => { o.style.outline = ''; o.style.boxShadow = ''; }); }
    });
    const t0 = performance.now();
    ctx.tense(() => [(left - (performance.now() - t0) / 1000) / 30]); ctx.every(200, () => {
      const remain = Math.max(0, left - (performance.now() - t0) / 1000);
      U.$('#csTime', el).textContent = Math.ceil(remain) + 's'; const bar = U.$('#csBar', el); bar.firstElementChild.style.width = remain / TOTAL * 100 + '%'; bar.classList.toggle('low', remain < 10);
      if (remain <= 0 && !over) { over = true; left = 0; ctx.end({ score, stats: [['Rounds', rounds], ['Wrong taps', wrong]], fact: 'Screens and room light change how colors look, so scores vary from device to device.' }); }
    });
    round();
  }
});
})();
