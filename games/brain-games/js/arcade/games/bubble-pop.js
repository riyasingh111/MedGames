/* Bubble Shooter: rescue every trapped Nuri before the shots run out.
   Match 3+ of a color. Candy gives bonus points, bombs blast, three hits in a row load a fireball.
   Bubbles at the fire line burn a life. Three lives, then the level ends. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('bubble-pop', `
.bp-wrap{position:relative;width:min(100%,460px,calc((100dvh - 206px) / 1.42));min-width:250px}
.bp-wrap canvas{width:100%;aspect-ratio:1/1.42;display:block;border-radius:18px;touch-action:none;cursor:crosshair;background:#3E8FE0}
.bp-hud{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.bp-hud .pill{padding:5px 12px}
`);
const COLS = ['#FF4D5E', '#FFC93C', '#3D8BFF', '#2BC46B', '#9B5CF6', '#FF8A1F'];
const SYM = ['●', '■', '▲', '★', '◆', '✚'];
const BOMB = 20, FIRE = 30; // cell codes: 0-5 color, 10-15 candy of that color, 20 bomb
const img = (mood) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MBG.art.nuri({ mood, static: true }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" ')); return i; };
MBG.register('bubble-pop', {
  twists: [['bombs', 'Bomb day', 'Many bombs hide in the wall. Pop next to them for a big bang.'], ['few', 'Few shots', 'Only four colors, but not many shots. Make each one count.'], ['press', 'The ceiling comes down', 'It moves after every second miss. You get more shots.'], ['rescue', 'The big rescue', 'Ten friends are trapped today. Free them all.']],
  run(el, ctx) {
    const L = ctx.level || 1, C = 10;
    const TW = ctx.twist, nColors = TW === 'few' ? 4 : Math.min(6, 4 + Math.floor(L / 4)), nRows = Math.min(10, 6 + Math.floor(L / 3)), nNuri = TW === 'rescue' ? 10 : Math.min(8, 3 + Math.floor(L / 3)), nBomb = TW === 'bombs' ? 8 : Math.min(4, Math.floor((L + 2) / 3));
    const SHOTS = Math.round(Math.max(20, 14 + nRows + nNuri * 3 - Math.min(10, Math.floor(L / 3))) * (TW === 'few' ? .75 : 1)) + (TW === 'press' ? 10 : 0), MISS = TW === 'press' ? 2 : Math.max(3, 5 - Math.floor(L / 6));
    el.innerHTML = `<div class="bp-hud"><span class="pill hearts" id="bpLives" aria-label="Lives"></span><span class="pill" id="bpShots"></span><span class="pill" id="bpSaved"></span></div>
      <div class="bp-wrap"><canvas id="bpCv" aria-label="Bubble shooter board. Drag to aim, let go to shoot."></canvas></div>
      <p class="fine" id="bpTip">Pop bubbles around the trapped Nuris to set them free. Tap the small bubble to swap.</p>`;
    const cv = U.$('#bpCv', el), g = cv.getContext('2d'), happy = img('wow'), scared = img('oops');
    let W, H, R, D, dpr, maxRows, rows = [], parity = 0, shot = null, cur, next, aim = -Math.PI / 2, score = 0, misses = 0, fx = [], over = false, paused = false, aiming = false;
    let lives = 3, shots = SHOTS, saved = 0, popped = 0, streak = 0, burn = 0, shake = 0, nuris = new Set();
    const key = (r, c) => r + ',' + c, sh = r => ((r + parity) % 2) === 1, pos = (r, c) => [R + c * D + (sh(r) ? R : 0), R + r * D * .866];
    const colOf = v => v >= 10 && v < 20 ? v - 10 : v;
    const get = (r, c) => rows[r] ? rows[r][c] : -1;
    function size() { const k = W || 0; dpr = Math.min(2, window.devicePixelRatio || 1); const w = cv.clientWidth || 340; cv.width = w * dpr; cv.height = w * 1.42 * dpr; W = cv.width; H = cv.height; R = W / 21; D = R * 2; maxRows = 12; if (shot && k) { shot.x *= W / k; shot.y *= W / k; shot.vx *= W / k; shot.vy *= W / k; } }
    // Colors come in clumps, so there is always something to pop
    const rnd = () => Math.floor(ctx.rng() * nColors);
    function newRow(above) { let last = rnd(); return U.range(C).map(c => { const k = ctx.rng(); if (k > .3) last = above && k > .72 && above[c] >= 0 && above[c] < BOMB ? colOf(above[c]) : rnd(); return ctx.rng() < .06 ? last + 10 : last; }); }
    function init() {
      size(); rows = []; for (let r = 0; r < nRows; r++) rows.push(newRow(rows[r - 1]));
      const spots = U.shuffle(U.range(nRows * C).filter(i => { const r = Math.floor(i / C); return r < nRows - 1; }), ctx.rng);
      while (nuris.size < nNuri) { const i = spots.pop(), r = Math.floor(i / C), c = i % C; if (![...nuris].some(k => { const [a, b] = k.split(',').map(Number); return Math.abs(a - r) + Math.abs(b - c) < 2; }) || spots.length < 5) { nuris.add(key(r, c)); rows[r][c] = colOf(rows[r][c]); } }
      for (let k = 0; k < nBomb; k++) { const i = spots.pop(); if (i == null) break; const r = Math.floor(i / C), c = i % C; if (!nuris.has(key(r, c))) rows[r][c] = BOMB; }
      cur = pickColor(); next = pickColor(); hud();
    }
    function pickColor() { const s = new Set(); const low = rows.slice(-4); low.forEach(r => r.forEach(v => { if (v >= 0 && v < BOMB) s.add(colOf(v)); })); const a = [...s]; return a.length ? a[Math.floor(ctx.rng() * a.length)] : rnd(); }
    function nbrs(r, c) { const o = [[r, c - 1], [r, c + 1]], d = sh(r) ? [0, 1] : [-1, 0]; [r - 1, r + 1].forEach(rr => d.forEach(k => o.push([rr, c + k]))); return o.filter(([a, b]) => a >= 0 && b >= 0 && b < C); }
    const shooter = () => [W / 2, H - D * 1.25];
    function hud() {
      U.$('#bpLives', el).textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 3 - lives)); U.$('#bpShots', el).textContent = `Shots ${shots}`; U.$('#bpShots', el).classList.toggle('warn', shots <= 5);
      U.$('#bpSaved', el).textContent = `Saved ${saved}/${nNuri}`; ctx.progress(`${saved}/${nNuri} saved`);
    }
    function shoot() {
      if (shot || over || paused || shots <= 0) return; const [x, y] = shooter(), sp = W * 1.75;
      shot = { x, y, vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, c: cur, hits: 0 }; cur = next; next = pickColor(); shots--; ctx.sfx('swoosh'); hud();
    }
    function free(r, c) { // a Nuri escapes
      const k = key(r, c); if (!nuris.has(k)) return; nuris.delete(k); saved++; score += 250; const [x, y] = pos(r, c); fx.push({ x, y, t: 0, kind: 'nuri', vy: -H * .25, vx: (x < W / 2 ? -1 : 1) * W * .08 }); ctx.sfx('coin'); text(x, y, 'Free! +250');
    }
    const text = (x, y, s, c = '#fff') => fx.push({ x, y, t: 0, kind: 'text', s, c: c });
    function kill(r, c, kind) {
      const v = get(r, c); if (v < 0) return 0; const [x, y] = pos(r, c); let pts = kind === 'drop' ? 20 : 10;
      if (v >= 10 && v < 20) { pts += 50; for (let i = 0; i < 6; i++) fx.push({ x, y, t: 0, kind: 'spark', vx: Math.cos(i) * W * .3, vy: Math.sin(i) * W * .3, col: COLS[colOf(v)] }); }
      if (nuris.has(key(r, c))) free(r, c);
      fx.push({ x, y, v, t: 0, vy: 0, kind }); rows[r][c] = -1; popped++; score += pts;
      if (v === BOMB) blast(r, c); return 1;
    }
    function blast(r, c) {
      const [x, y] = pos(r, c); fx.push({ x, y, t: 0, kind: 'blast' }); shake = .35; ctx.sfx('bad'); score += 40;
      for (let a = r - 2; a <= r + 2; a++) for (let b = 0; b < C; b++) if (get(a, b) >= 0) { const [px, py] = pos(a, b); if (Math.hypot(px - x, py - y) < D * 2.05) kill(a, b, 'pop'); }
    }
    function dropLoose() {
      const keep = new Set(), q = []; (rows[0] || []).forEach((v, b) => { if (v >= 0) { keep.add(key(0, b)); q.push([0, b]); } });
      while (q.length) { const [a, b] = q.pop(); nbrs(a, b).forEach(([x, y]) => { if (!keep.has(key(x, y)) && get(x, y) >= 0) { keep.add(key(x, y)); q.push([x, y]); } }); }
      let n = 0; rows.forEach((row, a) => row.forEach((v, b) => { if (v >= 0 && !keep.has(key(a, b))) { if (v === BOMB) rows[a][b] = 0; n += kill(a, b, 'drop'); } })); return n;
    }
    function settle(hit, n) {
      if (hit) { const d = dropLoose(); streak++; if (n + d > 5) { score += (n + d - 5) * 15; ctx.cheer(); } ctx.sfx('merge', Math.min(8, n)); if (streak === 3) { cur = FIRE; streak = 0; text(W / 2, H * .72, 'Fireball!', '#FFE08A'); ctx.sfx('good'); } }
      else { misses++; streak = 0; ctx.sfx('pop'); }
      while (rows.length && rows[rows.length - 1].every(v => v < 0)) rows.pop();
      ctx.score(score);
      if (!nuris.size) return win();
      if (misses >= MISS) { misses = 0; const n2 = new Set(); nuris.forEach(k => { const [a, b] = k.split(','); n2.add(key(+a + 1, b)); }); nuris = n2; rows.unshift(newRow(rows[0])); parity ^= 1; ctx.toast('A new row slides in!', 1200); }
      const present = new Set(rows.flat().filter(v => v >= 0 && v < BOMB).map(colOf)); if (cur < 10 && !present.has(cur)) cur = pickColor(); if (!present.has(next)) next = pickColor();
      hud(); if (rows.length > maxRows) lose(true); else if (shots <= 0) lose(false);
    }
    function snap() {
      const s = shot; shot = null; if (s.c === FIRE) { settle(s.hits > 0, s.hits); return; }
      let best = null, bd = Infinity; const r0 = Math.max(0, Math.round((s.y - R) / (D * .866)));
      for (let r = Math.max(0, r0 - 1); r <= r0 + 1; r++) for (let c = 0; c < C; c++) { if (get(r, c) >= 0) continue; const [px, py] = pos(r, c), d = Math.hypot(px - s.x, py - s.y); if ((r === 0 || nbrs(r, c).some(([a, b]) => get(a, b) >= 0)) && d < bd) { bd = d; best = [r, c]; } }
      if (!best) best = [0, U.clamp(Math.round((s.x - R) / D), 0, C - 1)];
      const [r, c] = best; while (rows.length <= r) rows.push(new Array(C).fill(-1)); rows[r][c] = s.c;
      const bombs = nbrs(r, c).filter(([a, b]) => get(a, b) === BOMB);
      const seen = new Set([key(r, c)]), st = [[r, c]], cl = [];
      while (st.length) { const [a, b] = st.pop(); cl.push([a, b]); nbrs(a, b).forEach(([x, y]) => { const v = get(x, y); if (!seen.has(key(x, y)) && v >= 0 && v < BOMB && colOf(v) === s.c) { seen.add(key(x, y)); st.push([x, y]); } }); }
      if (cl.length >= 3) { cl.forEach(([a, b]) => { nbrs(a, b).forEach(([x, y]) => { if (nuris.has(key(x, y)) && !seen.has(key(x, y))) kill(x, y, 'pop'); }); }); cl.forEach(([a, b]) => kill(a, b, 'pop')); }
      if (bombs.length) { bombs.forEach(([a, b]) => kill(a, b, 'pop')); if (get(r, c) >= 0) kill(r, c, 'pop'); }
      settle(cl.length >= 3 || bombs.length > 0, cl.length);
    }
    function win() {
      over = true; const bonus = shots * 30 + lives * 200; score += bonus; hud(); rows.forEach((row, a) => row.forEach((v, b) => { if (v >= 0) { const [x, y] = pos(a, b); fx.push({ x, y, v, t: -Math.random() * .5, vy: 0, kind: 'drop' }); } })); rows = [];
      ctx.score(score); ctx.sfx('win'); ctx.say('You saved every Nuri!', 'wow'); text(W / 2, H * .45, 'All free!', '#FFE08A');
      ctx.after(1500, () => ctx.win({ stars: lives === 3 && shots >= SHOTS * .2 ? 3 : lives >= 2 ? 2 : 1, score, stats: [['Nuris saved', nNuri], ['Shots left', shots], ['Bubbles popped', popped]] }));
    }
    function refill(fire) {
      if (fire) { while (rows.length > maxRows - 4) { const row = rows.pop(), r = rows.length; row.forEach((v, c) => { if (nuris.has(key(r, c))) { rows.push(row); } }); if (rows.length > r) break; } while (rows.length > maxRows - 2) { rows.shift(); parity ^= 1; const n2 = new Set(); nuris.forEach(k => { const [a, b] = k.split(',').map(Number); if (a > 0) n2.add(key(a - 1, b)); else { saved++; score += 100; } }); nuris = n2; } }
      if (shots < 8) shots = 10; misses = 0; hud(); if (!nuris.size) win();
    }
    function lose(fire) {
      lives--; burn = 1.3; shake = .4; streak = 0; ctx.sfx('bad'); hud();
      ctx.say(fire ? 'Ouch, hot! The bubbles reached the fire line!' : 'Out of shots! That costs a life.', 'oops');
      if (lives > 0) { paused = true; ctx.toast(`${fire ? 'Burned!' : 'Out of shots!'} ${lives} ${lives === 1 ? 'life' : 'lives'} left. +10 shots`); ctx.after(900, () => { paused = false; refill(fire); }); return; }
      paused = true;
      ctx.after(900, () => ctx.revive({ title: 'Nuri got burned!', text: 'Watch a short ad for one more life and 10 extra shots.', yes: () => { lives = 1; paused = false; refill(true); }, no: () => { over = true; ctx.end({ score, title: 'Nuri got burned!', stats: [['Nuris saved', `${saved}/${nNuri}`], ['Bubbles popped', popped]] }); } }));
    }
    /* ---------- drawing ---------- */
    function ball(x, y, v, r = R * .95, a = 1) {
      g.globalAlpha = a;
      if (v === BOMB) { g.fillStyle = '#273046'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .22, 0, 7); g.fill(); g.strokeStyle = '#C98A3B'; g.lineWidth = r * .16; g.beginPath(); g.moveTo(x + r * .4, y - r * .7); g.quadraticCurveTo(x + r * .6, y - r * 1.15, x + r * .95, y - r); g.stroke(); g.fillStyle = '#FFB02E'; g.beginPath(); g.arc(x + r * .95, y - r, r * .2 * (1 + Math.sin(performance.now() / 90) * .3), 0, 7); g.fill(); g.globalAlpha = 1; return; }
      if (v === FIRE) { const k = performance.now() / 80; [['#FF5A1F', 1.25], ['#FFB02E', .95], ['#FFF1B8', .55]].forEach(([c, s], i) => { g.fillStyle = c; g.beginPath(); g.arc(x + Math.sin(k + i) * r * .08, y, r * s, 0, 7); g.fill(); }); g.globalAlpha = 1; return; }
      const c = colOf(v), col = COLS[c], candy = v >= 10 && v < 20;
      if (candy) { g.fillStyle = col; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(x + s * r * .7, y); g.lineTo(x + s * r * 1.12, y - r * .5); g.lineTo(x + s * r * 1.12, y + r * .5); g.fill(); }); }
      const q = candy ? r * .82 : r; g.fillStyle = col; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill();
      if (candy) { g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = q * .3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * q * .75 - q * .5, y + q); g.quadraticCurveTo(x + i * q * .75 + q * .1, y, x + i * q * .75 + q * .5, y - q); g.stroke(); } g.restore(); }
      else { g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(x, y, q, .3, 2.8); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - q * .32, y - q * .42, q * .28, q * .17, -.6, 0, 7); g.fill();
      if (MBG.state.settings.shapes && !candy) { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `700 ${q * .75}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SYM[c], x, y + q * .08); }
      g.globalAlpha = 1;
    }
    const sprite = (im, x, y, s, rot = 0) => { if (!im.complete || !im.naturalWidth) return; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); };
    function draw(t) {
      g.save(); if (shake > 0 && !U.reduced()) g.translate((Math.random() - .5) * R * shake * 1.6, (Math.random() - .5) * R * shake * 1.6);
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#6EC1F7'); bg.addColorStop(1, '#2F74C8'); g.fillStyle = bg; g.fillRect(-20, -20, W + 40, H + 40);
      const lineY = R + (maxRows - .4) * D * .866, danger = rows.length > maxRows - 3;
      for (let i = 0; i < 15; i++) { const x = (i + .5) * W / 15, h = R * (burn > 0 ? 3.2 : danger ? 1.3 : .75) * (.75 + .25 * Math.sin(t / 110 + i * 1.7)); g.fillStyle = i % 2 ? '#FF7A2E' : '#FFB02E'; g.globalAlpha = burn > 0 ? .95 : .75; g.beginPath(); g.moveTo(x - W / 30, lineY); g.quadraticCurveTo(x - W / 60, lineY - h * .5, x, lineY - h); g.quadraticCurveTo(x + W / 60, lineY - h * .5, x + W / 30, lineY); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = '#8A3B1C'; g.fillRect(0, lineY, W, R * .22);
      rows.forEach((row, r) => row.forEach((v, c) => { if (v < 0) return; const [x, y] = pos(r, c); if (nuris.has(key(r, c))) { ball(x, y, v, R * .98, .55); sprite(scared, x, y, R * 1.75, Math.sin(t / 180 + c) * .1); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = R * .1; g.beginPath(); g.arc(x, y, R * .96, 0, 7); g.stroke(); } else ball(x, y, v); }));
      const [sx, sy] = shooter();
      if (!over && !paused) { let x = sx, y = sy, vx = Math.cos(aim), vy = Math.sin(aim), len = H * .95; g.fillStyle = 'rgba(255,255,255,.85)'; let step = D * .62, acc = (t / 14) % step; outer: for (let k = 0; k < 160 && len > 0; k++) { const s = Math.min(D * .12, len); x += vx * s; y += vy * s; len -= s; acc += s; if (x < R) { x = R; vx = -vx; } if (x > W - R) { x = W - R; vx = -vx; } if (y < R) break; for (let r = rows.length - 1; r >= 0; r--) for (let c = 0; c < C; c++) if (rows[r][c] >= 0) { const [px, py] = pos(r, c); if (Math.hypot(px - x, py - y) < D * .86) break outer; } if (acc >= step) { acc -= step; g.beginPath(); g.arc(x, y, R * .16, 0, 7); g.fill(); } } }
      sprite(burn > 0 ? scared : happy, sx - D * 3, sy + R * .1 - Math.abs(Math.sin(t / 420)) * R * .25, D * 2.1, burn > 0 ? Math.sin(t / 40) * .15 : 0);
      g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(sx, sy, R * 1.55, 0, 7); g.fill(); if (!shot && shots > 0) ball(sx, sy, cur);
      const nx = sx + D * 2.6, ny = sy + R * .2; if (shots > 1) ball(nx, ny, next, R * .68); g.fillStyle = '#fff'; g.font = `600 ${R * .62}px "Saira Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('swap', nx, ny + R * 1.4);
      if (shot) ball(shot.x, shot.y, shot.c);
      fx.forEach(f => {
        if (f.t < 0) { if (f.kind === 'drop') ball(f.x, f.y, f.v); return; }
        if (f.kind === 'pop') ball(f.x, f.y, f.v, R * (1 + f.t * 1.6), Math.max(0, 1 - f.t * 4)); else if (f.kind === 'drop') ball(f.x, f.y, f.v, R * .95, Math.max(0, 1 - f.t * .8));
        else if (f.kind === 'nuri') sprite(happy, f.x, f.y, D * (1 + f.t * .4), Math.sin(f.t * 12) * .2);
        else if (f.kind === 'blast') { g.globalAlpha = Math.max(0, 1 - f.t * 2.6); g.fillStyle = '#FFB02E'; g.beginPath(); g.arc(f.x, f.y, D * (.6 + f.t * 5), 0, 7); g.fill(); g.fillStyle = '#FFF1B8'; g.beginPath(); g.arc(f.x, f.y, D * (.3 + f.t * 3), 0, 7); g.fill(); g.globalAlpha = 1; }
        else if (f.kind === 'spark') { g.globalAlpha = Math.max(0, 1 - f.t * 2); g.fillStyle = f.col; g.beginPath(); g.arc(f.x, f.y, R * .28, 0, 7); g.fill(); g.globalAlpha = 1; }
        else if (f.kind === 'text') { g.globalAlpha = Math.max(0, 1 - f.t); g.font = `700 ${R * 1.25}px "Saira Condensed", sans-serif`; g.textAlign = 'center'; g.lineWidth = R * .28; g.strokeStyle = 'rgba(16,24,60,.65)'; const x = U.clamp(f.x, W * .2, W * .8); g.strokeText(f.s, x, f.y - f.t * D * 2); g.fillStyle = f.c; g.fillText(f.s, x, f.y - f.t * D * 2); g.globalAlpha = 1; }
      });
      if (burn > 0) { g.fillStyle = `rgba(255,70,30,${Math.min(.35, burn * .3)})`; g.fillRect(-20, -20, W + 40, H + 40); }
      g.restore();
    }
    function step(dt, t) {
      if (shot) { const n = 6; for (let k = 0; k < n && shot; k++) {
        shot.x += shot.vx * dt / n; shot.y += shot.vy * dt / n; if (shot.x < R) { shot.x = R; shot.vx = -shot.vx; } if (shot.x > W - R) { shot.x = W - R; shot.vx = -shot.vx; }
        if (shot.y <= R) { snap(); break; } let hit = null; for (let r = 0; r < rows.length && !hit; r++) for (let c = 0; c < C; c++) if (rows[r][c] >= 0) { const [x, y] = pos(r, c); if (Math.hypot(x - shot.x, y - shot.y) < D * .87) { hit = [r, c]; break; } }
        if (hit) { if (shot.c === FIRE) { shot.hits += kill(hit[0], hit[1], 'pop'); if (shot.hits > 7) snap(); } else snap(); } } }
      burn = Math.max(0, burn - dt); shake = Math.max(0, shake - dt);
      fx.forEach(f => { f.t += dt; if (f.t < 0) return; if (f.kind === 'drop') { f.vy += H * 2.2 * dt; f.y += f.vy * dt; } if (f.kind === 'nuri' || f.kind === 'spark') { f.x += f.vx * dt; f.y += f.vy * dt; } }); fx = fx.filter(f => f.t < 1.4 && f.y < H + D);
      draw(t); return true;
    }
    const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * (W / b.width), (e.clientY - b.top) * (H / b.height)]; };
    function setAim(e) { const [x, y] = pt(e), [sx, sy] = shooter(); let a = Math.atan2(y - sy, x - sx); if (a > -.14 && a < Math.PI / 2) a = -.14; if (a > Math.PI / 2 || a < -Math.PI + .14) a = -Math.PI + .14; aim = a; }
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const [x, y] = pt(e), [sx, sy] = shooter(); if (Math.hypot(x - (sx + D * 2.6), y - (sy + R * .3)) < R * 1.7) { if (cur !== FIRE) { [cur, next] = [next, cur]; ctx.sfx('click'); } return; } try { cv.setPointerCapture(e.pointerId); } catch (x) {} aiming = true; setAim(e); });
    cv.addEventListener('pointermove', e => { if (aiming || e.pointerType === 'mouse') setAim(e); });
    cv.addEventListener('pointerup', e => { if (!aiming) return; aiming = false; setAim(e); shoot(); });
    cv.addEventListener('pointercancel', () => { aiming = false; });
    ctx.on(window, 'keydown', e => { if (e.key === 'ArrowLeft') aim = Math.max(-Math.PI + .14, aim - .06); else if (e.key === 'ArrowRight') aim = Math.min(-.14, aim + .06); else if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest && e.target.closest('.ask')) return; e.preventDefault(); shoot(); } });
    ctx.on(window, 'resize', size); init(); ctx.tense(() => [lives / 5, shots / 18]); ctx.loop(step);
    if (MBG.debug) MBG.debug.bubble = { get s() { return { rows, nuris: [...nuris], lives, shots, saved, over, paused, misses }; }, set shots(n) { shots = n; hud(); }, aim(a) { aim = a; }, shoot, lose };
  }
});
})();
