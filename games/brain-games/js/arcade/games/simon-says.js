/* Simon Says: watch the pads light up, then repeat the sequence. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('simon-says', `
.sm-board{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px;background:#151935;border-radius:50%;box-shadow:0 8px 0 #0B0E22;position:relative}
.sm-pad{border:0;background:var(--pc);opacity:.55;display:grid;place-items:center;font-size:clamp(1.8rem,8vw,3rem);color:rgba(255,255,255,.85);transition:opacity .12s,transform .12s;box-shadow:inset 0 -8px 0 rgba(0,0,0,.2)}
.sm-pad:nth-child(1){border-radius:100% 12px 12px 12px}.sm-pad:nth-child(2){border-radius:12px 100% 12px 12px}.sm-pad:nth-child(3){border-radius:12px 12px 12px 100%}.sm-pad:nth-child(4){border-radius:12px 12px 100% 12px}
.sm-pad.lit{opacity:1;transform:scale(1.04);box-shadow:0 0 30px var(--pc),inset 0 -8px 0 rgba(0,0,0,.15)}
.sm-mid{position:absolute;inset:34%;border-radius:50%;background:#151935;display:grid;place-items:center;color:#fff;font-family:var(--font-display);font-weight:700;font-size:clamp(1rem,4vw,1.5rem);pointer-events:none;text-align:center;line-height:1.1}
`);
const PADS = [['#2BC46B', '▲'], ['#FF4D5E', '●'], ['#FFC93C', '■'], ['#3D8BFF', '★']];
MBG.register('simon-says', {
  run(el, ctx) {
    let seq = [], pos = 0, input = false, best = 0;
    el.innerHTML = `<p class="tip" id="smTip">Watch the pattern…</p><div class="board-sq sm-board" id="smBoard" style="width:min(100%,420px,calc(100dvh - 260px))">${PADS.map((p, i) => `<button class="sm-pad" data-i="${i}" style="--pc:${p[0]}" aria-label="Pad ${i + 1}">${p[1]}</button>`).join('')}<div class="sm-mid" id="smMid">1</div></div>`;
    const pads = U.$$('.sm-pad', el);
    const flash = (i, ms) => { pads[i].classList.add('lit'); ctx.sfx('note', i); ctx.after(ms, () => pads[i].classList.remove('lit')); };
    function round() {
      input = false; seq.push(Math.floor(ctx.rng() * 4)); pos = 0;
      U.$('#smMid', el).textContent = seq.length; U.$('#smTip', el).textContent = 'Watch the pattern…'; ctx.progress(`Length ${seq.length}`);
      const speed = Math.max(260, 620 - Math.floor(seq.length / 5) * 80 - Math.min(180, ctx.diff * 12));
      seq.forEach((p, k) => ctx.after(600 + k * speed, () => flash(p, speed * .7)));
      ctx.after(600 + seq.length * speed, () => { input = true; U.$('#smTip', el).textContent = 'Your turn! Repeat it.'; });
    }
    U.$('#smBoard', el).addEventListener('click', e => {
      const b = e.target.closest('.sm-pad'); if (!b || !input) return; const i = +b.dataset.i;
      flash(i, 220);
      if (i !== seq[pos]) { input = false; ctx.sfx('bad'); U.$('#smTip', el).textContent = 'Oops! That was the wrong pad.'; flash(seq[pos], 600);
        ctx.after(1200, () => ctx.end({ score: best * 100, stats: [['Longest pattern', best]], fact: 'Most people can hold about 4 to 7 items in short-term memory.' })); return; }
      pos++;
      if (pos === seq.length) { best = seq.length; ctx.score(best * 100); input = false; if (best % 5 === 0) ctx.cheer(); ctx.after(700, round); }
    });
    ctx.on(window, 'keydown', e => { const k = { '1': 0, '2': 1, '3': 2, '4': 3 }[e.key]; if (k !== undefined) pads[k].click(); });
    ctx.after(400, round);
  }
});
})();
