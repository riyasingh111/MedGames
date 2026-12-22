/* 2048: swipe to slide tiles; equal tiles merge into their sum. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('merge-2048', `
.m2-board{position:relative;background:#BBA58F;border-radius:18px;padding:3%;box-shadow:0 6px 0 #8F7A64;touch-action:none;user-select:none;-webkit-user-select:none}
.m2-grid{position:relative;width:100%;height:100%}
.m2-cell,.m2-tile{position:absolute;width:22%;height:22%;border-radius:10%}
.m2-cell{background:rgba(238,228,218,.38)}
.m2-tile{display:grid;place-items:center;font-family:var(--font-display);font-weight:700;transition:left .11s ease-out,top .11s ease-out;z-index:2;box-shadow:0 4px 0 rgba(0,0,0,.12)}
.m2-tile.new{animation:m2new .2s ease-out}
.m2-tile.merged{animation:m2merge .2s ease-out;z-index:3}
@keyframes m2new{0%{transform:scale(.2)}100%{transform:scale(1)}}
@keyframes m2merge{50%{transform:scale(1.16)}}
@media (prefers-reduced-motion:reduce){.m2-tile{transition:none;animation:none!important}}
.m2-pad{display:grid;grid-template-columns:repeat(3,48px);gap:6px}
.m2-pad button{height:44px;border:0;border-radius:12px;background:var(--card);box-shadow:0 3px 0 var(--edge);font-size:1.2rem}
`);
const STY = { 2: ['#EEE4DA', '#776E65'], 4: ['#EDE0C8', '#776E65'], 8: ['#F2B179', '#fff'], 16: ['#F59563', '#fff'], 32: ['#F67C5F', '#fff'], 64: ['#F65E3B', '#fff'], 128: ['#EDCF72', '#fff'], 256: ['#EDCC61', '#fff'], 512: ['#EDC850', '#fff'], 1024: ['#9B5CF6', '#fff'], 2048: ['#FF4D5E', '#fff'] };
MBG.register('merge-2048', {
  run(el, ctx) {
    const N = 4; let tiles = [], nextId = 1, score = 0, moves = 0, won = false, undo = null, busy = false;
    el.innerHTML = `<div class="hud-row"><span class="pill" id="m2Best">Biggest 2</span><span class="pill">Swipe or use arrow keys</span></div>
      <div class="board-sq m2-board" id="m2Board" style="width:min(100%,460px,calc(100dvh - 300px))"><div class="m2-grid" id="m2Grid"></div></div>
      <div class="toolbar"><button class="cbtn white small" id="m2Undo" disabled>↶ Undo</button><div class="m2-pad" aria-label="Arrow buttons"><span></span><button data-d="up" aria-label="Up">▲</button><span></span><button data-d="left" aria-label="Left">◀</button><button data-d="down" aria-label="Down">▼</button><button data-d="right" aria-label="Right">▶</button></div><button class="cbtn white small" id="m2End">Finish</button></div>`;
    const grid = U.$('#m2Grid', el), board = U.$('#m2Board', el);
    let cells = ''; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells += `<div class="m2-cell" style="left:${c * 26}%;top:${r * 26}%"></div>`;
    grid.innerHTML = cells;
    const at = (r, c) => tiles.find(t => t.r === r && t.c === c && !t.dead);
    function spawn() {
      const free = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!at(r, c)) free.push([r, c]);
      if (!free.length) return; const [r, c] = free[Math.floor(ctx.rng() * free.length)];
      tiles.push({ id: nextId++, v: ctx.rng() < .9 ? 2 : 4, r, c, isNew: true });
    }
    function render() {
      const live = new Set();
      tiles.forEach(t => {
        live.add(t.id); let d = grid.querySelector(`[data-t="${t.id}"]`);
        if (!d) { d = document.createElement('div'); d.className = 'm2-tile'; d.dataset.t = t.id; grid.appendChild(d); }
        const st = STY[t.v] || ['#3C3A32', '#fff'];
        d.style.left = t.c * 26 + '%'; d.style.top = t.r * 26 + '%'; d.style.background = st[0]; d.style.color = st[1];
        d.style.fontSize = `calc(min(100vw, 460px) * ${t.v >= 1024 ? .065 : t.v >= 128 ? .08 : .1})`;
        d.textContent = t.v; d.classList.toggle('new', !!t.isNew); d.classList.toggle('merged', !!t.merged);
        t.isNew = false;
      });
      U.$$('.m2-tile', grid).forEach(d => { if (!live.has(+d.dataset.t)) d.remove(); });
      const big = Math.max(...tiles.map(t => t.v));
      U.$('#m2Best', el).textContent = 'Biggest ' + big; ctx.score(score); ctx.progress(`Moves ${moves}`);
    }
    function canMove() {
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const t = at(r, c); if (!t) return true; const R = at(r, c + 1), D = at(r + 1, c); if ((R && R.v === t.v) || (D && D.v === t.v)) return true; }
      return false;
    }
    function move(dir) {
      if (busy) return;
      const snap = { tiles: tiles.map(t => ({ ...t, merged: false, isNew: false })), score };
      tiles.forEach(t => { t.merged = false; });
      const vec = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] }[dir];
      let moved = false, gained = 0;
      for (let line = 0; line < N; line++) {
        const order = U.range(N).map(k => vec[1] === 1 || vec[0] === 1 ? N - 1 - k : k);
        const cells = order.map(k => vec[0] === 0 ? [line, k] : [k, line]);
        const list = cells.map(([r, c]) => at(r, c)).filter(Boolean);
        let slot = 0, prev = null;
        list.forEach(t => {
          if (prev && prev.v === t.v && !prev.merged) {
            const [r, c] = [prev.r, prev.c]; t.r = r; t.c = c; t.dead = true; prev.v *= 2; prev.merged = true; gained += prev.v; moved = true;
            MBG.sfx('merge', Math.log2(prev.v)); if (prev.v === 2048 && !won) { won = true; ctx.confetti(); ctx.say('2048! You did it! Keep going for a higher score!', 'wow'); }
          } else {
            const [r, c] = cells[slot]; if (t.r !== r || t.c !== c) moved = true; t.r = r; t.c = c; slot++; prev = t;
          }
        });
      }
      if (!moved) return;
      undo = snap; U.$('#m2Undo', el).disabled = false;
      score += gained; moves++; if (gained >= 64) ctx.cheer();
      busy = true; render();
      ctx.after(U.reduced() ? 0 : 120, () => {
        tiles = tiles.filter(t => !t.dead); spawn(); busy = false; render();
        if (!canMove()) ctx.after(600, finish);
      });
    }
    function finish() { const big = Math.max(...tiles.map(t => t.v)); ctx.end({ score, stats: [['Biggest tile', big], ['Moves', moves]], title: won ? 'You reached 2048!' : 'No more moves' }); }
    ctx.on(window, 'keydown', e => { const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (d) { e.preventDefault(); move(d); } });
    let sx = 0, sy = 0, tracking = false;
    board.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; tracking = true; board.setPointerCapture(e.pointerId); });
    board.addEventListener('pointerup', e => { if (!tracking) return; tracking = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); });
    el.querySelector('.m2-pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) move(b.dataset.d); });
    U.$('#m2Undo', el).addEventListener('click', e => { if (!undo || busy) return; tiles = undo.tiles; score = undo.score; moves = Math.max(0, moves - 1); undo = null; e.currentTarget.disabled = true; grid.querySelectorAll('.m2-tile').forEach(d => d.remove()); render(); });
    U.$('#m2End', el).addEventListener('click', finish);
    spawn(); spawn(); render();
  }
});
})();
