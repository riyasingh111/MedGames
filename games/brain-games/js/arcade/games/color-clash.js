/* Color Clash (Stroop): tap the ink color, not the word. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('color-clash', `
.cl-word{font-family:var(--font-display);font-weight:700;font-size:clamp(3rem,15vw,5.6rem);letter-spacing:.02em;min-height:1.25em;background:var(--card);border-radius:24px;padding:4px 30px;box-shadow:0 6px 0 var(--edge);min-width:min(360px,100%)}
.cl-btns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(440px,100%)}
.cl-btn{border:0;border-radius:16px;padding:12px;font-family:var(--font-display);font-weight:700;font-size:1.2rem;color:#fff;background:var(--sw);box-shadow:0 5px 0 color-mix(in srgb,var(--sw) 60%,#000);min-height:60px}
.cl-btn:active{transform:translateY(3px);box-shadow:0 2px 0 color-mix(in srgb,var(--sw) 60%,#000)}
.cl-fb{min-height:1.5em;font-family:var(--font-display);font-weight:700;font-size:1.1rem}
.good{color:var(--good)}.bad{color:var(--bad)}
`);
const C = [{ n: 'RED', c: '#E5323C' }, { n: 'BLUE', c: '#2264CF' }, { n: 'GREEN', c: '#15924A' }, { n: 'PURPLE', c: '#8B3CE0' }];
MBG.register('color-clash', {
  run(el, ctx) {
    const N = ctx.quick ? 15 : 30; let i = 0, score = 0, right = 0, ink = null, t0 = 0, lock = true; const rts = [];
    el.innerHTML = `<p class="tip">Tap the <b>ink color</b>, not the word.</p><div class="cl-word" id="clWord" role="img"></div>
      <div class="cl-btns">${C.map((c, k) => `<button class="cl-btn" data-n="${c.n}" style="--sw:${c.c}">${k + 1}. ${c.n[0] + c.n.slice(1).toLowerCase()}</button>`).join('')}</div><p class="cl-fb" id="clFb" aria-live="polite"></p>`;
    const word = U.$('#clWord', el), fb = U.$('#clFb', el);
    function next() {
      if (i >= N) { const avg = rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0; return ctx.end({ score, stats: [['Correct', `${right}/${N}`], ['Average time', avg ? avg + ' ms' : '–']] }); }
      i++; ctx.progress(`${i}/${N}`);
      const w = U.pick(C, ctx.rng); ink = ctx.rng() < Math.max(.08, .3 - ctx.diff * .02) ? w : U.pick(C.filter(c => c !== w), ctx.rng);
      word.textContent = w.n; word.style.color = ink.c; word.setAttribute('aria-label', `The word ${w.n} in ${ink.n.toLowerCase()} ink`); t0 = performance.now(); lock = false;
    }
    function answer(n) {
      if (lock) return; lock = true; const rt = performance.now() - t0;
      if (n === ink.n) { right++; rts.push(rt); const pts = 50 + Math.max(0, Math.round((1800 - rt) / 18)); score += pts; ctx.score(score); fb.textContent = `✓ +${pts}`; fb.className = 'cl-fb good'; ctx.sfx('good'); if (right % 6 === 0) ctx.cheer(); }
      else { fb.textContent = `✗ The ink was ${ink.n.toLowerCase()}`; fb.className = 'cl-fb bad'; ctx.sfx('bad'); }
      ctx.after(420, next);
    }
    el.querySelector('.cl-btns').addEventListener('click', e => { const b = e.target.closest('.cl-btn'); if (b) answer(b.dataset.n); });
    ctx.on(window, 'keydown', e => { const k = +e.key; if (k >= 1 && k <= 4) answer(C[k - 1].n); });
    ctx.after(600, next);
  }
});
})();
