/* Riddles: pick the answer; a hint removes two wrong ones. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('riddles', `
.rd-card{background:linear-gradient(160deg,#FFB86B,#FF7A45);color:#fff;border-radius:24px;padding:22px 20px;width:min(560px,100%);box-shadow:0 6px 0 #D9581A;position:relative}
.rd-card .big-q{margin:0 auto;color:#fff}
.rd-card::before{content:"?";position:absolute;right:14px;top:-6px;font-family:var(--font-display);font-size:5rem;font-weight:700;opacity:.18}
.rd-after{display:grid;gap:12px;justify-items:center;width:min(540px,100%)}
`);
MBG.register('riddles', {
  run(el, ctx) {
    const N = ctx.quick ? 8 : 16, qs = U.shuffle(ctx.content.riddles, ctx.rng).slice(0, N);
    let i = 0, score = 0, right = 0, streak = 0, best = 0;
    function ask() {
      const q = qs[i], order = U.shuffle(U.range(q.o.length), ctx.rng); let hinted = false, done = false;
      ctx.progress(`Riddle ${i + 1}/${N}`);
      el.innerHTML = `<div class="hud-row"><span class="pill">${streak >= 2 ? '🔥 Streak ' + streak : 'Streak ' + streak}</span></div>
        <div class="rd-card"><p class="big-q">${U.esc(q.q)}</p></div>
        <div class="opts" id="rdOpts">${order.map(k => `<button class="opt" data-k="${k}">${U.esc(q.o[k])}</button>`).join('')}</div>
        <div class="toolbar"><button class="cbtn yellow small" id="rdHint">💡 Remove two wrong answers</button></div><div class="rd-after" id="rdAfter" hidden></div>`;
      ctx.after(400, () => ctx.say(q.q, 'think'));
      U.$('#rdOpts', el).addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b || done || b.disabled) return; done = true; const k = +b.dataset.k, ok = k === q.a;
        U.$$('.opt', el).forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
        if (ok) { right++; streak++; best = Math.max(best, streak); score += (hinted ? 50 : 100) + Math.min(streak, 6) * 15; ctx.score(score); ctx.sfx('good'); ctx.cheer(); }
        else { streak = 0; b.classList.add('wrong'); ctx.sfx('bad'); }
        U.$('#rdHint', el).disabled = true;
        const a = U.$('#rdAfter', el); a.hidden = false;
        a.innerHTML = `${q.n ? `<div class="fact"><b>${ok ? 'Yes!' : 'Answer: ' + U.esc(q.o[q.a])}</b><p>${U.esc(q.n)}</p></div>` : (ok ? '' : `<div class="fact"><b>Answer</b><p>${U.esc(q.o[q.a])}</p></div>`)}<button class="cbtn orange" id="rdNext">${i + 1 < N ? 'Next riddle ▶' : 'See results'}</button>`;
        const nb = U.$('#rdNext', el); nb.focus(); nb.addEventListener('click', () => { i++; if (i < N) ask(); else ctx.end({ score, stats: [['Solved', `${right}/${N}`], ['Best streak', best]] }); });
      });
      U.$('#rdHint', el).addEventListener('click', e => {
        hinted = true; e.currentTarget.disabled = true;
        U.shuffle(U.$$('.opt', el).filter(x => +x.dataset.k !== q.a), ctx.rng).slice(0, 2).forEach(x => { x.disabled = true; x.classList.add('gone'); });
      });
    }
    ask();
  }
});
})();
