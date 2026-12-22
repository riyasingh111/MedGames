/* Tower of Hanoi: move the stack to the last peg, never a bigger disc on a smaller one. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('tower-of-hanoi', `
.th-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:min(620px,100%);padding:30px 8px 0;background:linear-gradient(#DFF3FF,#C7E8FF);border-radius:20px;box-shadow:0 6px 0 #9CC8E8}
.th-peg{position:relative;height:clamp(200px,42vh,300px);border:0;background:none;display:flex;flex-direction:column-reverse;align-items:center;padding:0 0 18px;gap:3px;border-radius:14px}
.th-peg:focus-visible{background:rgba(255,255,255,.5)}
.th-peg.sel{background:rgba(255,201,60,.25)}
.th-pole{position:absolute;bottom:18px;left:50%;width:12px;height:88%;transform:translateX(-50%);border-radius:6px 6px 0 0;background:linear-gradient(90deg,#A0673A,#C98B55,#A0673A)}
.th-base{position:absolute;bottom:4px;left:4%;right:4%;height:16px;border-radius:8px;background:linear-gradient(#B47A45,#8B5A2B)}
.th-peg.goal .th-base{box-shadow:0 0 0 3px var(--yellow)}
.th-disc{position:relative;z-index:1;height:clamp(18px,3.4vh,26px);width:var(--w);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dc) 70%,#fff),var(--dc) 45%,color-mix(in srgb,var(--dc) 75%,#000));box-shadow:0 3px 0 rgba(0,0,0,.18);transition:transform .15s}
.th-disc.lift{transform:translateY(-22px)}
.th-flag{position:absolute;top:-24px;left:50%;transform:translateX(-50%);font-size:.8rem;font-family:var(--font-display);font-weight:700;color:#8B5A2B}
`);
const DC = ['#FF4D5E', '#FF8A1F', '#FFC93C', '#2BC46B', '#14C2B3', '#3D8BFF', '#5B5BF0', '#9B5CF6'];
MBG.register('tower-of-hanoi', {
  run(el, ctx) {
    const n = Math.min(8, 3 + Math.floor((ctx.level - 1) / 2)), best = Math.pow(2, n) - 1;
    let pegs = [U.range(n).map(i => n - i), [], []], sel = null, moves = 0;
    el.innerHTML = `<div class="hud-row"><span class="pill" id="thMoves">Moves 0</span><span class="pill">Best possible: ${best}</span><span class="pill">${n} discs</span></div>
      <div class="th-board" id="thBoard"></div>
      <div class="toolbar"><button class="cbtn white small" id="thReset">↻ Restart</button></div>`;
    const board = U.$('#thBoard', el);
    function render() {
      board.innerHTML = pegs.map((p, i) => `<button class="th-peg ${sel === i ? 'sel' : ''} ${i === 2 ? 'goal' : ''}" data-p="${i}" aria-label="Peg ${i + 1}${i === 2 ? ', goal' : ''}: ${p.length ? p.length + ' discs, top size ' + p[p.length - 1] : 'empty'}${sel === i ? ', disc lifted' : ''}">
        ${i === 2 ? '<span class="th-flag">GOAL</span>' : ''}<span class="th-pole"></span><span class="th-base"></span>${p.map((d, k) => `<span class="th-disc ${sel === i && k === p.length - 1 ? 'lift' : ''}" style="--w:${30 + d * (66 / n)}%;--dc:${DC[d - 1]}"></span>`).join('')}</button>`).join('');
      U.$('#thMoves', el).textContent = 'Moves ' + moves; ctx.progress(`${n} discs`);
    }
    board.addEventListener('click', e => {
      const b = e.target.closest('.th-peg'); if (!b) return; const i = +b.dataset.p;
      if (sel === null) { if (pegs[i].length) { sel = i; ctx.sfx('pop'); } }
      else if (sel === i) sel = null;
      else {
        const from = pegs[sel], to = pegs[i], d = from[from.length - 1];
        if (!to.length || to[to.length - 1] > d) { to.push(from.pop()); moves++; ctx.sfx('click'); }
        else { ctx.sfx('bad'); ctx.oops(); ctx.toast('A bigger disc can’t go on a smaller one'); }
        sel = null;
      }
      render(); const nb = board.querySelectorAll('.th-peg')[i]; if (nb) nb.focus({ preventScroll: true });
      if (pegs[2].length === n) {
        const stars = moves === best ? 3 : moves <= Math.ceil(best * 1.5) ? 2 : 1;
        ctx.after(400, () => ctx.win({ stars, score: n * 100 * stars, stats: [['Moves', moves], ['Best possible', best]] }));
      }
    });
    U.$('#thReset', el).addEventListener('click', () => { pegs = [U.range(n).map(i => n - i), [], []]; sel = null; moves = 0; render(); });
    render();
  }
});
})();
