/* Sum Puzzle: tap number balls that add up exactly to the target. Five targets per level. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('target-sum', `
.ts-target{display:flex;align-items:center;gap:14px;background:var(--card);border-radius:22px;padding:10px 22px;box-shadow:0 6px 0 var(--edge)}
.ts-target b{font-family:var(--font-display);font-size:clamp(2.6rem,11vw,3.6rem);color:var(--cc);line-height:1}
.ts-target span{font-family:var(--font-display);font-weight:600;color:var(--ink-2)}
.ts-sum{font-family:var(--font-display);font-weight:700;font-size:1.5rem;font-variant-numeric:tabular-nums}
.ts-sum.over{color:var(--bad)}
.ts-balls{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:520px}
.ts-ball{width:clamp(56px,16vw,72px);aspect-ratio:1;border-radius:50%;border:0;font-family:var(--font-display);font-weight:700;font-size:clamp(1.3rem,5.5vw,1.8rem);color:#fff;
  background:radial-gradient(circle at 34% 30%,#fff 0 8%,var(--bc) 32%,color-mix(in srgb,var(--bc) 70%,#000));box-shadow:0 5px 0 rgba(0,0,0,.15);transition:transform .12s}
.ts-ball.on{transform:translateY(-8px) scale(1.08);box-shadow:0 0 0 4px #fff,0 0 0 7px var(--cc),0 8px 0 rgba(0,0,0,.15)}
.ts-ball.used{opacity:0;pointer-events:none}
`);
const BC = ['#FF4D5E', '#3D8BFF', '#2BC46B', '#FF8A1F', '#9B5CF6', '#14C2B3', '#FF5CA8', '#E0A100'];
MBG.register('target-sum', {
  run(el, ctx) {
    const L = ctx.level, PER = 5; let k = 0, score = 0, overs = 0;
    const count = Math.min(12, 6 + Math.floor(L / 3)), max = Math.min(50, 9 + L * 2), pick = Math.min(5, 2 + Math.floor(L / 4));
    function round() {
      const nums = U.range(count).map(() => U.int(1, max, ctx.rng));
      const idx = U.shuffle(U.range(count), ctx.rng).slice(0, U.int(2, pick, ctx.rng)); const target = idx.reduce((s, i) => s + nums[i], 0);
      const on = new Set(); ctx.progress(`Target ${k + 1}/${PER}`);
      el.innerHTML = `<div class="ts-target"><span>Make</span><b>${target}</b></div><p class="ts-sum" id="tsSum" aria-live="polite">Your total: 0</p>
        <div class="ts-balls" id="tsBalls">${nums.map((n, i) => `<button class="ts-ball" data-i="${i}" style="--bc:${BC[i % BC.length]}" aria-pressed="false">${n}</button>`).join('')}</div>
        <div class="toolbar"><button class="cbtn white small" id="tsClear">Clear</button></div>`;
      const sumEl = U.$('#tsSum', el); let wasOver = false;
      const paint = () => { const s = [...on].reduce((a, i) => a + nums[i], 0); sumEl.textContent = 'Your total: ' + s; sumEl.classList.toggle('over', s > target);
        if (s > target && !wasOver) { overs++; ctx.sfx('bad'); } wasOver = s > target;
        if (s === target) { ctx.sfx('good'); ctx.cheer(); score += 100 + target; ctx.score(score); U.$$('.ts-ball.on', el).forEach(b => b.classList.add('used')); k++;
          ctx.after(650, () => { if (k < PER) round(); else { const stars = overs === 0 ? 3 : overs <= 2 ? 2 : 1; ctx.win({ stars, score, stats: [['Targets', PER], ['Went over', overs]] }); } }); } };
      U.$('#tsBalls', el).addEventListener('click', e => { const b = e.target.closest('.ts-ball'); if (!b) return; const i = +b.dataset.i; if (on.has(i)) on.delete(i); else on.add(i); b.classList.toggle('on'); b.setAttribute('aria-pressed', on.has(i)); ctx.sfx('pop'); paint(); });
      U.$('#tsClear', el).addEventListener('click', () => { on.clear(); U.$$('.ts-ball', el).forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); paint(); });
    }
    round();
  }
});
})();
