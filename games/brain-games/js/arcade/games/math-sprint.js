/* Quick Math: solve as many sums as you can before the clock runs out. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('math-sprint', `
.sp-q{font-family:var(--font-display);font-weight:700;font-size:clamp(2.4rem,11vw,4rem);background:var(--card);border-radius:24px;padding:10px 28px;box-shadow:0 6px 0 var(--edge);min-width:min(320px,100%);font-variant-numeric:tabular-nums}
.sp-q.ok{box-shadow:0 6px 0 var(--good)} .sp-q.no{box-shadow:0 6px 0 var(--bad)}
.sp-opts .opt{font-size:1.6rem;min-height:66px;font-variant-numeric:tabular-nums}
`);
MBG.register('math-sprint', {
  run(el, ctx) {
    const TOTAL = ctx.quick ? 60 : 120; let left = TOTAL, score = 0, right = 0, wrong = 0, streak = 0, best = 0, q = null, lock = false;
    el.innerHTML = `<div class="timebar" id="spBar"><i style="width:100%"></i></div>
      <div class="hud-row"><span class="pill" id="spTime">${TOTAL}s</span><span class="pill" id="spStreak">Streak 0</span></div>
      <div class="sp-q" id="spQ" aria-live="polite"></div><div class="opts sp-opts" id="spOpts"></div>`;
    const R = (a, b) => U.int(a, b, ctx.rng);
    function make() {
      const d = Math.min(5, Math.floor(right / 4) + Math.floor(ctx.diff / 6));
      let a, b, op, ans;
      const kind = d === 0 ? 0 : d === 1 ? R(0, 1) : d === 2 ? R(0, 2) : d === 3 ? R(0, 3) : R(1, 4);
      if (kind === 0) { a = R(1, 9 + d * 10); b = R(1, 9 + d * 5); op = '+'; ans = a + b; }
      else if (kind === 1) { a = R(5, 20 + d * 15); b = R(1, a); op = '−'; ans = a - b; }
      else if (kind === 2) { a = R(2, 5 + d * 2); b = R(2, 9 + (d > 3 ? 3 : 0)); op = '×'; ans = a * b; }
      else if (kind === 3) { b = R(2, 9); ans = R(2, 10 + d); a = b * ans; op = '÷'; }
      else { a = R(11, 60); b = R(11, 39); op = '+'; ans = a + b; }
      const opts = new Set([ans]);
      const near = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, ans + (op === '×' ? a : 3), Number(String(ans).split('').reverse().join(''))];
      for (const n of U.shuffle(near, ctx.rng)) { if (opts.size >= 4) break; if (n >= 0 && n !== ans) opts.add(n); }
      while (opts.size < 4) opts.add(ans + opts.size * 3);
      return { text: `${a} ${op} ${b}`, ans, opts: U.shuffle([...opts], ctx.rng) };
    }
    function show() {
      q = make(); lock = false; const box = U.$('#spQ', el); box.className = 'sp-q'; box.textContent = q.text + ' = ?';
      U.$('#spOpts', el).innerHTML = q.opts.map(o => `<button class="opt" data-v="${o}">${o}</button>`).join('');
    }
    U.$('#spOpts', el).addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b || lock) return; lock = true; const v = +b.dataset.v, box = U.$('#spQ', el);
      if (v === q.ans) { right++; streak++; best = Math.max(best, streak); score += 10 + Math.min(5, Math.floor(right / 4)) * 5 + Math.min(streak, 10) * 2; ctx.score(score); box.classList.add('ok'); b.classList.add('right'); ctx.sfx('good'); if (streak % 5 === 0) ctx.cheer(); }
      else { wrong++; streak = 0; left = Math.max(0, left - 3); box.classList.add('no'); b.classList.add('wrong'); ctx.sfx('bad'); }
      U.$('#spStreak', el).textContent = 'Streak ' + streak;
      ctx.after(260, () => { if (left > 0) show(); });
    });
    ctx.on(window, 'keydown', e => { const k = +e.key; if (k >= 1 && k <= 4) { const b = U.$$('#spOpts .opt', el)[k - 1]; if (b) b.click(); } });
    const t0 = performance.now(); let spent = 0;
    ctx.tense(() => [(left - spent) / 30]); ctx.every(200, () => {
      spent = (performance.now() - t0) / 1000; const remain = Math.max(0, left - spent);
      U.$('#spTime', el).textContent = Math.ceil(remain) + 's';
      const bar = U.$('#spBar', el); bar.firstElementChild.style.width = (remain / TOTAL * 100) + '%'; bar.classList.toggle('low', remain < 10);
      ctx.progress(`${right} solved`);
      if (remain <= 0) { lock = true; ctx.end({ score, stats: [['Solved', right], ['Wrong', wrong], ['Best streak', best]] }); }
    });
    show();
  }
});
})();
