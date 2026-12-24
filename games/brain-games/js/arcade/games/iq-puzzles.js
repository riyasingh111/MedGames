/* Brain Teasers & IQ Puzzles: number patterns, logic and classic trick questions, each with an explanation. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('iq-puzzles', `
.iq-vis{font-family:var(--font-display);font-weight:700;font-size:clamp(1.3rem,5vw,2.1rem);background:var(--card);border-radius:20px;padding:14px 22px;box-shadow:0 5px 0 var(--edge);white-space:pre-line;line-height:1.35;max-width:100%}
.iq-after{display:grid;gap:12px;justify-items:center;width:min(540px,100%)}
`);
MBG.register('iq-puzzles', {
  run(el, ctx) {
    const N = ctx.quick ? 8 : 16; const qs = ctx.fresh(ctx.content.iq, N);
    let i = 0, score = 0, right = 0;
    function ask() {
      const q = qs[i]; let hinted = false, answered = false;
      ctx.progress(`Puzzle ${i + 1}/${N}`);
      el.innerHTML = `<p class="big-q">${U.esc(q.q)}</p>${q.v ? `<div class="iq-vis" style="white-space:pre-line">${U.esc(q.v)}</div>` : ''}
        <div id="iqAns" style="display:grid;gap:12px;justify-items:center;width:100%"></div>
        <div class="toolbar"><button class="cbtn yellow small" id="iqHint">💡 Hint</button></div>
        <p class="tip" id="iqHintText" aria-live="polite"></p><div class="iq-after" id="iqAfter" hidden></div>`;
      const box = U.$('#iqAns', el);
      const finish = (ok, shown) => {
        answered = true; if (ok) { right++; score += hinted ? 60 : 120; ctx.score(score); ctx.sfx('good'); ctx.cheer(); } else { ctx.sfx('bad'); }
        U.$('#iqHint', el).disabled = true;
        const a = U.$('#iqAfter', el); a.hidden = false;
        a.innerHTML = `<div class="fact"><b>${ok ? 'Correct!' : 'The answer: ' + U.esc(shown)}</b><p>${U.esc(q.e)}</p></div><button class="cbtn orange" id="iqNext">${i + 1 < N ? 'Next puzzle ▶' : 'See results'}</button>`;
        const nb = U.$('#iqNext', el); nb.focus(); nb.addEventListener('click', () => { i++; if (i < N) ask(); else ctx.end({ score, stats: [['Solved', `${right}/${N}`]], fact: 'Looking for patterns is one of the things brains do best.' }); });
      };
      if (q.t === 'num') {
        let tries = 0;
        const pad = MBG.ui.numpad(box, (val, api) => {
          if (answered) return;
          if (val === q.ans) { api.mark(true); api.locked = true; finish(true); }
          else { tries++; api.mark(false); ctx.sfx('bad'); if (tries >= 2) { api.locked = true; finish(false, String(q.ans)); } else { ctx.toast('Not quite. One more try!'); ctx.after(700, () => api.clear()); } }
        });
        MBG.ui.numKeys(ctx, pad);
      } else {
        box.innerHTML = `<div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${U.esc(o)}</button>`).join('')}</div>`;
        box.addEventListener('click', e => {
          const b = e.target.closest('.opt'); if (!b || answered) return; const k = +b.dataset.k;
          U.$$('.opt', box).forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
          if (k !== q.a) b.classList.add('wrong');
          finish(k === q.a, q.o[q.a]);
        });
      }
      U.$('#iqHint', el).addEventListener('click', e => { hinted = true; U.$('#iqHintText', el).textContent = 'Hint: ' + q.h; e.currentTarget.disabled = true; });
    }
    ask();
  }
});
})();
