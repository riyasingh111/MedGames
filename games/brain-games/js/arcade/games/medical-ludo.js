/* Medical Ludo: classic ludo rules with ambulances. 1 player against bots, or 2 to 4 players in a live room.
   Every browser replays the same move list; dice come from the shared seed, so nobody can send a fake roll.
   Tokens: -1 = home yard, 0-50 = track, 51-55 = home lane, 56 = hospital (finished). */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('medical-ludo', `
.ld{width:min(560px,100%,calc(100dvh - 235px));min-width:280px;display:grid;gap:10px}
.ld svg.ld-b{display:block;width:100%;border-radius:16px;touch-action:manipulation;background:#fff}
.ld-tok{cursor:default;transition:transform .16s linear}.ld-tok.can{cursor:pointer}.ld-tok.can .ring{animation:ldr .6s infinite alternate}@keyframes ldr{from{opacity:.35}to{opacity:1}}
.ld-inv{border:2.5px solid #23409E;background:#23409E;color:#fff!important;border-radius:12px;padding:9px 14px;font:700 .98rem/1.15 var(--font-display);display:flex;gap:8px;align-items:center;text-decoration:none}.ld-inv .ic{width:24px;height:24px}
.ld-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.ld-pl{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:12px;padding:6px 10px;border:2px solid transparent;font:600 .92rem/1.1 var(--font-display);min-width:0}.ld-pl.on{border-color:var(--c)}.ld-pl i{width:14px;height:14px;border-radius:50%;background:var(--c);flex:none}.ld-pl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.ld-pl.out{opacity:.45}
.ld-ctl{display:flex;gap:12px;align-items:center;justify-content:center;min-height:70px}
.ld-die{width:64px;height:64px;border:0;border-radius:16px;background:#fff;box-shadow:0 5px 0 #C5CFDF,0 0 0 3px var(--c,#C5CFDF);padding:0;flex:none}.ld-die:disabled{opacity:.75}.ld-die.roll{animation:ldd .35s linear}@keyframes ldd{to{transform:rotate(360deg)}}.ld-die svg{width:100%;height:100%;display:block}
.ld-msg{font-weight:700;min-width:0}
@media (min-width:761px){.ld{width:min(560px,100%,calc(100dvh - 345px));min-width:330px}}
@media (prefers-reduced-motion:reduce){.ld-tok{transition:none}.ld-die.roll,.ld-tok.can .ring{animation:none}}
`);
const COL = ['#E5323C', '#1FA35A', '#F0A400', '#2F6BE8'], NAME = ['Red', 'Green', 'Yellow', 'Blue'], SEATS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
/* 52 track cells on a 15 x 15 board, starting at red's start cell, clockwise */
const TRACK = (() => { const p = []; const go = (x, y, dx, dy, n) => { for (let i = 0; i < n; i++) p.push([x + dx * i, y + dy * i]); };
  go(1, 6, 1, 0, 5); go(6, 5, 0, -1, 6); go(7, 0, 1, 0, 1); go(8, 0, 0, 1, 6); go(9, 6, 1, 0, 6); go(14, 7, 0, 1, 1); go(14, 8, -1, 0, 6); go(8, 9, 0, 1, 6); go(7, 14, -1, 0, 1); go(6, 14, 0, -1, 6); go(5, 8, -1, 0, 6); go(0, 7, 0, -1, 2); return p; })();
const LANE = [U.range(5).map(i => [1 + i, 7]), U.range(5).map(i => [7, 1 + i]), U.range(5).map(i => [13 - i, 7]), U.range(5).map(i => [7, 13 - i])];
const YARD = [[0, 0], [9, 0], [9, 9], [0, 9]], SAFE = [0, 8, 13, 21, 26, 34, 39, 47], PILL = [5, 18, 31, 44];
/* ---------- rules (pure, shared by all players) ---------- */
/** Colors by wish: first come, first served; everyone else gets the usual or the next free color. */
function colors(n, wishes) { const W = ['red', 'green', 'yellow', 'blue'], out = new Array(n).fill(-1), used = {}; for (let i = 0; i < n; i++) { const c = W.indexOf((wishes || [])[i]); if (c >= 0 && !used[c]) { used[c] = 1; out[i] = c; } } for (let i = 0; i < n; i++) if (out[i] < 0) { let c = SEATS[n][i]; if (used[c]) c = [(c + 2) % 4, 0, 1, 2, 3].find(q => !used[q]); used[c] = 1; out[i] = c; } return out; }
function create(seed, players, tokens, colorMap) { const map = colorMap || SEATS[players]; return { seed, n: players, map, tok: map.map(() => new Array(tokens).fill(-1)), turn: 0, k: 0, six: 0, out: map.map(() => false), order: [], over: false, dice: 0, log: [] }; }
const roll = s => 1 + Math.floor(U.rng((s.seed * 31 + s.k * 7919 + 17) >>> 0)() * 6);
const abs = (s, p, t) => (t + s.map[p] * 13) % 52;
function legal(s, p = s.turn, d = s.dice) { const o = []; s.tok[p].forEach((t, i) => { if (t === 56) return; if (t < 0) { if (d === 6) o.push(i); } else if (t + d <= 56) o.push(i); }); return o; }
function advance(s, ev) { // next player who can move; passes are automatic
  for (let guard = 0; guard < 400 && !s.over; guard++) { s.dice = roll(s); s.k++; if (s.dice === 6) s.six++; else s.six = 0; if (s.six === 3) { ev.push({ t: 'pass', p: s.turn, d: 6, why: 'Three sixes' }); s.six = 0; nextTurn(s); continue; } if (legal(s).length) { ev.push({ t: 'roll', p: s.turn, d: s.dice }); return; } ev.push({ t: 'pass', p: s.turn, d: s.dice }); if (s.dice !== 6) nextTurn(s); }
}
function nextTurn(s) { s.six = 0; for (let i = 0; i < s.n; i++) { s.turn = (s.turn + 1) % s.n; if (!s.out[s.turn] && !s.order.includes(s.turn)) return; } s.over = true; }
function best(s) { // move used by bots and for players who are away
  const p = s.turn, d = s.dice; let b = null, bv = -1e9; legal(s).forEach(i => { const t = s.tok[p][i], n = t < 0 ? 0 : t + d; let v = n; if (n === 56) v += 90; if (t < 0) v += 45; if (n < 51) { const a = abs(s, p, n); if (SAFE.includes(a)) v += 28; if (PILL.includes(a)) v += 14; s.tok.forEach((q, o) => { if (o !== p && !s.out[o]) q.forEach(x => { if (x >= 0 && x < 51) { const y = abs(s, o, x); if (y === a && !SAFE.includes(a)) v += 80; const gap = (a - y + 52) % 52; if (gap > 0 && gap < 7 && !SAFE.includes(a)) v -= 16; } }); }); } if (v > bv) { bv = v; b = i; } }); return b; }
function apply(s, seat, m, ev) {
  if (s.over) return false;
  if (m === 'left') { if (s.out[seat] || seat < 0 || seat >= s.n) return false; s.out[seat] = true; s.tok[seat] = s.tok[seat].map(t => t === 56 ? 56 : -1); ev.push({ t: 'left', p: seat }); const live = U.range(s.n).filter(i => !s.out[i] && !s.order.includes(i)); if (live.length <= 1) { live.forEach(i => s.order.push(i)); s.over = true; return true; } if (s.turn === seat) { nextTurn(s); advance(s, ev); } return true; }
  let i; if (m === 'auto') i = best(s); else { if (seat !== s.turn || !/^t[0-3]$/.test(m)) return false; i = +m[1]; } if (i == null || !legal(s).includes(i)) return false;
  const p = s.turn, d = s.dice, from = s.tok[p][i], to = from < 0 ? 0 : from + d; s.tok[p][i] = to; ev.push({ t: 'move', p, i, from, to }); let again = d === 6;
  if (to < 51) { const a = abs(s, p, to); if (!SAFE.includes(a)) s.tok.forEach((q, o) => { if (o !== p) q.forEach((x, j) => { if (x >= 0 && x < 51 && abs(s, o, x) === a) { q[j] = -1; again = true; ev.push({ t: 'hit', p, o, j, from: x }); } }); }); if (PILL.includes(a)) { again = true; ev.push({ t: 'pill', p }); } }
  if (to === 56) { again = true; ev.push({ t: 'home', p, i }); if (s.tok[p].every(t => t === 56)) { s.order.push(p); s.over = true; } }
  if (!s.over) { if (!again) nextTurn(s); advance(s, ev); } return true;
}
const progress = (s, p) => s.tok[p].reduce((a, t) => a + (t < 0 ? 0 : t + 1), 0);
MBG.ludo = { create, colors, apply, advance, legal, best, TRACK };
MBG.register('medical-ludo', {
  setup(el, o) {
    const S = o.state; S.ludo = Object.assign({ n: 2, col: 0, tok: 2 }, S.ludo); const c = S.ludo;
    const paint = () => { el.innerHTML = `<div><h3>Who do you play with?</h3><div class="pick-row">${[2, 3, 4].map(n => `<button type="button" data-n="${n}" aria-pressed="${c.n === n}">${MBG.icon('robot')}<span>${n - 1} bot${n > 2 ? 's' : ''}</span></button>`).join('')}<a class="ld-inv" href="play-together.htm?game=medical-ludo">${MBG.icon('users')}<span>Invite friends</span></a></div></div>
      <div><h3>Your color</h3><div class="wish-row">${COL.map((h, i) => `<button type="button" data-col="${i}" aria-pressed="${c.col === i}" style="--w:${h}" aria-label="${NAME[i]}"></button>`).join('')}</div></div>
      <div><h3>Ambulances each</h3><div class="pick-row">${[[2, 'Quick'], [4, 'Classic']].map(([n, t]) => `<button type="button" data-k="${n}" aria-pressed="${c.tok === n}"><span>${n}<small>${t}</small></span></button>`).join('')}</div></div>`; };
    paint(); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) c.n = +b.dataset.n; if (b.dataset.col) c.col = +b.dataset.col; if (b.dataset.k) c.tok = +b.dataset.k; o.save(); MBG.sound.play('pop'); paint(); });
  },
  run(el, ctx) {
    const link = ctx.room, tokens = ctx.mode === 'classic' ? 4 : 2, L = ctx.level || 1; const cfg = Object.assign({ n: 2, col: 0, tok: 2 }, ctx.state.ludo), players = link ? U.clamp(link.names.length, 2, 4) : cfg.n, me = link ? link.seat : 0;
    const names = link ? link.names : ['You', 'Dr. Bot', 'Nurse Bot', 'Medic Bot'].slice(0, players), s = create(ctx.seed, players, link ? tokens : cfg.tok, link ? colors(players, link.wishes) : U.range(players).map(i => (cfg.col + (players === 2 ? i * 2 : i)) % 4)), smart = Math.min(.98, .45 + L * .05);
    const color = p => COL[s.map[p]]; let applied = 0, sent = false, showing = false, rolled = false, queue = [], view = s.tok.map(t => t.slice()), shown = { turn: 0, dice: 0 }, finished = false, turnAt = performance.now();
    const cell = (x, y, f, extra = '') => `<rect x="${x}" y="${y}" width="1" height="1" fill="${f}" stroke="#9AA8C0" stroke-width=".035"/>${extra}`;
    const cross = (x, y) => `<path d="M${x + .39} ${y + .2}h.22v.19h.19v.22h-.19v.19h-.22v-.19h-.19v-.22h.19z" fill="#fff"/>`;
    let b = ''; YARD.forEach(([x, y], q) => { b += `<rect x="${x}" y="${y}" width="6" height="6" fill="${COL[q]}"/><rect x="${x + .9}" y="${y + .9}" width="4.200" height="4.200" rx=".7" fill="#fff"/>${[[1.9, 1.9], [4.1, 1.9], [1.9, 4.1], [4.1, 4.1]].map(([a, c]) => `<circle cx="${x + a}" cy="${y + c}" r=".62" fill="${COL[q]}" opacity=".28"/>`).join('')}`; });
    TRACK.forEach(([x, y], i) => { const st = i % 13 === 0, sf = SAFE.includes(i); b += cell(x, y, st ? COL[i / 13] : sf ? '#5B6B86' : PILL.includes(i) ? '#FFE7F0' : '#fff', sf ? cross(x, y) : PILL.includes(i) ? `<g transform="rotate(-35 ${x + .5} ${y + .5})"><rect x="${x + .16}" y="${y + .33}" width=".68" height=".34" rx=".17" fill="#fff" stroke="#D63A75" stroke-width=".05"/><path d="M${x + .5} ${y + .33}h-.17a.17.17 0 0 0 0 .34h.17z" fill="#D63A75"/></g>` : ''); }); LANE.forEach((l, q) => l.forEach(([x, y]) => { b += cell(x, y, COL[q]); }));
    b += `<path d="M6 6L7.500 7.500 6 9z" fill="${COL[0]}"/><path d="M6 6L7.500 7.500 9 6z" fill="${COL[1]}"/><path d="M9 6L7.500 7.500 9 9z" fill="${COL[2]}"/><path d="M6 9L7.500 7.500 9 9z" fill="${COL[3]}"/><circle cx="7.500" cy="7.500" r=".78" fill="#fff"/><path d="M7.270 6.950h.46v.32h.32v.46h-.32v.32h-.46v-.32h-.32v-.46h.32z" fill="#E5323C"/>`;
    el.innerHTML = `<div class="ld"><div class="ld-row" id="ldP"></div><svg class="ld-b" viewBox="-.06 -.06 15.120 15.120" id="ldB" role="group" aria-label="Ludo board">${b}<g id="ldT"></g></svg>
      <div class="ld-ctl"><button class="ld-die" id="ldD" aria-label="Roll the dice"></button><p class="ld-msg" id="ldM" aria-live="polite"></p></div></div>`;
    const T = U.$('#ldT', el), die = U.$('#ldD', el), msg = U.$('#ldM', el);
    const pips = d => { const P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[d] || []; return `<svg viewBox="0 0 30 30">${P.map(i => `<circle cx="${7 + i % 3 * 8}" cy="${7 + Math.floor(i / 3) * 8}" r="2.900" fill="${d === 1 ? '#E5323C' : '#1B2547'}"/>`).join('')}${d ? '' : '<text x="15" y="20" font-size="11" font-weight="700" text-anchor="middle" fill="#1B2547" font-family="Saira Condensed">Roll</text>'}</svg>`; };
    const xy = (p, i, t) => { const q = s.map[p]; if (t < 0) { const o = [[1.9, 1.9], [4.1, 4.1], [4.1, 1.9], [1.9, 4.1]][i]; return [YARD[q][0] + o[0], YARD[q][1] + o[1]]; } if (t === 56) { const o = [[-.85, 0], [0, -.85], [.85, 0], [0, .85]][q]; return [7.5 + o[0] + (i - 1.5) * (q % 2 ? .3 : 0), 7.5 + o[1] + (i - 1.5) * (q % 2 ? 0 : .3)]; } const c = t > 50 ? LANE[q][t - 51] : TRACK[(t + q * 13) % 52]; return [c[0] + .5, c[1] + .5]; };
    s.tok.forEach((t, p) => t.forEach((_, i) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'ld-tok'); g.dataset.p = p; g.dataset.i = i; g.innerHTML = `<g><circle class="ring" r=".56" fill="none" stroke="#1B2547" stroke-width=".12" opacity="0"/><circle r=".42" fill="${color(p)}" stroke="#fff" stroke-width=".09"/><circle r=".42" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".03"/><rect x="-.25" y="-.14" width=".5" height=".28" rx=".06" fill="#fff"/><path d="M-.04-.1h.08v.06h.06v.08h-.06v.06h-.08v-.06h-.06v-.08h.06z" fill="${color(p)}"/><circle cx="-.14" cy=".16" r=".06" fill="#1B2547"/><circle cx=".14" cy=".16" r=".06" fill="#1B2547"/><rect x="-.6" y="-.6" width="1.200" height="1.200" fill="transparent"/></g>`; T.appendChild(g);
      const act = () => { if (canMove(p, i)) choose(i); }; g.addEventListener('click', act); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }); }));
    const mine = () => !s.over && !showing && s.turn === me && !(link && me < 0), canMove = (p, i) => mine() && rolled && !sent && p === me && legal(s).includes(i);
    function paint() {
      const at = {}; view.forEach((t, p) => t.forEach((v, i) => { const k = xy(p, i, v).join(); (at[k] = at[k] || []).push([p, i]); }));
      U.$$('.ld-tok', T).forEach(g => { const p = +g.dataset.p, i = +g.dataset.i, [x, y] = xy(p, i, view[p][i]), grp = at[[x, y].join()], n = grp.length, k = grp.findIndex(q => q[0] === p && q[1] === i), sc = n > 1 ? .74 : 1, can = canMove(p, i); g.setAttribute('transform', `translate(${x + (n > 1 ? (k % 2 - .5) * .42 : 0)} ${y + (n > 2 ? (Math.floor(k / 2) - .5) * .42 : 0)}) scale(${sc})`); g.style.transform = ''; g.classList.toggle('can', can); g.style.display = s.out[p] ? 'none' : ''; if (can) { g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `Move ambulance ${i + 1}`); } else { g.removeAttribute('tabindex'); g.removeAttribute('role'); } });
      U.$('#ldP', el).innerHTML = names.map((n, p) => `<div class="ld-pl ${shown.turn === p && !s.over ? 'on' : ''} ${s.out[p] ? 'out' : ''}" style="--c:${color(p)}"><i></i><span>${U.esc(n)}${link && p === me ? ' (you)' : ''}</span><b>${view[p].filter(t => t === 56).length}/${view[p].length}</b></div>`).join('');
      die.style.setProperty('--c', color(shown.turn)); die.innerHTML = pips(shown.dice); die.disabled = !(mine() && !rolled); if (me >= 0) ctx.score(progress(s, me) + (s.order[0] === me ? 500 : 0));
    }
    const who = p => p === me ? 'You' : names[p];
    /* play events one after the other */
    function pump() {
      if (showing || finished) return; const e = queue.shift();
      if (!e) { if (s.over) { finish(); return; } turnReady(); return; }
      showing = true; const next = ms => ctx.after(U.reduced() ? Math.min(ms, 150) : ms, () => { showing = false; pump(); });
      if (e.t === 'pass') { shown = { turn: e.p, dice: e.d }; die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll'); msg.textContent = `${who(e.p)} rolled ${e.d}. ${e.why || 'No move'}.`; paint(); next(queue.length > 6 ? 200 : 620); }
      else if (e.t === 'roll') { shown = { turn: e.p, dice: 0 }; paint(); next(60); }
      else if (e.t === 'move') { const path = []; if (e.from < 0) path.push(0); else for (let q = e.from + 1; q <= e.to; q++) path.push(q); const hop = () => { if (!path.length) { showing = false; pump(); return; } view[e.p][e.i] = path.shift(); ctx.sfx('click'); paint(); ctx.after(queue.length > 12 ? 30 : 120, hop); }; hop(); }
      else if (e.t === 'hit') { view[e.o][e.j] = -1; ctx.sfx(e.o === me ? 'bad' : 'good'); msg.textContent = `${who(e.p)} sent ${e.o === me ? 'your' : names[e.o] + '’s'} ambulance back! Extra roll.`; paint(); next(800); }
      else if (e.t === 'pill') { ctx.sfx('coin'); msg.textContent = `Vitamin square! ${who(e.p)} ${e.p === me ? 'roll' : 'rolls'} again.`; next(600); }
      else if (e.t === 'home') { ctx.sfx('level'); msg.textContent = `${who(e.p)} reached the hospital!`; paint(); next(700); }
      else if (e.t === 'left') { view[e.p] = s.tok[e.p].slice(); msg.textContent = `${names[e.p]} left the game.`; paint(); next(700); }
    }
    function turnReady() {
      shown = { turn: s.turn, dice: 0 }; rolled = false; sent = false; turnAt = performance.now(); paint(); ctx.progress(s.turn === me ? 'Your turn' : names[s.turn]);
      if (s.turn === me) { msg.textContent = 'Your turn. Roll the dice!'; if (!link) die.focus({ preventScroll: true }); }
      else { msg.textContent = `${names[s.turn]} is playing…`; if (!link) ctx.after(420, () => { shown.dice = s.dice; die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll'); ctx.sfx('pop'); paint(); ctx.after(520, () => { const l = legal(s); local(s.turn, 't' + (ctx.rng() < smart ? best(s) : U.pick(l, ctx.rng))); }); }); }
    }
    die.addEventListener('click', () => { if (!mine() || rolled) return; rolled = true; shown.dice = s.dice; die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll'); ctx.sfx('pop'); const l = legal(s); paint(); const same = new Set(l.map(i => s.tok[me][i])).size === 1; if (same) ctx.after(450, () => { if (rolled && !sent) choose(l[0]); }); else msg.textContent = `You rolled ${s.dice}. Tap an ambulance to move.`; });
    function choose(i) { if (sent) return; sent = true; if (link) { link.send(applied, 't' + i); ctx.after(2500, () => { if (sent) { sent = false; paint(); sync(); } }); } else local(me, 't' + i); }
    function local(seat, m) { const ev = []; if (apply(s, seat, m, ev)) { queue.push(...ev); rolled = false; shown.dice = 0; pump(); } }
    function sync() { if (!link) return; const all = link.moves; let any = false; while (applied < all.length) { const m = all[applied++], ev = []; if (apply(s, m.s, m.m, ev)) { queue.push(...ev); any = true; } } if (any) { rolled = false; sent = false; pump(); } }
    function finish() {
      if (finished) return; finished = true; paint(); const rank = U.range(s.n).sort((a, c) => (s.order.indexOf(a) < 0 ? 9 : s.order.indexOf(a)) - (s.order.indexOf(c) < 0 ? 9 : s.order.indexOf(c)) || s.out[a] - s.out[c] || progress(s, c) - progress(s, a)); const place = me < 0 ? 0 : rank.indexOf(me) + 1; msg.textContent = `${who(rank[0])} ${rank[0] === me ? 'win' : 'wins'}!`;
      const score = place ? [0, 1000, 600, 350, 150][place] + progress(s, me) : 0, stats = place ? [['Place', ['', '1st', '2nd', '3rd', '4th'][place]], ['Winner', names[rank[0]]]] : [['Winner', names[rank[0]]]]; if (place === 1) ctx.sfx('win');
      ctx.after(1300, () => { if (place === 1) ctx.win({ stars: progress(s, rank[1]) < s.tok[0].length * 35 ? 3 : 2, score, stats }); else ctx.end({ score, title: place ? `You finished ${stats[0][1]}` : 'Game over', stats }); });
    }
    const ev = []; advance(s, ev); queue.push(...ev); paint(); pump();
    if (link) { ctx.onStop(link.subscribe(sync)); sync(); ctx.every(5000, () => { if (!s.over && me >= 0 && performance.now() - turnAt > 34000 && !showing && !s.out[me]) link.send(applied, 'auto'); }); }
    if (MBG.debug) MBG.debug.ludo = { s, choose, die, get st() { return { showing, rolled, sent, applied, q: queue.length, me }; } };
  }
});
})();
