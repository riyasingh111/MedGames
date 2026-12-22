/* Block Fit: fill the board with the given shapes. Each board is cut into pieces first, so a solution always exists. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('block-fit', `
.bf-board{display:grid;gap:3px;background:#0E1022;border-radius:16px;padding:8px;box-shadow:0 6px 0 #070814;touch-action:none;width:min(100%,420px,calc(100dvh - 380px));min-width:220px}
.bf-cell{aspect-ratio:1;border-radius:6px;background:#22264A}
.bf-cell.fill{background:var(--pc);box-shadow:inset 0 -4px 0 rgba(0,0,0,.2),inset 0 3px 0 rgba(255,255,255,.25);cursor:pointer}
.bf-cell.ok{background:rgba(43,196,107,.55)}.bf-cell.no{background:rgba(255,77,94,.5)}
.bf-tray{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:640px;touch-action:none}
.bf-piece{display:grid;gap:2px;padding:6px;border-radius:12px;background:var(--card);box-shadow:0 4px 0 var(--edge);border:0;cursor:grab;touch-action:none}
.bf-piece.sel{box-shadow:0 0 0 3px var(--orange),0 4px 0 var(--edge)}
.bf-piece i{width:var(--u);height:var(--u);border-radius:4px;display:block}
.bf-piece i.on{background:var(--pc);box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}
.bf-ghost{position:fixed;z-index:95;pointer-events:none;display:grid;gap:3px;opacity:.85}
.bf-ghost i{border-radius:6px;display:block}.bf-ghost i.on{background:var(--pc);box-shadow:inset 0 -4px 0 rgba(0,0,0,.2)}
`);
const PC = ['#FF4D5E', '#3D8BFF', '#FFC93C', '#2BC46B', '#9B5CF6', '#FF8A1F', '#14C2B3', '#FF5CA8', '#B8E04A'];
const norm = cells => { const mr = Math.min(...cells.map(c => c[0])), mc = Math.min(...cells.map(c => c[1])); return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
const rot = cells => norm(cells.map(([r, c]) => [c, -r]));
const flip = cells => norm(cells.map(([r, c]) => [r, -c]));
function partition(W, H, k, rng) {
  for (let tries = 0; tries < 400; tries++) {
    const own = new Array(W * H).fill(-1), seeds = U.shuffle(U.range(W * H), rng).slice(0, k), size = new Array(k).fill(1);
    seeds.forEach((s, i) => own[s] = i);
    let left = W * H - k, guard = 0;
    while (left > 0 && guard++ < 5000) {
      const order = U.shuffle(U.range(k), rng).sort((a, b) => size[a] - size[b]);
      let grown = false;
      for (const p of order) {
        const front = []; own.forEach((o, i) => { if (o !== p) return; const r = Math.floor(i / W), c = i % W; [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([rr, cc]) => { if (rr >= 0 && rr < H && cc >= 0 && cc < W && own[rr * W + cc] === -1) front.push(rr * W + cc); }); });
        if (!front.length || size[p] >= 6) continue;
        own[front[Math.floor(rng() * front.length)]] = p; size[p]++; left--; grown = true; break;
      }
      if (!grown) break;
    }
    if (left === 0 && size.every(s => s >= 2 && s <= 6)) return own;
  }
  return null;
}
MBG.register('block-fit', {
  partition,
  run(el, ctx) {
    const L = ctx.level;
    const [W, H, k] = L <= 3 ? [4, 4, 4] : L <= 8 ? [5, 4, 5] : L <= 15 ? [5, 5, 6] : L <= 25 ? [6, 5, 7] : [6, 6, 8];
    const own = partition(W, H, k, ctx.rng) || partition(W, H, k - 1, ctx.rng);
    const pieces = [];
    U.range(Math.max(...own) + 1).forEach(p => {
      const cells = []; own.forEach((o, i) => { if (o === p) cells.push([Math.floor(i / W), i % W]); });
      const mr = Math.min(...cells.map(c => c[0])), mc = Math.min(...cells.map(c => c[1]));
      let shape = norm(cells); const sol = { shape, r: mr, c: mc };
      if (L > 3) { const t = U.int(0, 3, ctx.rng); for (let i = 0; i < t; i++) shape = rot(shape); if (L > 12 && ctx.rng() < .4) shape = flip(shape); }
      pieces.push({ id: p, shape, color: PC[p % PC.length], placed: null, sol });
    });
    let board = new Array(W * H).fill(-1), sel = null, placements = 0, hints = 0, drag = null;
    el.innerHTML = `<div class="hud-row"><span class="pill">${W}×${H} board</span><span class="pill" id="bfLeft">${pieces.length} pieces left</span></div>
      <div class="bf-board" id="bfBoard" style="grid-template-columns:repeat(${W},1fr)"></div>
      <div class="toolbar"><button class="cbtn blue small" id="bfRot">⟳ Rotate</button><button class="cbtn blue small" id="bfFlip">⇋ Flip</button><button class="cbtn yellow small" id="bfHint">💡 Hint</button><button class="cbtn white small" id="bfReset">↻ Reset</button></div>
      <div class="bf-tray" id="bfTray"></div><p class="fine">Drag a piece onto the board. Tap a piece to select it, then Rotate or Flip.</p>`;
    const bEl = U.$('#bfBoard', el), tray = U.$('#bfTray', el);
    const fits = (shape, r0, c0, ignore) => shape.every(([r, c]) => { const R = r0 + r, C = c0 + c; return R >= 0 && R < H && C >= 0 && C < W && (board[R * W + C] === -1 || board[R * W + C] === ignore); });
    function place(p, r0, c0) { p.shape.forEach(([r, c]) => board[(r0 + r) * W + c0 + c] = p.id); p.placed = { r: r0, c: c0 }; }
    function unplace(p) { board = board.map(x => x === p.id ? -1 : x); p.placed = null; }
    function render(preview) {
      bEl.innerHTML = board.map((o, i) => { const p = pieces.find(x => x.id === o); let cls = o >= 0 ? 'fill' : ''; if (preview && preview.cells.has(i)) cls += preview.ok ? ' ok' : ' no'; return `<div class="bf-cell ${cls}" data-i="${i}" style="${p ? '--pc:' + p.color : ''}"></div>`; }).join('');
      const unit = Math.min(22, Math.max(14, Math.floor(window.innerWidth / 26)));
      tray.innerHTML = pieces.filter(p => !p.placed).map(p => { const h = Math.max(...p.shape.map(s => s[0])) + 1, w = Math.max(...p.shape.map(s => s[1])) + 1; const set = new Set(p.shape.map(s => s.join(',')));
        return `<button class="bf-piece ${sel === p.id ? 'sel' : ''}" data-p="${p.id}" style="grid-template-columns:repeat(${w},var(--u));--u:${unit}px;--pc:${p.color}" aria-label="Piece with ${p.shape.length} squares">${U.range(h * w).map(i => `<i class="${set.has(Math.floor(i / w) + ',' + (i % w)) ? 'on' : ''}"></i>`).join('')}</button>`; }).join('');
      const left = pieces.filter(p => !p.placed).length; U.$('#bfLeft', el).textContent = `${left} piece${left === 1 ? '' : 's'} left`; ctx.progress(`${pieces.length - left}/${pieces.length} placed`);
    }
    function check() {
      if (board.every(x => x >= 0)) { ctx.sfx('level'); const stars = hints ? 1 : placements <= pieces.length + 2 ? 3 : placements <= pieces.length * 2 ? 2 : 1;
        ctx.after(500, () => ctx.win({ stars, score: W * H * 15 + Math.max(0, 200 - placements * 10), stats: [['Pieces', pieces.length], ['Placements', placements], ['Hints', hints]] })); }
    }
    // dragging pieces from the tray
    function cellSize() { const c = bEl.querySelector('.bf-cell'); return c ? c.getBoundingClientRect().width : 40; }
    function anchorAt(x, y) { const b = bEl.getBoundingClientRect(), cs = (b.width - 16 - (W - 1) * 3) / W; const c = Math.round((x - b.left - 8) / (cs + 3)), r = Math.round((y - b.top - 8) / (cs + 3)); return [r, c]; }
    tray.addEventListener('pointerdown', e => {
      const btn = e.target.closest('.bf-piece'); if (!btn) return; e.preventDefault();
      const p = pieces.find(x => x.id === +btn.dataset.p); sel = p.id; tray.setPointerCapture(e.pointerId);
      const cs = cellSize(), h = Math.max(...p.shape.map(s => s[0])) + 1, w = Math.max(...p.shape.map(s => s[1])) + 1, set = new Set(p.shape.map(s => s.join(',')));
      const g = U.h(`<div class="bf-ghost" style="grid-template-columns:repeat(${w},${cs}px);--pc:${p.color}">${U.range(h * w).map(i => `<i class="${set.has(Math.floor(i / w) + ',' + (i % w)) ? 'on' : ''}" style="width:${cs}px;height:${cs}px"></i>`).join('')}</div>`);
      g.hidden = true; document.body.appendChild(g); drag = { p, g, sx: e.clientX, sy: e.clientY, moved: false, cs, h };
    });
    tray.addEventListener('pointermove', e => {
      if (!drag) return; const d = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy); if (d > 6) drag.moved = true; if (!drag.moved) return;
      const gx = e.clientX - drag.cs / 2, gy = e.clientY - drag.cs * (drag.h + .6); drag.g.hidden = false; drag.g.style.left = gx + 'px'; drag.g.style.top = gy + 'px';
      const [r, c] = anchorAt(gx, gy); const ok = fits(drag.p.shape, r, c); const cells = new Set(drag.p.shape.map(([a, b]) => (r + a) * W + c + b).filter((v, i) => { const [a, b] = drag.p.shape[i]; return r + a >= 0 && r + a < H && c + b >= 0 && c + b < W; }));
      drag.at = [r, c, ok]; render({ cells, ok });
    });
    const endDrag = () => {
      if (!drag) return; const d = drag; drag = null; d.g.remove();
      if (d.moved && d.at && d.at[2]) { place(d.p, d.at[0], d.at[1]); placements++; sel = null; ctx.sfx('pop'); }
      else if (d.moved) ctx.sfx('bad');
      render(); check();
    };
    tray.addEventListener('pointerup', endDrag); tray.addEventListener('pointercancel', endDrag);
    bEl.addEventListener('click', e => {
      const c = e.target.closest('.bf-cell'); if (!c) return; const o = board[+c.dataset.i];
      if (o >= 0) { unplace(pieces.find(x => x.id === o)); sel = o; ctx.sfx('swoosh'); render(); return; }
      if (sel !== null) { // tap-to-place: put the selected piece with its first square here
        const p = pieces.find(x => x.id === sel), i = +c.dataset.i, r = Math.floor(i / W) - p.shape[0][0], cc = i % W - p.shape[0][1];
        if (fits(p.shape, r, cc)) { place(p, r, cc); placements++; sel = null; ctx.sfx('pop'); render(); check(); } else ctx.sfx('bad');
      }
    });
    const transform = fn => { const p = pieces.find(x => x.id === sel && !x.placed) || pieces.find(x => !x.placed); if (!p) return; sel = p.id; p.shape = fn(p.shape); ctx.sfx('click'); render(); };
    U.$('#bfRot', el).addEventListener('click', () => transform(rot));
    U.$('#bfFlip', el).addEventListener('click', () => transform(flip));
    U.$('#bfReset', el).addEventListener('click', () => { pieces.forEach(p => p.placed = null); board.fill(-1); sel = null; render(); });
    U.$('#bfHint', el).addEventListener('click', () => {
      const p = pieces.find(x => !x.placed || x.placed.r !== x.sol.r || x.placed.c !== x.sol.c || x.shape.join() !== x.sol.shape.join()); if (!p) return; hints++;
      if (p.placed) unplace(p);
      pieces.forEach(q => { if (q.placed && q.shape.some(([r, c]) => p.sol.shape.some(([a, b]) => q.placed.r + r === p.sol.r + a && q.placed.c + c === p.sol.c + b))) unplace(q); });
      p.shape = p.sol.shape; place(p, p.sol.r, p.sol.c); ctx.sfx('swoosh'); render(); check();
    });
    render();
  }
});
})();
