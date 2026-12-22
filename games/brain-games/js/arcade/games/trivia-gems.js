/* Trivia Gems: light body and brain trivia with gem streaks. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('trivia-gems', `
.tg-top{display:flex;gap:10px;justify-content:center}
.tg-card{background:linear-gradient(160deg,#6F7CFF,#3B47D9);color:#fff;border-radius:24px;padding:20px;width:min(560px,100%);box-shadow:0 6px 0 #2A33A8}
.tg-card .big-q{color:#fff;margin:0 auto}
.tg-after{display:grid;gap:12px;justify-items:center;width:min(540px,100%)}
`);
MBG.register('trivia-gems', {
  run(el, ctx) {
    const N = ctx.quick ? 8 : 15, qs = U.shuffle(ctx.content.trivia, ctx.rng).slice(0, N);
    let i = 0, score = 0, streak = 0, gems = 0, right = 0;
    const mult = () => 1 + Math.floor(streak / 3);
    function ask() {
      const q = qs[i], order = U.shuffle(U.range(q.o.length), ctx.rng); let done = false;
      ctx.progress(`Question ${i + 1}/${N}`);
      el.innerHTML = `<div class="tg-top"><span class="pill">💎 ${gems} gems</span>${streak >= 3 ? `<span class="pill" style="color:var(--good)">🔥 Streak ×${mult()}</span>` : ''}</div>
        <div class="tg-card"><p class="big-q">${U.esc(q.q)}</p></div>
        <div class="opts" id="tgOpts">${order.map(k => `<button class="opt" data-k="${k}">${U.esc(q.o[k])}</button>`).join('')}</div><div class="tg-after" id="tgAfter" hidden></div>`;
      U.$('#tgOpts', el).addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b || done) return; done = true; const ok = +b.dataset.k === q.a;
        U.$$('.opt', el).forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
        if (ok) { streak++; right++; const m = mult(); gems += m; score += 100 * m; ctx.score(score); ctx.sfx(m > 1 ? 'coin' : 'good'); if (streak >= 3) ctx.cheer(); }
        else { streak = 0; b.classList.add('wrong'); ctx.sfx('bad'); }
        i++; const a = U.$('#tgAfter', el); a.hidden = false;
        a.innerHTML = `<div class="fact"><b>${ok ? 'Correct!' : 'Good try!'}</b><p>${U.esc(q.f)}</p></div><button class="cbtn orange" id="tgNext">${i < N ? 'Next question ▶' : 'See results'}</button>`;
        const nb = U.$('#tgNext', el); nb.focus(); nb.addEventListener('click', () => { if (i < N) ask(); else ctx.end({ score, stats: [['Correct', `${right}/${N}`], ['Gems', gems]] }); });
      });
    }
    ask();
  }
});
})();
