/* Germs On Me: germs land on your own skin in the camera picture. Scrub them off with your hands.
   Green = one scrub. Purple splits in two if you wait. Orange hops around. Blue = helpful skin bacteria, leave them alone. */
(function(){
const MBG = window.MBG, U = MBG.util, cam = MBG.cam, mix = cam.mix, TAU = Math.PI * 2;
/* places on the body: id, hand that can't reach, position */
const HD = (v, x, y) => { const h = v.head(); if (!h || h.v < .4) return null; const c = Math.cos(h.tilt), s = Math.sin(h.tilt); return { x: h.x + (x * c - y * s) * h.w, y: h.y + (x * s + y * c) * h.w }; };
const M = (v, a, b, k) => v.ok(a) && v.ok(b) ? mix(v.p[a], v.p[b], k) : null;
const TR = (v, x, y) => { if (!v.ok(11) || !v.ok(12)) return null; const a = v.p[11], b = v.p[12], w = Math.hypot(a.x - b.x, a.y - b.y), c = mix(a, b, .5); return { x: c.x + x * w, y: c.y + y * w }; };
const SPOTS = [['forehead', '', v => HD(v, 0, -.42)], ['left cheek', '', v => HD(v, .32, .22)], ['right cheek', '', v => HD(v, -.32, .22)], ['chin', '', v => HD(v, 0, .62)], ['neck', '', v => TR(v, 0, -.16)], ['chest', '', v => TR(v, .14, .3)], ['chest', '', v => TR(v, -.18, .42)], ['belly', '', v => TR(v, 0, .8)],
  ['left shoulder', 'L', v => v.ok(11) && v.p[11]], ['right shoulder', 'R', v => v.ok(12) && v.p[12]], ['left arm', 'L', v => M(v, 11, 13, .6)], ['right arm', 'R', v => M(v, 12, 14, .6)], ['left forearm', 'L', v => M(v, 13, 15, .5)], ['right forearm', 'R', v => M(v, 14, 16, .5)], ['left hand', 'L', v => v.ok(15) && v.ok(19) && v.p[19]], ['right hand', 'R', v => v.ok(16) && v.ok(20) && v.p[20]]];
const KIND = { green: { m: 'corona', c: '#4FAF3C', hp: 1, pts: 20 }, purple: { m: 'bacillus', c: '#7D45C9', hp: 1.5, pts: 35 }, orange: { m: 'slime', c: '#E0862A', hp: 1, pts: 45 }, red: { m: 'boss', c: '#C22742', hp: 3, pts: 80 }, good: { m: 'good', c: '#fff', hp: .8, pts: -40 } };
MBG.register('germs-on-me', {
  twists: [['split', 'Germs that split', 'Almost every germ splits in two when you wait too long. Be quick!'], ['friends', 'A crowd of helpers', 'Many smiling white cells land on you today. Leave them alone and wash only the germs.'], ['giants', 'Giant germs', 'Big red germs need a long scrub. You need only half as many.'], ['jump', 'Jumping germs', 'The germs jump to a new place when you are slow.'], ['pairs', 'Always two', 'Germs come in pairs today. Use both hands.']],
  run(el, ctx) {
    const L = ctx.level || 1, TIME = 60, TW = ctx.twist, goal = ctx.inRoom ? 999 : Math.round((12 + Math.min(22, L * 2)) * ({ giants: .45, friends: .65 }[TW] || 1)), gap = Math.max(.55, 1.5 - L * .06) * (TW === 'pairs' ? 1.7 : 1), CAP = Math.min(10, 4 + Math.floor(L / 2)); let v, left = TIME, germs = [], fx = [], score = 0, clean = 0, combo = 0, comboT = 0, next = .6, power = 0, over = false, count = 3.2, washed = 0, bad = 0, uid = 0, GX = null; const sore = new Map();
    const W3 = MBG.w3;
    cam.open(el, ctx, { title: 'Germs On Me', before: view => MBG.body3(view, ctx, { human: 'captain', packs: ['germs'] }), text: 'Germs land on your face and arms. Scrub them off with your hands before they spread!', onReady(view) {
      v = view; v.box.insertAdjacentHTML('beforeend', `<div class="cam-hud"><span class="cam-chip"><span id="goC">0</span></span><span class="cam-chip" id="goT">60</span></div><div class="cam-task" id="goTask"><b>Get your hands ready</b><span>${v.mode === 'cam' ? 'Scrub a germ with your hand until it pops. Left arm? Use your right hand.' : 'Rub each germ with your finger or mouse until it pops.'} Leave the smiling white cells: they protect you.</span></div><button class="cbtn yellow" id="goP" hidden style="position:absolute;right:12px;bottom:14px;z-index:3">Soap wave</button>`);
      GX = MBG.gx.crew(v.box, ctx, ['corona', 'bacillus', 'slime', 'boss'], { from: ['covid', 'flu', 'rhino', 'staph', 'strep', 'ecoli', 'salmonella', 'pneumo', 'noro', 'tinea'] }); U.$('#goP', el).addEventListener('click', wave); ctx.tense(() => [left / 30]); ctx.loop(tick);
    } });
    const spotAt = g => g.spot[2](v) || g.at;
    function spawn(kind, from) {
      const busy = new Set(germs.map(g => g.spot)); const free = SPOTS.filter(s => !busy.has(s) && s[2](v)); if (!free.length) return;
      const spot = U.pick(free, ctx.rng), k = kind || { split: ctx.rng() < .8 && 'purple', friends: ctx.rng() < .42 && 'good', giants: ctx.rng() < .85 && 'red', jump: ctx.rng() < .8 && 'orange' }[TW] || (ctx.rng() < .14 ? 'good' : L > 5 && ctx.rng() < .12 ? 'red' : L > 1 && ctx.rng() < .28 ? 'orange' : ctx.rng() < .3 ? 'purple' : 'green'), at = spot[2](v);
      germs.push({ id: ++uid, k, spot, hp: KIND[k].hp, at, t: 0, x: from ? from.x : at.x + (ctx.rng() - .5) * v.W * .7, y: from ? from.y : -v.unit, fly: 0, life: k === 'good' ? 5 : 0 }); W3.voice(KIND[k].m, k === 'good' ? 'hello' : 'laugh', .5); if (k !== 'good') GX.meet(KIND[k].m);
    }
    function pop(g, by) {
      germs = germs.filter(x => x !== g); const k = KIND[g.k];
      if (g.k === 'good') { bad++; combo = 0; score = Math.max(0, score - 40); text(g.x, g.y, 'Helpful one! -40', '#FF9AA5'); ctx.sfx('bad'); ctx.oops(); }
      else { combo++; comboT = 2.2; washed++; const pts = k.pts + Math.min(combo, 10) * 4; score += pts; text(g.x, g.y, combo > 2 ? `+${pts}  x${combo}` : '+' + pts, '#FFE08A'); GX.die(k.m, [g.x, g.y], 'soap'); if (!by) power = Math.min(10, power + 1); if (combo === 6) ctx.cheer(); }
      for (let i = 0; i < 12; i++) fx.push({ x: g.x, y: g.y, a: ctx.util.range(1)[0] + i * .52, t: 0, r: v.unit * (.08 + Math.random() * .12), s: .7 + Math.random() }); ctx.score(score); paint();
    }
    const text = (x, y, s, c) => fx.push({ txt: s, x, y, t: 0, c });
    /** Red, swollen skin where a germ sat. It heals slowly after washing. */
    function sores(g, dt) { sore.forEach((q, s) => { if (!germs.some(m => m.spot === s && m.fly >= 1)) q.a -= dt * .16; if (q.a <= 0) { sore.delete(s); return; } const p = s[2](v); if (!p) return; const u = v.unit, R = u * (.45 + q.a * .5), r = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); g.save(); g.globalCompositeOperation = 'multiply'; r.addColorStop(0, `rgba(222,40,52,${q.a * .85})`); r.addColorStop(.55, `rgba(232,70,70,${q.a * .55})`); r.addColorStop(1, 'rgba(240,120,110,0)'); g.fillStyle = r; g.beginPath(); g.arc(p.x, p.y, R, 0, TAU); g.fill(); g.restore(); if (q.a < .3) return; const n = q.a - .3; for (let i = 0; i < 7; i++) { const a = i * 2.4, d = R * .62 * Math.sqrt((i + .4) / 7), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, z = u * (.05 + (i % 3) * .018) * Math.min(1, n * 2.4); g.fillStyle = 'rgba(168,18,34,.8)'; g.beginPath(); g.arc(x, y, z * 1.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(250,226,150,.95)'; g.beginPath(); g.arc(x, y, z * .75, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x - z * .2, y - z * .25, z * .2, 0, TAU); g.fill(); } }); }
    function wave() { if (power < 10 || over) return; power = 0; fx.push({ ring: 1, x: v.W / 2, y: v.H / 2, t: 0 }); germs.filter(g => g.k !== 'good').forEach(g => pop(g, 1)); ctx.sfx('win'); paint(); }
    function paint() { U.$('#goC', el).textContent = goal > 900 ? washed : `${washed} / ${goal}`; U.$('#goP', el).hidden = power < 10; ctx.progress(`${washed} washed off`); }
    function tick(dt) {
      if (over) return false; v.frame(dt, .05); const { g } = v, u = v.unit, B3 = v.body, show = []; if (B3) { B3.shown = false; B3.sync(dt); if (v.mode !== 'cam') v.act = germs.length > 3 ? 'sick' : ''; }
      if (count > 0) { if (v.seen) count -= dt; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${u * 2}px "Saira Condensed",sans-serif`; g.lineWidth = u * .2; g.strokeStyle = 'rgba(9,11,17,.7)'; const s = String(Math.max(1, Math.ceil(count))); g.strokeText(s, v.W / 2, v.H * .42); g.fillText(s, v.W / 2, v.H * .42); if (B3 && v.mode !== 'cam') { B3.germs([]); B3.draw(); g.strokeText(s, v.W / 2, v.H * .42); g.fillText(s, v.W / 2, v.H * .42); } if (count <= 0) { const k = U.$('#goTask', el); if (k) k.remove(); GX.intro(); paint(); ctx.sfx('level'); } return; }
      if (v.seen) { left -= dt; next -= dt; comboT -= dt; if (comboT < 0) combo = 0; }
      if (next <= 0 && germs.length < CAP) { spawn(); if (TW === 'pairs') spawn(); next = gap * (.7 + ctx.rng() * .6); }
      if (v.mode === 'cam' && power >= 10 && v.ok(15) && v.ok(16) && v.ok(0) && v.p[15].y < v.p[0].y - u * .5 && v.p[16].y < v.p[0].y - u * .5) wave();
      for (const m of germs.slice()) {
        m.t += dt; m.fly = Math.min(1, m.fly + dt * 2.2); const at = spotAt(m); m.at = at; const e = 1 - (1 - m.fly) ** 3; if (m.fly < 1) { m.x += (at.x - m.x) * e * .35; m.y += (at.y - m.y) * e * .35; } else { m.x = at.x; m.y = at.y; }
        if (m.k !== 'good' && m.fly >= 1) { const q = sore.get(m.spot) || { a: 0, c: m.k }; q.a = Math.min(1, q.a + dt * .22); q.c = m.k; sore.set(m.spot, q); if (q.a > .75 && !m.told) { m.told = 1; GX.hit(KIND[m.k].m); } }
        const size = u * (m.k === 'red' ? 1.35 : .98) * (.92 + Math.sin(m.t * 7) * .06); let rub = 0;
        for (const h of v.hands) if (h.side !== m.spot[1] && m.fly >= 1 && Math.hypot(h.x - m.x, h.y - m.y) < u * .75) rub = Math.max(rub, v.mode === 'cam' ? 1 + Math.min(2, h.sp * .5) : .35 + Math.min(3, h.sp * .7));
        if (rub) { m.hp -= dt * rub * 1.6; if (Math.random() < .5) fx.push({ x: m.x + (Math.random() - .5) * u, y: m.y + (Math.random() - .5) * u, a: -Math.PI / 2 + (Math.random() - .5), t: .2, r: u * (.06 + Math.random() * .12), s: .5 }); }
        show.push({ id: m.id, kind: KIND[m.k].m, x: m.x + (rub ? (Math.random() - .5) * u * .14 : 0), y: m.y - Math.abs(Math.sin(m.t * 4)) * u * .08, size: size * 1.15, rz: Math.sin(m.t * 3) * .18, ry: Math.sin(m.t * 1.7) * .3, hot: rub > 0, z: 900 + m.id });
        if (m.hp < KIND[m.k].hp && m.k !== 'good') m.ring = 1 - m.hp / KIND[m.k].hp; else m.ring = 0;
        if (m.hp <= 0) { pop(m); continue; }
        if (m.k === 'good' && m.t > m.life) { germs = germs.filter(x => x !== m); score += 15; text(m.x, m.y, 'Good choice +15', '#9BD8FF'); ctx.score(score); }
        if (m.k === 'purple' && m.t > 5 && !m.split) { m.split = 1; if (germs.length < CAP + 3) { spawn('green', m); text(m.x, m.y, 'It split!', '#D9C8FF'); } }
        if (m.k === 'orange' && m.t > 2.6) { const f = SPOTS.filter(s => s[2](v) && !germs.some(q => q.spot === s)); if (f.length) { m.spot = U.pick(f, ctx.rng); m.fly = .2; m.t = 0; } }
      }
      if (B3) { v.hands.forEach((h, i) => show.push({ id: 'h' + h.side, kind: 'sponge', x: h.x, y: h.y, size: u * 1.35, rz: Math.sin(v.t * 9) * .12 * Math.min(1, h.sp), rx: -.2, z: 1500 })); B3.germs(show); if (v.mode !== 'cam') B3.draw(g, 'body'); sores(g, dt); B3.draw(g, 'items'); } germs.forEach(m => { if (m.ring > 0) { const s2 = u * (m.k === 'red' ? .95 : .72); g.lineCap = 'round'; g.lineWidth = u * .13; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(m.x, m.y, s2, 0, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = u * .09; g.beginPath(); g.arc(m.x, m.y, s2, -Math.PI / 2, -Math.PI / 2 + TAU * m.ring); g.stroke(); } });
      fx = fx.filter(f => (f.t += dt * (f.ring ? 1.2 : 1.3)) < 1); fx.forEach(f => { g.globalAlpha = 1 - f.t;
        if (f.ring) { g.fillStyle = 'rgba(160,220,255,.5)'; g.beginPath(); g.arc(f.x, f.y, f.t * v.W * .9, 0, TAU); g.fill(); } else if (f.txt) { g.font = `800 ${u * .5}px "Saira Condensed",sans-serif`; g.textAlign = 'center'; g.strokeStyle = 'rgba(9,11,17,.8)'; g.lineWidth = u * .1; g.strokeText(f.txt, f.x, f.y - f.t * u * 1.3); g.fillStyle = f.c; g.fillText(f.txt, f.x, f.y - f.t * u * 1.3); }
        else { const d = f.t * u * 1.7 * f.s; g.fillStyle = 'rgba(220,242,255,.55)'; g.strokeStyle = '#fff'; g.lineWidth = u * .025; g.beginPath(); g.arc(f.x + Math.cos(f.a) * d, f.y + Math.sin(f.a) * d - f.t * u * .4, f.r, 0, TAU); g.fill(); g.stroke(); } g.globalAlpha = 1; });
      U.$('#goT', el).textContent = Math.ceil(Math.max(0, left)) + 's';
      if (left <= 0 || washed >= goal) { over = true; const bonus = washed >= goal ? Math.round(left * 5) : 0; score += bonus; ctx.score(score); const stats = [['Germs washed off', washed], ['Helpful ones hurt', bad], GX.stat()]; if (bonus) stats.push(['Time bonus', '+' + bonus]); const res = { score, stats, stars: left > 20 && !bad ? 3 : left > 8 ? 2 : 1, fact: 'Wash your hands with soap for at least 20 seconds, about as long as singing “Happy Birthday” twice.' }; ctx.after(500, () => washed >= goal ? ctx.win(res) : ctx.end({ ...res, title: ctx.inRoom ? 'Time’s up!' : `So close! Wash off ${goal} germs` })); return false; }
    }
    if (MBG.debug) MBG.debug.germs = { get list() { return germs; }, get v() { return v; }, get washed() { return washed; }, get score() { return score; }, set left(x) { left = x; }, get count() { return count; } };
  }
});
})();
