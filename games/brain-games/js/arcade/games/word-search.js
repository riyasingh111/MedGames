/* Word Search: swipe across a word (or tap first and last letter) to circle it. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('word-search', `
.ws-board{position:relative;background:var(--card);border-radius:20px;padding:10px;box-shadow:0 6px 0 var(--edge);touch-action:none;user-select:none;-webkit-user-select:none}
.ws-grid{position:relative;display:grid;width:100%;height:100%;z-index:1}
.ws-cell{display:grid;place-items:center;font-family:var(--font-display);font-weight:700;color:var(--ink);font-size:var(--fs);border-radius:50%}
.ws-cell.start{background:rgba(255,122,47,.25)}
.ws-lines{position:absolute;inset:10px;width:calc(100% - 20px);height:calc(100% - 20px);pointer-events:none;z-index:0}
.ws-words{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:620px}
.ws-word{background:var(--card);border-radius:999px;padding:4px 12px;font-family:var(--font-display);font-weight:600;box-shadow:0 3px 0 var(--edge);letter-spacing:.04em;font-size:.95rem}
.ws-word.found{text-decoration:line-through;opacity:.5;background:#E9FBEF}
.ws-word.flash{box-shadow:0 0 0 3px var(--orange)}
`);
const LINE_COLS = ['#FFC93C', '#7FD6FF', '#A6F0B6', '#FFB3CB', '#D3B8FF', '#FFD09E', '#9EF0E6', '#FFE07A', '#C6E89A', '#F7B3FF', '#B3C8FF', '#FFC2A6'];
const FILL = 'AAABCDEEEEFGHIIIJKLMNNOOOPQRRSSTTTUUVWXYZ';
MBG.register('word-search', {
  run(el, ctx) {
    const L = ctx.level, theme = ctx.content.wordSearch[(L - 1) % ctx.content.wordSearch.length];
    const size = L <= 3 ? 8 : L <= 10 ? 9 : L <= 20 ? 10 : 12;
    const want = L <= 3 ? 6 : L <= 10 ? 8 : L <= 20 ? 10 : 12;
    const dirs = [[0, 1], [1, 0]]; if (L > 3) dirs.push([1, 1], [-1, 1]); if (L > 10) dirs.push([0, -1], [-1, 0], [-1, -1], [1, -1]);
    let grid, placed;
    for (let attempt = 0; attempt < 30; attempt++) {
      grid = U.range(size * size).map(() => ''); placed = [];
      const words = U.shuffle(theme.words.filter(w => w.length <= size), ctx.rng).slice(0, want).sort((a, b) => b.length - a.length);
      for (const w of words) {
        let ok = false;
        for (let t = 0; t < 200 && !ok; t++) {
          const [dr, dc] = U.pick(dirs, ctx.rng), r0 = U.int(0, size - 1, ctx.rng), c0 = U.int(0, size - 1, ctx.rng);
          const er = r0 + dr * (w.length - 1), ec = c0 + dc * (w.length - 1); if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
          const cells = U.range(w.length).map(k => (r0 + dr * k) * size + c0 + dc * k);
          if (cells.every((c, k) => grid[c] === '' || grid[c] === w[k])) { cells.forEach((c, k) => grid[c] = w[k]); placed.push({ w, cells }); ok = true; }
        }
      }
      if (placed.length >= Math.min(want, 5)) break;
    }
    grid = grid.map(ch => ch || FILL[Math.floor(ctx.rng() * FILL.length)]);
    const found = new Set(); let hints = 0; const t0 = Date.now(); let pending = null, drag = null;
    el.innerHTML = `<p class="tip"><b>${U.esc(theme.theme)}</b> · find ${placed.length} words</p>
      <div class="board-sq ws-board" id="wsBoard"><svg class="ws-lines" id="wsLines" viewBox="0 0 ${size} ${size}" preserveAspectRatio="none"></svg><div class="ws-grid" id="wsGrid" style="grid-template-columns:repeat(${size},1fr);--fs:clamp(.9rem,${(62 / size).toFixed(1)}vw,${(30 - size).toFixed(0)}px)"></div></div>
      <div class="ws-words" id="wsWords"></div>
      <div class="toolbar"><button class="cbtn yellow small" id="wsHint">💡 Hint</button></div>`;
    const gEl = U.$('#wsGrid', el), lines = U.$('#wsLines', el), board = U.$('#wsBoard', el);
    gEl.innerHTML = grid.map((ch, i) => `<div class="ws-cell" data-i="${i}">${ch}</div>`).join('');
    const paintWords = () => { U.$('#wsWords', el).innerHTML = placed.map(p => `<span class="ws-word ${found.has(p.w) ? 'found' : ''}" data-w="${p.w}">${p.w}</span>`).join(''); ctx.progress(`${found.size}/${placed.length} found`); };
    const cap = (a, b, col, op) => { const ar = Math.floor(a / size) + .5, ac = a % size + .5, br = Math.floor(b / size) + .5, bc = b % size + .5; return `<line x1="${ac}" y1="${ar}" x2="${bc}" y2="${br}" stroke="${col}" stroke-width=".78" stroke-linecap="round" opacity="${op}"/>`; };
    let foundLines = '';
    const paintLines = (temp) => { lines.innerHTML = foundLines + (temp ? cap(temp[0], temp[1], '#FF7A2F', .45) : ''); };
    function cellAt(e) { const b = gEl.getBoundingClientRect(); const c = Math.floor((e.clientX - b.left) / b.width * size), r = Math.floor((e.clientY - b.top) / b.height * size); return (c < 0 || r < 0 || c >= size || r >= size) ? -1 : r * size + c; }
    function snap(a, b) {
      const ar = Math.floor(a / size), ac = a % size, br = Math.floor(b / size), bc = b % size, dr = br - ar, dc = bc - ac;
      if (!dr && !dc) return a; const len = Math.max(Math.abs(dr), Math.abs(dc));
      const ang = Math.atan2(dr, dc), step = Math.PI / 4, k = Math.round(ang / step) * step;
      const ur = Math.round(Math.sin(k)), uc = Math.round(Math.cos(k));
      let r = ar + ur * len, c = ac + uc * len; while (r < 0 || r >= size || c < 0 || c >= size) { r -= ur; c -= uc; }
      return r * size + c;
    }
    function cellsBetween(a, b) {
      const ar = Math.floor(a / size), ac = a % size, br = Math.floor(b / size), bc = b % size; const n = Math.max(Math.abs(br - ar), Math.abs(bc - ac));
      const ur = Math.sign(br - ar), uc = Math.sign(bc - ac); return U.range(n + 1).map(k => (ar + ur * k) * size + ac + uc * k);
    }
    function tryWord(a, b) {
      const cells = cellsBetween(a, b), s = cells.map(c => grid[c]).join(''), rs = s.split('').reverse().join('');
      const hit = placed.find(p => !found.has(p.w) && (p.w === s || p.w === rs) && (p.cells.join() === cells.join() || p.cells.slice().reverse().join() === cells.join()))
        || placed.find(p => !found.has(p.w) && (p.w === s || p.w === rs));
      if (hit) {
        found.add(hit.w); foundLines += cap(cells[0], cells[cells.length - 1], LINE_COLS[found.size % LINE_COLS.length], .85);
        ctx.add(50 + hit.w.length * 10); ctx.sfx('good'); if (found.size % 3 === 0) ctx.cheer(); paintWords(); paintLines();
        if (found.size === placed.length) {
          const secs = Math.round((Date.now() - t0) / 1000); const stars = hints === 0 ? 3 : hints === 1 ? 2 : 1;
          ctx.after(600, () => ctx.win({ stars, score: ctx.getScore() + Math.max(0, 300 - secs), stats: [['Words', placed.length], ['Time', `${secs}s`], ['Hints', hints]] }));
        }
        return true;
      }
      return false;
    }
    board.addEventListener('pointerdown', e => { const c = cellAt(e); if (c < 0) return; e.preventDefault(); board.setPointerCapture(e.pointerId); drag = { a: c, b: c }; paintLines([c, c]); });
    board.addEventListener('pointermove', e => { if (!drag) return; const c = cellAt(e); if (c < 0) return; drag.b = snap(drag.a, c); paintLines([drag.a, drag.b]); });
    const up = () => {
      if (!drag) return; const { a, b } = drag; drag = null;
      U.$$('.ws-cell.start', gEl).forEach(x => x.classList.remove('start'));
      if (a === b) {
        if (pending !== null && pending !== a) { const end = snap(pending, a); const p = pending; pending = null; if (!tryWord(p, end)) { ctx.sfx('bad'); paintLines(); } return; }
        pending = a; gEl.children[a].classList.add('start'); ctx.sfx('pop'); paintLines(); return;
      }
      pending = null; if (!tryWord(a, b)) { ctx.sfx('bad'); paintLines(); }
    };
    board.addEventListener('pointerup', up); board.addEventListener('pointercancel', () => { drag = null; paintLines(); });
    U.$('#wsHint', el).addEventListener('click', () => {
      const p = placed.find(x => !found.has(x.w)); if (!p) return; hints++;
      const c = gEl.children[p.cells[0]]; c.classList.add('start'); ctx.after(1500, () => c.classList.remove('start'));
      const w = U.$(`.ws-word[data-w="${p.w}"]`, el); if (w) { w.classList.add('flash'); ctx.after(1500, () => w.classList.remove('flash')); }
      ctx.toast(`Look for ${p.w} starting at the glowing letter`);
    });
    paintWords(); paintLines();
  }
});
})();
