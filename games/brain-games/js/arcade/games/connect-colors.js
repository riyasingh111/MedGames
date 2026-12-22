/* Connect the Colors: draw lines between matching dots. Boards are cut from a random path that covers
   every square, so a full solution always exists. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('connect-colors', `
.cc-board{touch-action:none;user-select:none;-webkit-user-select:none;background:#17204A;border-radius:18px;padding:8px;box-shadow:0 6px 0 #0D1433}
.cc-board svg{width:100%;height:100%;display:block}
`);
const COLS = ['#FF4D5E', '#3D8BFF', '#2BC46B', '#FFC93C', '#9B5CF6', '#FF8A1F', '#14C2B3', '#FF5CA8', '#B8E04A', '#FFFFFF'];
const SHAPE = ['●', '■', '▲', '★', '◆', '✚', '♥', '✿', '◐', '▼'];

/* Random Hamiltonian path on a size×size grid using backbite moves */
function hamPath(size, rng) {
  let path = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) path.push(r * size + (r % 2 ? size - 1 - c : c));
  const nb = i => { const r = Math.floor(i / size), c = i % size, o = []; if (r > 0) o.push(i - size); if (r < size - 1) o.push(i + size); if (c > 0) o.push(i - 1); if (c < size - 1) o.push(i + 1); return o; };
  const iters = size * size * 40;
  for (let k = 0; k < iters; k++) {
    if (rng() < .5) path.reverse();
    const end = path[path.length - 1], prev = path[path.length - 2];
    const options = nb(end).filter(x => x !== prev);
    const n = options[Math.floor(rng() * options.length)];
    const idx = path.indexOf(n);
    path = path.slice(0, idx + 1).concat(path.slice(idx + 1).reverse());
  }
  return path;
}
function makePuzzle(size, k, rng) {
  const path = hamPath(size, rng), N = size * size;
  const lens = Array(k).fill(3); let rest = N - 3 * k;
  while (rest > 0) { lens[Math.floor(rng() * k)]++; rest--; }
  const segs = []; let p = 0;
  for (const l of lens) { segs.push(path.slice(p, p + l)); p += l; }
  return segs; // each seg: solution path; endpoints are the dots
}
MBG.register('connect-colors', {
  makePuzzle,
  run(el, ctx) {
    const L = ctx.level;
    const size = L <= 3 ? 5 : L <= 10 ? 6 : L <= 20 ? 7 : L <= 35 ? 8 : 9;
    const k = Math.min(10, size - 1 + (ctx.rng() < .5 ? 0 : 1));
    const sol = makePuzzle(size, k, ctx.rng);
    const dots = sol.map(s => [s[0], s[s.length - 1]]);
    const dotOf = new Map(); dots.forEach((d, ci) => { dotOf.set(d[0], ci); dotOf.set(d[1], ci); });
    let paths = dots.map(() => []); let drawing = null, strokes = 0, hinted = 0;
    const done = ci => { const p = paths[ci]; if (p.length < 2) return false; const d = dots[ci]; return (p[0] === d[0] && p[p.length - 1] === d[1]) || (p[0] === d[1] && p[p.length - 1] === d[0]); };
    const owner = () => { const o = new Array(size * size).fill(-1); paths.forEach((p, ci) => p.forEach(c => o[c] = ci)); return o; };
    const adj = (a, b) => { const ar = Math.floor(a / size), ac = a % size, br = Math.floor(b / size), bc = b % size; return Math.abs(ar - br) + Math.abs(ac - bc) === 1; };

    el.innerHTML = `<div class="hud-row"><span class="pill" id="ccFlows">Links 0/${k}</span><span class="pill" id="ccFill">Filled 0%</span></div>
      <div class="board-sq cc-board" id="ccBoard"></div>
      <div class="toolbar"><button class="cbtn white small" id="ccClear">↻ Clear</button><button class="cbtn yellow small" id="ccHint">💡 Hint</button></div>`;
    const board = U.$('#ccBoard', el);
    function render() {
      const o = owner(); let s = `<svg viewBox="0 0 ${size} ${size}">`;
      for (let i = 0; i < size * size; i++) { const r = Math.floor(i / size), c = i % size; s += `<rect x="${c + .03}" y="${r + .03}" width=".94" height=".94" rx=".12" fill="${o[i] >= 0 ? COLS[o[i]] : '#22305F'}" fill-opacity="${o[i] >= 0 ? .28 : 1}"/>`; }
      paths.forEach((p, ci) => { if (p.length > 1) s += `<polyline points="${p.map(i => `${i % size + .5},${Math.floor(i / size) + .5}`).join(' ')}" fill="none" stroke="${COLS[ci]}" stroke-width=".36" stroke-linecap="round" stroke-linejoin="round"/>`; });
      dots.forEach((d, ci) => d.forEach(i => { const x = i % size + .5, y = Math.floor(i / size) + .5;
        s += `<circle cx="${x}" cy="${y}" r=".34" fill="${COLS[ci]}"/><circle cx="${x - .1}" cy="${y - .1}" r=".1" fill="#fff" opacity=".6"/>`;
        if (MBG.state.settings.shapes) s += `<text x="${x}" y="${y + .12}" font-size=".32" text-anchor="middle" fill="${ci === 9 ? '#17204A' : '#fff'}" opacity=".85">${SHAPE[ci]}</text>`;
        if (done(ci)) s += `<circle cx="${x}" cy="${y}" r=".42" fill="none" stroke="#fff" stroke-width=".05"/>`; }));
      s += '</svg>'; board.innerHTML = s;
      const linked = dots.filter((_, ci) => done(ci)).length, filled = o.filter(x => x >= 0).length;
      U.$('#ccFlows', el).textContent = `Links ${linked}/${k}`; U.$('#ccFill', el).textContent = `Filled ${Math.round(filled / (size * size) * 100)}%`;
      ctx.progress(`${size}×${size} · ${linked}/${k} linked`);
    }
    function cellAt(e) {
      const svg = board.querySelector('svg'); const b = svg.getBoundingClientRect();
      const c = Math.floor((e.clientX - b.left) / b.width * size), r = Math.floor((e.clientY - b.top) / b.height * size);
      if (c < 0 || r < 0 || c >= size || r >= size) return -1; return r * size + c;
    }
    function step(cell) {
      const ci = drawing.ci, p = paths[ci], last = p[p.length - 1];
      if (cell === last) return true;
      const at = p.indexOf(cell);
      if (at >= 0) { p.length = at + 1; return true; }
      if (!adj(last, cell)) return false;
      if (done(ci)) return false;
      const dc = dotOf.get(cell);
      if (dc !== undefined && dc !== ci) return false;
      // cut another color's line
      paths.forEach((q, cj) => { if (cj !== ci) { const j = q.indexOf(cell); if (j >= 0) q.length = j; } });
      p.push(cell);
      if (dc === ci && cell !== p[0]) { ctx.sfx('good'); }
      else ctx.sfx('tick');
      return true;
    }
    function walkTo(cell) {
      // move one square at a time toward the pointer so fast swipes don't skip squares
      let guard = 0;
      while (guard++ < 30) {
        const p = paths[drawing.ci], last = p[p.length - 1]; if (last === cell) return;
        const lr = Math.floor(last / size), lc = last % size, tr = Math.floor(cell / size), tc = cell % size;
        let next;
        if (p.includes(cell)) next = cell;
        else if (Math.abs(tr - lr) >= Math.abs(tc - lc)) next = (lr + Math.sign(tr - lr)) * size + lc; else next = lr * size + lc + Math.sign(tc - lc);
        if (!step(next)) return;
      }
    }
    board.addEventListener('pointerdown', e => {
      const cell = cellAt(e); if (cell < 0) return; e.preventDefault();
      const dc = dotOf.get(cell);
      if (dc !== undefined) { paths[dc] = [cell]; drawing = { ci: dc }; }
      else { const ci = paths.findIndex(p => p.includes(cell)); if (ci < 0) return; const p = paths[ci]; p.length = p.indexOf(cell) + 1; drawing = { ci }; }
      board.setPointerCapture(e.pointerId); strokes++; ctx.sfx('pop'); render();
    });
    board.addEventListener('pointermove', e => { if (!drawing) return; const cell = cellAt(e); if (cell < 0) return; walkTo(cell); render(); });
    const finish = () => {
      if (!drawing) return; const ci = drawing.ci; drawing = null;
      if (paths[ci].length === 1) paths[ci] = [];
      render(); check();
    };
    board.addEventListener('pointerup', finish); board.addEventListener('pointercancel', finish);
    function check() {
      if (!dots.every((_, ci) => done(ci))) return;
      const filled = owner().every(x => x >= 0);
      if (filled) ctx.sfx('level');
      const stars = hinted ? (filled ? 2 : 1) : filled ? 3 : 2;
      if (!filled) ctx.toast('All linked! Fill every square next time for 3 stars.');
      ctx.after(500, () => ctx.win({ stars, score: size * 50 + (filled ? 200 : 0) + Math.max(0, 200 - strokes * 5), stats: [['Board', `${size}×${size}`], ['Lines drawn', strokes], ['Perfect fill', filled ? 'Yes' : 'No']] }));
    }
    U.$('#ccClear', el).addEventListener('click', () => { paths = dots.map(() => []); render(); });
    U.$('#ccHint', el).addEventListener('click', () => {
      const ci = dots.findIndex((_, i) => !done(i) || paths[i].join() !== sol[i].join() && paths[i].slice().reverse().join() !== sol[i].join());
      if (ci < 0) return; hinted++;
      paths.forEach((q, cj) => { if (cj !== ci) { const cut = q.findIndex(c => sol[ci].includes(c)); if (cut >= 0) q.length = cut; } });
      paths[ci] = sol[ci].slice(); ctx.sfx('swoosh'); render(); check();
    });
    render();
  }
});
})();
