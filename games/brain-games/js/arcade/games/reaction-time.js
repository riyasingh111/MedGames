/* Reaction Time Test: wait for green and TAP!, then tap as fast as you can. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('reaction-time', `
.rt-pad{width:min(520px,100%);aspect-ratio:16/11;border:0;border-radius:28px;display:grid;place-content:center;gap:6px;background:var(--card);box-shadow:0 7px 0 var(--edge);touch-action:manipulation;user-select:none;-webkit-user-select:none}
.rt-big{font-family:var(--font-display);font-weight:700;font-size:clamp(2rem,8vw,3.4rem)}
.rt-small{color:var(--ink-2);font-weight:700}
.rt-pad[data-s="wait"]{background:#FF6B4A;color:#fff;box-shadow:0 7px 0 #C9452A}.rt-pad[data-s="wait"] .rt-small{color:#fff}
.rt-pad[data-s="go"]{background:#22B865;color:#fff;box-shadow:0 7px 0 #178A4B}.rt-pad[data-s="go"] .rt-small{color:#fff}
.rt-pad[data-s="early"]{background:var(--no-bg);box-shadow:0 7px 0 #F2A2A8}
.rt-list{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;list-style:none;padding:0;margin:0}
.rt-list li{background:var(--card);border-radius:999px;padding:4px 12px;font-family:var(--font-display);font-weight:600;box-shadow:0 3px 0 var(--edge);font-variant-numeric:tabular-nums}
`);
MBG.register('reaction-time', {
  run(el, ctx) {
    const N = ctx.quick ? 5 : 10; const times = []; let st = 'idle', t0 = 0, early = 0;
    el.innerHTML = `<button class="rt-pad" id="rtPad" data-s="idle"><span class="rt-big" id="rtBig">Tap to start</span><span class="rt-small" id="rtSmall">Try 1 of ${N}</span></button><ol class="rt-list" id="rtList" aria-label="Your times"></ol>`;
    const pad = U.$('#rtPad', el), big = U.$('#rtBig', el), small = U.$('#rtSmall', el);
    const set = (s, b, sm) => { st = s; pad.dataset.s = s; big.textContent = b; if (sm != null) small.textContent = sm; };
    function arm() { set('wait', 'Wait for green…', `Try ${times.length + 1} of ${N}`); ctx.progress(`Try ${times.length + 1}/${N}`); ctx.after(1200 + ctx.rng() * 2600, () => { if (st !== 'wait') return; set('go', 'TAP!'); t0 = performance.now(); }); }
    function hit() {
      if (st === 'idle' || st === 'result' || st === 'early') arm();
      else if (st === 'wait') { early++; ctx.sfx('bad'); set('early', 'Too early!', 'Tap to try again'); }
      else if (st === 'go') {
        const ms = Math.round(performance.now() - t0); times.push(ms); ctx.sfx('good');
        U.$('#rtList', el).insertAdjacentHTML('beforeend', `<li>${ms} ms</li>`);
        ctx.score(Math.round(times.reduce((s, x) => s + Math.max(0, 1000 - x), 0) / times.length));
        if (ms < 250) ctx.cheer();
        if (times.length >= N) { set('done', `${ms} ms`, 'All done!'); ctx.after(800, fin); } else set('result', `${ms} ms`, 'Tap for the next try');
      }
    }
    pad.addEventListener('pointerdown', e => { e.preventDefault(); hit(); });
    pad.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hit(); } });
    pad.focus({ preventScroll: true });
    function fin() {
      const s = times.slice().sort((a, b) => a - b), med = s.length % 2 ? s[(s.length - 1) / 2] : Math.round((s[s.length / 2 - 1] + s[s.length / 2]) / 2);
      ctx.end({ score: Math.max(50, 1000 - med), title: `Your reaction time: ${med} ms`, stats: [['Middle time', `${med} ms`], ['Fastest', `${s[0]} ms`], ['Too-early taps', early]] });
    }
  }
});
})();
