/* Body Explorer: the camera shows your own skeleton. First explore the bones, then touch the bone the doctor names. */
(function(){
const MBG = window.MBG, U = MBG.util, cam = MBG.cam, mix = cam.mix, TAU = Math.PI * 2;
/* id, medical name, plain name, fact, where on the body (array of [point, hand that can't reach it]) */
const mid = (v, a, b, k = .5) => v.ok(a) && v.ok(b) ? mix(v.p[a], v.p[b], k) : null, up = (v, k) => { const h = v.head(); return h && h.v > .4 ? { x: h.x + Math.sin(h.tilt) * -k * h.w, y: h.y + k * h.w } : null; };
const trunk = (v, k) => { if (!v.ok(11) || !v.ok(12)) return null; const t = mix(v.p[11], v.p[12], .5), s = Math.hypot(v.p[11].x - v.p[12].x, v.p[11].y - v.p[12].y), h = v.ok(23) && v.ok(24) ? mix(v.p[23], v.p[24], .5) : { x: t.x, y: t.y + s * 1.45 }; const q = { x: t.x + (h.x - t.x) * k, y: t.y + (h.y - t.y) * k }; return q.y < v.H ? q : null; };
const BONES = [
  ['skull', 'Cranium', 'the top of your skull', 'The cranium is made of 8 bones locked together. It is your brain’s own helmet.', v => [[up(v, -.55)]]],
  ['mandible', 'Mandible', 'your jaw bone', 'The mandible is the only bone in the face that moves a lot. It lets you chew and talk.', v => [[up(v, .6)]]],
  ['clavicle', 'Clavicle', 'your collarbone', 'The collarbone is one of the most often broken bones, because it takes the force of a fall on the arm.', v => [[mid(v, 11, 12, .24)], [mid(v, 11, 12, .76)]]],
  ['sternum', 'Sternum', 'your breastbone', 'The sternum protects your heart. In CPR you press on its lower half.', v => [[trunk(v, .2)]]],
  ['ribs', 'Ribs', 'the bones around your chest', 'You have 12 pairs of ribs. They rise and fall about 20,000 times a day when you breathe.', v => { const a = trunk(v, .33), s = v.unit * .75; return a ? [[{ x: a.x - s, y: a.y }], [{ x: a.x + s, y: a.y }]] : []; }],
  ['humerus', 'Humerus', 'your upper arm bone', 'The “funny bone” feeling is a nerve that runs behind the humerus at the elbow.', v => [[mid(v, 11, 13), 'L'], [mid(v, 12, 14), 'R']]],
  ['forearm', 'Radius and ulna', 'your two forearm bones', 'When you turn your palm down, the radius crosses over the ulna.', v => [[mid(v, 13, 15), 'L'], [mid(v, 14, 16), 'R']]],
  ['carpals', 'Carpals', 'your wrist bones', 'Each wrist has 8 small carpal bones that glide over each other.', v => [[v.ok(15) && v.p[15], 'L'], [v.ok(16) && v.p[16], 'R']]],
  ['spine', 'Vertebrae', 'your spine (touch your belly)', 'You have 33 vertebrae at birth. Some join together, so adults have about 26 separate spine bones.', v => [[trunk(v, .68)]]],
  ['pelvis', 'Pelvis', 'your hip bones', 'The pelvis carries your upper body and passes the weight to your legs.', v => [[v.ok(23) && v.p[23]], [v.ok(24) && v.p[24]]]],
  ['femur', 'Femur', 'your thigh bone', 'The femur is the longest and strongest bone in the body.', v => [[mid(v, 23, 25)], [mid(v, 24, 26)]]],
  ['patella', 'Patella', 'your kneecap', 'Babies are born with kneecaps made of cartilage. They turn into bone in childhood.', v => [[v.ok(25) && v.p[25]], [v.ok(26) && v.p[26]]]],
  ['tibia', 'Tibia', 'your shin bone', 'The tibia carries most of your weight. The thin fibula beside it helps the ankle.', v => [[mid(v, 25, 27)], [mid(v, 26, 28)]]],
  ['tarsals', 'Tarsals', 'your ankle bones', 'One foot has 26 bones. Your two feet hold about a quarter of all the bones in your body.', v => [[v.ok(27) && v.p[27]], [v.ok(28) && v.p[28]]]]
].map(([id, name, plain, fact, at]) => ({ id, name, plain, fact, at: v => at(v).filter(q => q[0]) }));
MBG.register('body-explorer', {
  twists: [['riddle', 'The doctor forgot the names', 'You only hear where the bone is. Find it!'], ['quick', 'Speed round', 'Twelve bones and little time for each one.'], ['fact', 'Bone detective', 'You only get one fact about the bone. Which one is it?']],
  run(el, ctx) {
    const L = ctx.level || 1, TW = ctx.twist, ROUNDS = TW === 'quick' ? 12 : 8, LIMIT = TW === 'quick' ? 6 : Math.max(7, 15 - Math.floor(L / 2)) + (TW ? 3 : 0), hide = L > 3; let v, phase = 'look', q = null, n = 0, right = 0, score = 0, tm = 0, hold = 0, hot = null, streak = 0, over = false, used = [], fxs = [];
    cam.open(el, ctx, { title: 'Body Explorer', hands: 2, before: view => MBG.body3(view, ctx, { human: 'kevin', organs: true }), text: 'See your own skeleton move with you, learn the bones, then touch the one the doctor calls out.', onReady(view) {
      v = view; v.box.insertAdjacentHTML('beforeend', `<div class="cam-hud"><span class="cam-chip" id="beN">Look around</span><span class="cam-chip" id="beT"></span></div><div class="cam-task"><b id="beB">Hello, skeleton!</b><span id="beS"></span></div>`); MBG.gx.hint(v.box, U.$('.cam-task', v.box));
      say('Hello, skeleton!', v.mode === 'cam' ? 'Move your arms. Touch a bone with your hand to learn its name.' : 'Move over a bone to learn its name.'); tm = ctx.inRoom ? 6 : 11; ctx.tense(() => [phase === 'ask' ? tm / 14 : 1]); ctx.loop(tick);
    } });
    const say = (b, s) => { const x = U.$('#beB', el), y = U.$('#beS', el); if (x.textContent !== b) x.textContent = b; if (y.textContent !== s) y.textContent = s; };
    const near = (b, r) => { for (const [pt, no] of b.at(v)) for (const h of v.hands) if (h.side !== no && Math.hypot(h.x - pt.x, h.y - pt.y) < r) return pt; return null; };
    function ask() {
      if (n >= ROUNDS) { over = true; const stars = right >= ROUNDS ? 3 : right >= ROUNDS - 2 ? 2 : 1, res = { score, stars, stats: [['Bones found', `${right} of ${ROUNDS}`]] }; right >= ROUNDS / 2 ? ctx.win(res) : ctx.end({ score, title: `Good try! Find ${ROUNDS / 2} bones to pass`, stats: res.stats }); return false; }
      let pool = BONES.filter(b => b.at(v).length && !used.includes(b.id)); if (!pool.length) { used = used.slice(-1); pool = BONES.filter(b => b.at(v).length && !used.includes(b.id)); } if (!pool.length) { say('Step back a little', 'I need to see your head and arms.'); return; }
      q = U.pick(pool, ctx.rng); used.push(q.id); n++; tm = LIMIT; hold = 0; hot = null; phase = 'ask'; U.$('#beN', el).textContent = `Bone ${n} of ${ROUNDS}`; const quiz = TW === 'riddle' || TW === 'fact'; say(quiz ? 'Which bone is it?' : `Touch your ${q.name.toLowerCase()}`, TW === 'riddle' ? `It is ${q.plain}.` : TW === 'fact' ? q.fact.replace(new RegExp(q.name.replace(/s$/, '') + 's?', 'gi'), 'bone') : hide ? 'Do you remember where it is?' : `That is ${q.plain}.`); ctx.say(quiz ? 'Which bone is it?' : `Touch your ${q.name}`, 'think'); ctx.sfx('pop'); ctx.progress(`Bone ${n}/${ROUNDS}`);
    }
    function tick(dt) {
      if (over) return false; v.frame(dt, .5); const B3 = v.body; if (B3) { if (v.mode !== 'cam') B3.ghost(.3); for (const k in B3.org) B3.org[k].visible = k === 'heart' || k === 'lung_r' || k === 'lung_l'; const be = 1 + Math.max(0, Math.sin(v.t * 7.2)) ** 6 * .09; B3.org.heart.scale.setScalar(be); B3.hot = hot; B3.sync(dt); if (v.seen) B3.draw(); } const { g } = v, R = v.unit * .62;
      if (v.seen) tm -= dt;
      if (phase === 'look') {
        let b = null; BONES.forEach(x => { if (!b && near(x, R * .75)) b = x; }); if (b && b.id !== hot) { hot = b.id; say(b.name, `${b.plain[0].toUpperCase() + b.plain.slice(1)}. ${b.fact}`); ctx.sfx('tick'); }
        U.$('#beT', el).textContent = `Quiz in ${Math.ceil(Math.max(0, tm))}`; if (tm <= 0) ask();
      } else if (phase === 'ask') {
        U.$('#beT', el).textContent = Math.ceil(Math.max(0, tm)) + 's'; const pt = near(q, R);
        if (pt) { hold += dt; g.strokeStyle = '#FFC53D'; g.lineWidth = v.unit * .12; g.beginPath(); g.arc(pt.x, pt.y, R * .8, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, hold / .7)); g.stroke(); } else hold = Math.max(0, hold - dt * 2);
        if (hold >= .7) { right++; streak++; const pts = 60 + Math.round(tm * 6) + streak * 5; score += pts; ctx.score(score); hot = q.id; phase = 'fact'; tm = 3.2; say(`Yes! ${q.name}`, q.fact); ctx.sfx('good'); if (streak % 3 === 0) ctx.cheer(); for (let i = 0; i < 18; i++) fxs.push({ x: pt.x, y: pt.y, a: i * .35, t: 0 }); }
        else if (tm <= 0) { streak = 0; hot = q.id; phase = 'fact'; tm = 3.6; say(`It’s here: ${q.name}`, `${q.plain[0].toUpperCase() + q.plain.slice(1)}. ${q.fact}`); ctx.sfx('bad'); }
      } else { U.$('#beT', el).textContent = ''; if (q.at(v).length) q.at(v).forEach(([a]) => { g.strokeStyle = 'rgba(255,197,61,.9)'; g.lineWidth = v.unit * .08; g.beginPath(); g.arc(a.x, a.y, R * (.8 + Math.sin(v.t * 6) * .08), 0, TAU); g.stroke(); }); if (tm <= 0 && ask() === false) return false; }
      fxs = fxs.filter(f => (f.t += dt * 1.6) < 1); fxs.forEach(f => { g.globalAlpha = 1 - f.t; g.fillStyle = '#FFC53D'; g.beginPath(); g.arc(f.x + Math.cos(f.a) * f.t * v.unit * 2.4, f.y + Math.sin(f.a) * f.t * v.unit * 2.4, v.unit * .08, 0, TAU); g.fill(); g.globalAlpha = 1; });
      v.hands.forEach(h => { g.strokeStyle = '#fff'; g.lineWidth = v.unit * .06; g.beginPath(); g.arc(h.x, h.y, v.unit * .2, 0, TAU); g.stroke(); });
    }
    if (MBG.debug) MBG.debug.body = { BONES, get v() { return v; }, get q() { return q; }, get phase() { return phase; }, get right() { return right; }, skip() { tm = 0; } };
  }
});
})();
