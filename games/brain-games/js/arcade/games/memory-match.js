/* Memory Match: preview the cards, then find every pair. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('memory-match', `
.mm-grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:clamp(6px,1.6vw,10px);width:min(100%,calc(var(--cols) * 104px))}
.mm-card{aspect-ratio:3/4;border:0;padding:0;background:none;perspective:700px;min-width:0}
.mm-inner{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .35s}
.mm-card.up .mm-inner{transform:rotateY(180deg)}
.mm-back,.mm-front{position:absolute;inset:0;border-radius:14px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;box-shadow:0 4px 0 rgba(0,0,0,.15)}
.mm-back{background:var(--cc);background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.35) 0 22%,transparent 23%),repeating-linear-gradient(45deg,rgba(255,255,255,.12) 0 8px,transparent 8px 16px)}
.mm-front{background:var(--card);transform:rotateY(180deg);font-size:clamp(1.6rem,6vw,2.6rem)}
.mm-card.done .mm-front{background:var(--ok-bg)}
@media (prefers-reduced-motion:reduce){.mm-inner{transition:none}}
`);
const ICONS = [['🍎', 'apple'], ['🥕', 'carrot'], ['🫐', 'blueberries'], ['🥦', 'broccoli'], ['🍌', 'banana'], ['🍇', 'grapes'], ['🍉', 'watermelon'], ['🥑', 'avocado'], ['🍓', 'strawberry'], ['🍋', 'lemon'], ['🧠', 'brain'], ['🫀', 'heart'], ['🦷', 'tooth'], ['👁️', 'eye'], ['🦴', 'bone'], ['🥛', 'milk'], ['🏃', 'runner'], ['🚴', 'cyclist']];
MBG.register('memory-match', {
  run(el, ctx) {
    const levels = ctx.level ? [Math.min(12, 3 + Math.ceil(ctx.level / 2))] : ctx.quick ? [4, 6, 8] : [4, 6, 8, 8, 10, 12]; let li = 0, total = 0, allMiss = 0;
    function level() {
      const pairs = levels[li]; let found = 0, open = [], lock = true, miss = 0;
      ctx.progress(`Round ${li + 1}/${levels.length}`);
      const icons = U.shuffle(ICONS, ctx.rng).slice(0, pairs), deck = U.shuffle(icons.concat(icons), ctx.rng);
      const n = pairs * 2, cols = n <= 16 ? 4 : n <= 20 ? 5 : 6;
      el.innerHTML = `<p class="tip" id="mmTip">Remember where each one is…</p><div class="mm-grid" style="--cols:${cols}"></div>`;
      const grid = el.querySelector('.mm-grid');
      deck.forEach((c, i) => { const b = document.createElement('button'); b.className = 'mm-card up'; b.dataset.i = i; b.setAttribute('aria-label', c[1]);
        b.innerHTML = `<span class="mm-inner"><span class="mm-back"></span><span class="mm-front" aria-hidden="true">${c[0]}</span></span>`; grid.appendChild(b); });
      ctx.after(Math.max(900, 3000 - li * 300 - ctx.diff * 90), () => { U.$$('.mm-card', grid).forEach(b => { b.classList.remove('up'); b.setAttribute('aria-label', 'Hidden card'); }); U.$('#mmTip', el).textContent = 'Find the pairs!'; lock = false; });
      grid.addEventListener('click', e => {
        const b = e.target.closest('.mm-card'); if (!b || lock || b.classList.contains('up')) return;
        b.classList.add('up'); b.setAttribute('aria-label', deck[+b.dataset.i][1]); ctx.sfx('pop'); open.push(b);
        if (open.length < 2) return; lock = true; const [a, c] = open;
        if (deck[+a.dataset.i][0] === deck[+c.dataset.i][0]) {
          a.classList.add('done'); c.classList.add('done'); open = []; lock = false; found++; total += 20; ctx.score(total); ctx.sfx('good'); ctx.cheer();
          if (found === pairs) { const bonus = Math.max(0, 100 - miss * 10); total += bonus; ctx.score(total); li++;
            if (li < levels.length) ctx.after(550, () => ctx.interstitial(`Round cleared! +${bonus} bonus`, ctx.fact(), level, 'Next round ▶'));
            else ctx.after(550, () => ctx[ctx.level ? 'win' : 'end']({ stars: allMiss <= pairs * .6 ? 3 : allMiss <= pairs * 1.2 ? 2 : 1, score: total, stats: [['Rounds', levels.length], ['Pairs', levels.reduce((s, x) => s + x, 0)], ['Wrong flips', allMiss]] })); }
        } else { miss++; allMiss++; ctx.sfx('bad'); ctx.oops(); ctx.after(800, () => { [a, c].forEach(x => { x.classList.remove('up'); x.setAttribute('aria-label', 'Hidden card'); }); open = []; lock = false; }); }
      });
    }
    level();
  }
});
})();
