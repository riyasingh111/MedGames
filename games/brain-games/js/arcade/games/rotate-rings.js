/* Rotate Rings: tap a ring to turn it. Line up every color slice. On later levels a ring also turns the one inside it. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('rotate-rings', `
.rr-board{touch-action:manipulation;user-select:none;-webkit-user-select:none}
.rr-board svg{width:100%;height:100%;display:block;overflow:visible}
.rr-ring{cursor:pointer;transition:transform .25s ease-out}
.rr-ring:focus-visible path{stroke:var(--ink);stroke-width:2}
@media (prefers-reduced-motion:reduce){.rr-ring{transition:none}}
`);
const COLS = ['#FF4D5E', '#3D8BFF', '#2BC46B', '#FFC93C', '#9B5CF6', '#14C2B3', '#FF8A1F', '#FF5CA8'];
MBG.register('rotate-rings', {
  run(el, ctx) {
    const L = ctx.level, R = Math.min(5, 3 + Math.floor((L - 1) / 6)), S = L <= 12 ? 6 : 8, linked = L >= 6;
    const off = new Array(R).fill(0), turn = new Array(R).fill(0); // turn = visual rotation count (keeps animation continuous)
    const tap = (i, sign = 1) => { off[i] = (off[i] + sign + S) % S; turn[i] += sign; if (linked && i + 1 < R) { off[i + 1] = (off[i + 1] + sign + S) % S; turn[i + 1] += sign; } };
    do { for (let i = 0; i < R; i++) { const t = U.int(1, S - 1, ctx.rng); for (let k = 0; k < t; k++) tap(i); } } while (off.every(o => o === off[0]));
    turn.fill(0); const startOff = off.slice();
    const optimal = () => { let best = Infinity; for (let target = 0; target < S; target++) { const o = startOff.slice(); let taps = 0; for (let i = 0; i < R; i++) { const t = ((target - o[i]) % S + S) % S; taps += t; if (linked && i + 1 < R) o[i + 1] = (o[i + 1] + t) % S; } best = Math.min(best, taps); } return best; };
    const opt = optimal(); let taps = 0, won = false;
    el.innerHTML = `<div class="hud-row"><span class="pill" id="rrTaps">Taps 0</span><span class="pill">Best: ${opt}</span>${linked ? '<span class="pill">🔗 Linked rings</span>' : ''}</div>
      <div class="board-sq rr-board" id="rrBoard" style="width:min(100%,440px,calc(100dvh - 280px))"></div>
      <div class="toolbar"><button class="cbtn white small" id="rrReset">↻ Restart</button></div><p class="fine">${linked ? 'Tapping a ring also turns the ring just inside it.' : 'Tap a ring to turn it clockwise.'}</p>`;
    const board = U.$('#rrBoard', el);
    const W = 200, cx = 100, cy = 100, maxR = 96, minR = 26, band = (maxR - minR) / R;
    const arc = (r0, r1, a0, a1) => { const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`; return `M${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`; };
    let s = `<svg viewBox="0 0 ${W} ${W}" role="group" aria-label="Rings">`;
    for (let i = 0; i < R; i++) {
      const r1 = maxR - i * band, r0 = r1 - band + 1.5; s += `<g class="rr-ring" data-i="${i}" tabindex="0" role="button" aria-label="Ring ${i + 1}" style="transform-origin:${cx}px ${cy}px">`;
      for (let k = 0; k < S; k++) { const a0 = (k / S) * Math.PI * 2 - Math.PI / 2, a1 = ((k + 1) / S) * Math.PI * 2 - Math.PI / 2; s += `<path d="${arc(r0, r1, a0 + .01, a1 - .01)}" fill="${COLS[k]}" stroke="#fff" stroke-width=".8"/>`; }
      s += '</g>';
    }
    s += `<circle cx="${cx}" cy="${cy}" r="${minR - 2}" fill="#fff"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="'Saira Condensed', sans-serif" font-weight="700" font-size="16" fill="#1B2547" id="rrMid">${R}</text></svg>`;
    board.innerHTML = s;
    const rings = U.$$('.rr-ring', board);
    const paint = () => { rings.forEach((g, i) => { g.style.transform = `rotate(${(startOff[i] + turn[i]) * 360 / S}deg)`; }); U.$('#rrTaps', el).textContent = 'Taps ' + taps; ctx.progress(`${R} rings`); };
    // Reset visual state: off currently equals startOff; turn counts from there
    function act(i) {
      if (won) return; tap(i); taps++; ctx.sfx('click'); paint();
      if (off.every(o => o === off[0])) { won = true; ctx.sfx('good'); U.$('#rrMid', board).textContent = '✓';
        const stars = taps <= opt ? 3 : taps <= opt + 4 ? 2 : 1; ctx.after(600, () => ctx.win({ stars, score: R * 80 + Math.max(0, 200 - (taps - opt) * 15), stats: [['Taps', taps], ['Best possible', opt]] })); }
    }
    board.addEventListener('click', e => { const g = e.target.closest('.rr-ring'); if (g) act(+g.dataset.i); });
    board.addEventListener('keydown', e => { const g = e.target.closest('.rr-ring'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(+g.dataset.i); } });
    U.$('#rrReset', el).addEventListener('click', () => { if (won) return; for (let i = 0; i < R; i++) off[i] = startOff[i]; turn.fill(0); taps = 0; paint(); });
    paint();
  }
});
})();
