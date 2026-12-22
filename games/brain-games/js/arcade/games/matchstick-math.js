/* Matchstick Puzzles: move exactly one matchstick to make the equation true.
   Every puzzle is pre-checked (tools/gen_matchsticks.py) to have exactly one answer. */
(function(){
const MBG = window.MBG, U = MBG.util, A = MBG.art;
MBG.css('matchstick-math', `
.ms-board{width:min(720px,100%);background:radial-gradient(circle at 30% 20%,#4A3626,#2A1C12);border-radius:20px;padding:18px 10px;box-shadow:0 6px 0 #170F09;touch-action:manipulation}
.ms-board svg{width:100%;height:auto;display:block;overflow:visible}
.ms-board .stick{cursor:pointer}
.ms-board .stick.held{opacity:.25}
.ms-ghost{cursor:pointer}
.ms-ghost line{stroke:rgba(255,220,170,.28);stroke-width:5;stroke-dasharray:4 5;stroke-linecap:round}
.ms-ghost.live line{stroke:rgba(255,201,60,.8)}
.ms-ghost .hit,.stick .hit{stroke:transparent;stroke-width:22}
.ms-msg{font-family:var(--font-display);font-weight:600;font-size:1.1rem;min-height:1.5em}
`);
const SEG = A.SEG, DEC = {};
Object.keys(SEG).forEach(d => DEC[SEG[d].split('').sort().join('')] = +d);
const parse = q => { const m = q.match(/^(\d)([+-])(\d)=(\d+)$/); return [new Set(SEG[m[1]]), new Set(m[2] === '+' ? 'hv' : 'h'), new Set(SEG[m[3]]), ...m[4].split('').map(d => new Set(SEG[d]))]; };
function evaluate(s) {
  const dec = set => DEC[[...set].sort().join('')];
  const a = dec(s[0]), b = dec(s[2]), cs = s.slice(3).map(dec);
  if (a === undefined || b === undefined || cs.some(x => x === undefined) || !s[1].has('h')) return null;
  if (cs.length === 2 && cs[0] === 0) return null;
  const op = s[1].has('v') ? '+' : '-', c = +cs.join('');
  const ok = op === '+' ? a + b === c : a - b === c;
  return { ok, text: `${a} ${op} ${b} = ${c}` };
}
MBG.register('matchstick-math', {
  evaluate, parse,
  run(el, ctx) {
    const list = ctx.content.matchsticks, P = list[(ctx.level - 1) % list.length];
    let slots = parse(P.q); const orig = slots.map(s => new Set(s));
    let held = null, tries = 0, hinted = false, solved = false;
    const W = 44, GAP = 26, T = 7;
    // x position for each slot: A, op, B, '=', C...
    const xs = []; let x = 10;
    xs.push(x); x += W + GAP;            // A
    xs.push(x); x += W + GAP;            // op
    xs.push(x); x += W + GAP;            // B
    const eqX = x; x += W * .8 + GAP;    // =
    for (let i = 3; i < slots.length; i++) { xs.push(x); x += W + GAP; }
    const vbW = x - GAP + 10, Y = 10;
    const opLine = (seg, x0) => seg === 'h' ? [x0, Y + W, x0 + W, Y + W] : [x0 + W / 2, Y + W * .5, x0 + W / 2, Y + W * 1.5];
    const lineFor = (si, seg) => si === 1 ? opLine(seg, xs[1]) : A.segLine(seg, xs[si === 0 ? 0 : si === 2 ? 2 : si], Y, W);
    const names = ['first number', 'plus/minus sign', 'second number', 'answer', 'answer'];

    el.innerHTML = `<p class="tip">Move <b>one</b> matchstick to make the math right.</p>
      <div class="ms-board" id="msBoard"></div>
      <p class="ms-msg" id="msMsg" aria-live="polite"></p>
      <div class="toolbar"><button class="cbtn white small" id="msReset">↻ Reset</button><button class="cbtn yellow small" id="msHint">💡 Hint</button><button class="cbtn blue small" id="msShow" hidden>Show answer</button></div>`;
    const board = U.$('#msBoard', el), msg = U.$('#msMsg', el);
    function render() {
      let s = `<svg viewBox="0 0 ${vbW} ${Y * 2 + W * 2}" role="img" aria-label="Equation made of matchsticks">`;
      slots.forEach((set, si) => {
        const segs = si === 1 ? ['h', 'v'] : 'abcdefg'.split('');
        segs.forEach(seg => {
          const L = lineFor(si, seg);
          if (set.has(seg)) {
            const isHeld = held && held.si === si && held.seg === seg;
            s += `<g class="stick-wrap" data-si="${si}" data-seg="${seg}" role="button" aria-label="Matchstick">${A.stick(L[0], L[1], L[2], L[3], T, isHeld ? 'held' : '')}<line class="hit" x1="${L[0]}" y1="${L[1]}" x2="${L[2]}" y2="${L[3]}" stroke="transparent" stroke-width="22" stroke-linecap="round"/></g>`;
          } else if (held && !solved) {
            s += `<g class="ms-ghost live" data-si="${si}" data-seg="${seg}" role="button" aria-label="Empty spot"><line x1="${L[0]}" y1="${L[1]}" x2="${L[2]}" y2="${L[3]}"/><line class="hit" x1="${L[0]}" y1="${L[1]}" x2="${L[2]}" y2="${L[3]}"/></g>`;
          } else if (si !== 1) {
            s += `<g class="ms-ghost"><line x1="${L[0]}" y1="${L[1]}" x2="${L[2]}" y2="${L[3]}" style="stroke:rgba(255,220,170,.08)"/></g>`;
          }
        });
      });
      s += A.stick(eqX, Y + W * .8, eqX + W * .8, Y + W * .8, T, '', 'style="pointer-events:none"') + A.stick(eqX, Y + W * 1.2, eqX + W * .8, Y + W * 1.2, T, '', 'style="pointer-events:none"');
      s += '</svg>'; board.innerHTML = s;
      ctx.progress(`Puzzle ${(ctx.level - 1) % list.length + 1}`);
    }
    board.addEventListener('click', e => {
      if (solved) return;
      const st = e.target.closest('.stick-wrap'), gh = e.target.closest('.ms-ghost.live');
      if (st) {
        const si = +st.dataset.si, seg = st.dataset.seg;
        if (held && held.si === si && held.seg === seg) { held = null; render(); return; }
        if (moved()) { msg.textContent = 'You already moved a stick. Tap Reset to try again.'; ctx.sfx('bad'); return; }
        held = { si, seg }; ctx.sfx('pop'); msg.textContent = 'Now tap a dashed spot to place it.'; render();
      } else if (gh && held) {
        const si = +gh.dataset.si, seg = gh.dataset.seg;
        slots[held.si].delete(held.seg); slots[si].add(seg); held = null; ctx.sfx('click'); render(); check();
      }
    });
    const moved = () => slots.some((s, i) => s.size !== orig[i].size || [...s].some(x => !orig[i].has(x)));
    function check() {
      if (!moved()) { msg.textContent = ''; return; }
      const r = evaluate(slots); tries++;
      if (r && r.ok) {
        solved = true; render(); msg.innerHTML = `<span class="good">✓ ${r.text}</span>`; ctx.sfx('good');
        const stars = hinted ? (tries === 1 ? 2 : 1) : tries === 1 ? 3 : tries === 2 ? 2 : 1;
        ctx.after(900, () => ctx.win({ stars, score: 100 + stars * 50, stats: [['Tries', tries], ['Answer', r.text]] }));
      } else {
        msg.innerHTML = `<span class="bad">${r ? r.text + ' isn’t true.' : 'That doesn’t make real numbers.'} Try again!</span>`;
        ctx.sfx('bad'); ctx.oops(); board.classList.add('shake'); ctx.after(450, () => board.classList.remove('shake'));
        ctx.after(1300, () => { if (!solved) { slots = orig.map(s => new Set(s)); render(); } });
        if (tries >= 2) U.$('#msShow', el).hidden = false;
      }
    }
    U.$('#msReset', el).addEventListener('click', () => { if (solved) return; slots = orig.map(s => new Set(s)); held = null; msg.textContent = ''; render(); });
    U.$('#msHint', el).addEventListener('click', () => {
      const ans = parse(P.a); let from = -1, to = -1;
      orig.forEach((s, i) => { if ([...s].some(x => !ans[i].has(x))) from = i; if ([...ans[i]].some(x => !s.has(x))) to = i; });
      hinted = true; msg.textContent = from === to ? `Hint: move one stick inside the ${names[from]}.` : `Hint: take a stick from the ${names[from]} and add it to the ${names[to]}.`;
    });
    U.$('#msShow', el).addEventListener('click', () => {
      slots = parse(P.a); solved = true; held = null; render(); const r = evaluate(slots);
      msg.innerHTML = `Answer: <b>${r.text}</b>`; ctx.after(1600, () => ctx.win({ stars: 1, score: 50, stats: [['Answer', r.text]] }));
    });
    render();
  }
});
})();
