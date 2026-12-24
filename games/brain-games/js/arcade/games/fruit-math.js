/* Fruit Math: each fruit stands for a number. Solve the first lines, then the question. 3 puzzles per level. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('fruit-math', `
.fm-card{background:var(--card);border-radius:22px;padding:14px clamp(10px,3vw,24px);box-shadow:0 6px 0 var(--edge);display:grid;gap:8px;width:min(520px,100%)}
.fm-row{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.6vw,12px);font-family:var(--font-display);font-weight:700;font-size:clamp(1.3rem,5vw,2rem);padding:4px 0;border-bottom:2px dashed #EEF2F8}
.fm-row:last-child{border-bottom:0;background:#FFF7E0;border-radius:14px}
.fm-f{font-size:clamp(1.8rem,7.5vw,2.8rem);line-height:1;filter:drop-shadow(0 3px 0 rgba(0,0,0,.12))}
.fm-op{color:var(--ink-2)}
.fm-q{color:var(--orange)}
@media (max-width:480px){.fm-card{padding:8px 10px;gap:3px}.fm-row{padding:1px 0;font-size:1.35rem}.fm-f{font-size:1.75rem}.fm-tip{display:none}}
.fm-known{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.fm-area{display:flex;gap:16px;align-items:center;flex-wrap:wrap;justify-content:center}

@media (min-width:761px) and (max-height:900px){.stage:has(>.fm-card){display:grid;grid-template-columns:minmax(0,520px) minmax(0,300px);justify-content:center;align-content:center;justify-items:center;column-gap:40px}.stage>.fm-card{grid-row:1/span 5}}`);
MBG.css('fruit-math-small', `@media (max-width:480px) and (max-height:670px){.fm-card{padding:5px 8px;gap:0}.fm-area{gap:8px 14px}}`);
const FRUITS = ['🍎', '🍌', '🍇', '🍓', '🍊', '🍍', '🍉', '🥝', '🍒', '🍐', '🍋'];
MBG.register('fruit-math', {
  run(el, ctx) {
    const L = ctx.level, PER = 3; let k = 0, score = 0, mistakes = 0, hints = 0;
    const max = Math.min(20, 5 + L * 2);
    function makePuzzle() {
      const f = U.shuffle(FRUITS, ctx.rng).slice(0, 3);
      const v = [U.int(1, max, ctx.rng), U.int(1, max, ctx.rng), U.int(1, max, ctx.rng)];
      while (v[1] === v[0]) v[1] = U.int(1, max, ctx.rng);
      const F = i => `<span class="fm-f" aria-label="fruit ${i + 1}">${f[i]}</span>`;
      const rows = [
        [`${F(0)}<span class="fm-op">+</span>${F(0)}<span class="fm-op">+</span>${F(0)}`, 3 * v[0]],
        [`${F(0)}<span class="fm-op">+</span>${F(1)}<span class="fm-op">+</span>${F(1)}`, v[0] + 2 * v[1]]
      ];
      if (L >= 4 && v[1] > v[2]) rows.push([`${F(1)}<span class="fm-op">−</span>${F(2)}`, v[1] - v[2]]);
      else rows.push([`${F(1)}<span class="fm-op">+</span>${F(2)}<span class="fm-op">+</span>${F(2)}`, v[1] + 2 * v[2]]);
      let q, ans;
      const t = L <= 2 ? 0 : L <= 5 ? U.int(0, 1, ctx.rng) : U.int(1, 3, ctx.rng);
      if (t === 0) { q = `${F(0)}<span class="fm-op">+</span>${F(1)}<span class="fm-op">+</span>${F(2)}`; ans = v[0] + v[1] + v[2]; }
      else if (t === 1) { q = `${F(2)}<span class="fm-op">+</span>${F(0)}<span class="fm-op">×</span>${F(1)}`; ans = v[2] + v[0] * v[1]; }
      else if (t === 2) { q = `${F(0)}<span class="fm-op">×</span>${F(2)}<span class="fm-op">+</span>${F(1)}`; ans = v[0] * v[2] + v[1]; }
      else { q = `${F(1)}<span class="fm-op">×</span>${F(1)}<span class="fm-op">−</span>${F(0)}`; ans = v[1] * v[1] - v[0]; if (ans < 0) { q = `${F(1)}<span class="fm-op">×</span>${F(1)}<span class="fm-op">+</span>${F(0)}`; ans = v[1] * v[1] + v[0]; } }
      return { f, v, rows, q, ans };
    }
    function show() {
      const P = makePuzzle(); let revealed = 0, wrong = 0;
      ctx.progress(`Puzzle ${k + 1}/${PER}`);
      el.innerHTML = `<div class="fm-card">${P.rows.map(r => `<div class="fm-row">${r[0]}<span class="fm-op">=</span><span>${r[1]}</span></div>`).join('')}
        <div class="fm-row">${P.q}<span class="fm-op">=</span><span class="fm-q">?</span></div></div>
        <div class="fm-known" id="fmKnown"></div>
        <div class="fm-area"><div id="fmPad"></div></div>
        <div class="toolbar"><button class="cbtn yellow small" id="fmHint">💡 Show a fruit’s value</button></div>
        <p class="fine fm-tip">Remember: multiply (×) before you add (+) or subtract (−).</p>`;
      const pad = MBG.ui.numpad(U.$('#fmPad', el), (val, api) => {
        if (val === P.ans) {
          api.mark(true); api.locked = true; ctx.sfx('good'); ctx.cheer(); score += Math.max(40, 150 - wrong * 30 - revealed * 40); ctx.score(score); k++;
          ctx.after(700, () => { if (k < PER) show(); else { const stars = mistakes + hints === 0 ? 3 : mistakes + hints <= 2 ? 2 : 1; ctx.win({ stars, score, stats: [['Puzzles', PER], ['Mistakes', mistakes], ['Hints', hints]] }); } });
        } else { api.mark(false); wrong++; mistakes++; ctx.sfx('bad'); ctx.oops(); ctx.after(700, () => api.clear()); }
      }, { max: 4 });
      MBG.ui.numKeys(ctx, pad);
      U.$('#fmHint', el).addEventListener('click', e => {
        if (revealed >= 2) return; U.$('#fmKnown', el).insertAdjacentHTML('beforeend', `<span class="pill">${P.f[revealed]} = ${P.v[revealed]}</span>`); revealed++; hints++;
        if (revealed >= 2) e.currentTarget.disabled = true;
      });
    }
    show();
  }
});
})();
