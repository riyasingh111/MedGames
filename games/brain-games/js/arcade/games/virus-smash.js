/* Virus Smash: viruses fly at you. Punch and slash them with your real hands. Catch hearts, keep away from poison jars. A boss ends every level. */
(function(){
const MBG = window.MBG, U = MBG.util, cam = MBG.cam, TAU = Math.PI * 2;
MBG.register('virus-smash', {
  twists: [['jars', 'Poison everywhere', 'Every third thing that flies is a poison jar. Look before you punch.'], ['rain', 'It rains viruses', 'All viruses fall from above today.'], ['fragile', 'Only two hearts', 'You start with two hearts. Catch the hearts that fly by.'], ['fast', 'Speed day', 'Most viruses are fast ones. They bring more points.'], ['duel', 'The boss comes first', 'No warm-up today: the giant boss is waiting, and it is stronger.']],
  run(el, ctx) {
    const L = ctx.level || 1, TW = ctx.twist, WAVE = ctx.inRoom ? 60 : TW === 'duel' ? 3 : 35 + Math.min(20, L * 2); let v, t = 0, obs = [], fx = [], trail = { L: [], R: [], P: [] }, score = 0, hp = TW === 'fragile' ? 2 : 5, combo = 0, best = 0, comboT = 0, next = 0, over = false, count = 3.2, boss = null, smashed = 0, shake = 0, flash = 0;
    const W3 = MBG.w3, KM = { germ: 'corona', germ2: 'blue', germ3: 'slime', germ4: 'red', heart: 'heart', flask: 'poison' }; let uid = 0, GX = null;
    cam.open(el, ctx, { title: 'Virus Smash', before: view => MBG.body3(view, ctx, { human: 'hero', packs: ['germs', 'hands'] }), text: 'Viruses fly at you from every side. Punch them, slash them, and beat the giant boss.', onReady(view) {
      v = view; v.box.insertAdjacentHTML('beforeend', `<div class="cam-hud"><span class="cam-chip hearts" id="vsH"></span><span class="cam-chip" id="vsC" hidden></span><span class="cam-chip" id="vsT"></span></div><div class="cam-task" id="vsTask"><b>Fists up!</b><span>${v.mode === 'cam' ? 'Swing your hands fast through the viruses.' : 'Slash through the viruses with your finger or mouse.'} Catch hearts. Do not touch the green poison jars.</span></div>`); GX = MBG.gx.crew(v.box, ctx, ['corona', 'blue', 'red', 'slime', 'boss'], { from: MBG.gx.VIRUS }); hud(); ctx.tense(() => [hp / 5, boss ? .16 : 1]); ctx.loop(tick);
    } });
    const hud = () => { U.$('#vsH', el).innerHTML = U.range(5).map(i => MBG.icon(i < hp ? 'heart' : 'heart-off')).join(''); };
    const text = (x, y, s, c = '#FFE08A', k = 1) => fx.push({ txt: s, x, y, t: 0, c, k });
    function spawn() {
      const side = TW === 'rain' ? .9 : ctx.rng(), W = v.W, H = v.H, r = ctx.rng(), k = { jars: r < .36 && 'jar', fast: r > .3 && 'fast', fragile: r > .1 && r < .25 && hp < 5 && 'heart' }[TW] || (r < .1 ? 'jar' : r < .16 && hp < 5 ? 'heart' : r < .3 && L > 1 ? 'fast' : 'virus'), from = side < .4 ? [-60, H * (.15 + ctx.rng() * .5)] : side < .8 ? [W + 60, H * (.15 + ctx.rng() * .5)] : [W * (.2 + ctx.rng() * .6), -60];
      const to = [W * (.3 + ctx.rng() * .4), H * (.25 + ctx.rng() * .4)], T = (k === 'fast' ? 1.5 : 2.3) * Math.max(.6, 1 - L * .025); obs.push({ id: ++uid, k, x: from[0], y: from[1], x0: from[0], y0: from[1], x1: to[0], y1: to[1], T, t: 0, s: 0, ic: k === 'virus' ? U.pick(['germ', 'germ2', 'germ4'], ctx.rng) : k === 'fast' ? 'germ3' : k === 'heart' ? 'heart' : 'flask', rot: ctx.rng() * 6 }); if (k === 'virus' || k === 'fast') GX.meet(KM[obs[obs.length - 1].ic]);
    }
    const burst = (x, y, col, n = 16) => { for (let i = 0; i < n; i++) fx.push({ x, y, a: Math.random() * TAU, t: 0, s: .6 + Math.random() * 1.2, col, r: v.unit * (.06 + Math.random() * .12) }); };
    function hurt(why) { hp--; combo = 0; flash = .35; shake = .3; ctx.sfx('bad'); hud(); if (hp <= 0 && !over) { over = true; ctx.revive({ title: 'The viruses got through!', yes() { hp = 3; GX.heal(1); obs = []; over = false; hud(); ctx.loop(tick); }, no() { ctx.end({ score, title: 'Good fight!', stats: stats() }); } }); } }
    const stats = () => [['Viruses smashed', smashed], ['Best combo', 'x' + best]].concat(GX ? [GX.stat()] : []);
    function hit(o, h) {
      if (o.k === 'jar') { obs = obs.filter(q => q !== o); burst(o.x, o.y, '#7BE05C'); text(o.x, o.y, 'Poison!', '#A6F27F'); hurt(); return; }
      obs = obs.filter(q => q !== o); if (o.k === 'heart') { hp = Math.min(5, hp + 1); GX.heal(); hud(); text(o.x, o.y, '+1 life', '#FF9AA5'); ctx.sfx('coin'); burst(o.x, o.y, '#FF8A96', 8); return; }
      combo++; comboT = 1.6; best = Math.max(best, combo); smashed++; const pts = (o.k === 'fast' ? 40 : 25) + Math.min(combo, 15) * 3; score += pts; ctx.score(score); text(o.x, o.y, '+' + pts); burst(o.x, o.y, { germ: '#2DB36A', germ2: '#2F7FE0', germ3: '#FF8A2B', germ4: '#F0384A' }[o.ic]); GX.die(KM[o.ic], [o.x, o.y]); W3.noise(.12, 500, 120, .5, 1); shake = Math.max(shake, .1); if (combo === 8) ctx.cheer();
    }
    function tick(dt) {
      if (over) return false; const g = v.g; v.frame(dt, .12); const u = v.unit, W = v.W, H = v.H, B3 = v.body, show = []; if (B3) { B3.shown = false; B3.sync(dt); if (v.mode !== 'cam' && count > 0) { B3.germs([]); B3.draw(); } }
      if (count > 0) { if (v.seen) count -= dt; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${u * 2}px "Saira Condensed",sans-serif`; g.fillText(String(Math.max(1, Math.ceil(count))), W / 2, H * .42); if (count <= 0) { const k = U.$('#vsTask', el); if (k) k.remove(); ctx.sfx('level'); GX.intro(); } return; }
      if (!v.seen) return;
      t += dt; next -= dt; comboT -= dt; if (comboT < 0) combo = 0; const c = U.$('#vsC', el); c.hidden = combo < 3; if (combo >= 3) c.textContent = 'Combo x' + combo;
      if (t < WAVE) { if (next <= 0) { spawn(); next = Math.max(.32, 1.05 - L * .035 - t / WAVE * .3) * (.7 + ctx.rng() * .6); } U.$('#vsT', el).textContent = Math.ceil(WAVE - t) + 's'; ctx.progress(`${smashed} smashed`); }
      else if (ctx.inRoom) return finish(); else if (!boss) { const bh = Math.round((14 + Math.min(42, L * 3)) * (TW === 'duel' ? 1.6 : 1)); boss = { hp: bh, max: bh, x: W / 2, y: -H * .2, t: 0, cd: 2.5, hit: 0 }; ctx.say('The boss is here! Punch it!', 'oops'); ctx.sfx('bad'); U.$('#vsT', el).textContent = 'Boss'; }
      g.save(); if (shake > 0) { shake -= dt; g.translate((Math.random() - .5) * u * .4, (Math.random() - .5) * u * .4); }
      if (boss) {
        boss.t += dt; boss.hit -= dt; boss.x = W / 2 + Math.sin(boss.t * .9) * W * .26; boss.y += (H * (.3 + Math.sin(boss.t * 1.4) * .08) - boss.y) * Math.min(1, dt * 2); const s = Math.min(W, H) * .46 * (1 + Math.sin(boss.t * 5) * .03); show.push({ id: 'boss', kind: 'boss', x: boss.x, y: boss.y, size: s * 1.05, rz: Math.sin(boss.t * 3) * .1, ry: Math.sin(boss.t) * .35, hot: boss.hit > 0, z: 600 });
        const bw = Math.min(W * .6, u * 8); g.fillStyle = 'rgba(9,11,17,.8)'; g.fillRect(W / 2 - bw / 2 - 4, u * 1.5, bw + 8, u * .36); g.fillStyle = '#F0384A'; g.fillRect(W / 2 - bw / 2, u * 1.5 + 4, bw * Math.max(0, boss.hp) / boss.max, u * .36 - 8);
        v.hands.forEach(h => { if (h.sp > 2.2 && Math.hypot(h.x - boss.x, h.y - boss.y) < s * .5 && boss.hit <= 0) { boss.hp--; boss.hit = .13; score += 15; ctx.score(score); burst(h.x, h.y, '#F0384A', 7); ctx.sfx('merge', 4); shake = .12; } });
        boss.cd -= dt; if (boss.cd <= 0) { boss.cd = Math.max(1, 2.1 - L * .05); W3.voice('boss', 'taunt', .6); obs.push({ id: ++uid, k: 'fast', x: boss.x, y: boss.y, x0: boss.x, y0: boss.y, x1: W * (.3 + ctx.rng() * .4), y1: H * (.55 + ctx.rng() * .2), T: 1.5, t: 0, s: 0, ic: 'germ3', rot: 0 }); }
        if (boss.hp <= 0) { score += 300 + hp * 40; ctx.score(score); burst(boss.x, boss.y, '#FFC53D', 50); GX.die('boss', [boss.x, boss.y], 0, { loud: 1 }); g.restore(); return finish(true); }
      }
      for (const o of obs.slice()) {
        o.t += dt / o.T; const k = o.t; o.x = o.x0 + (o.x1 - o.x0) * k; o.y = o.y0 + (o.y1 - o.y0) * k - Math.sin(k * Math.PI) * H * .12; o.s = u * (.7 + k * 1.15); show.push({ id: o.id, kind: KM[o.ic], x: o.x, y: o.y, size: o.s * 1.1, rz: Math.sin(o.t * 6 + o.rot) * .3, ry: Math.sin(o.t * 4 + o.rot) * .5, hot: k > .8 && o.k !== 'heart' && o.k !== 'jar' && Math.floor(k * 40) % 2, z: 900 + k * 400 });
        let done = false; for (const h of v.hands) { const need = o.k === 'heart' ? 0 : o.k === 'jar' ? 0 : 1.6, steps = 4; if (h.sp < need) continue; for (let i = 0; i <= steps && !done; i++) if (Math.hypot(h.px + (h.x - h.px) * i / steps - o.x, h.py + (h.y - h.py) * i / steps - o.y) < o.s * .5 + u * .25) { hit(o, h); done = true; } if (done) break; }
        if (!done && o.t >= 1) { obs = obs.filter(q => q !== o); if (o.k !== 'jar' && o.k !== 'heart') { text(o.x, o.y, 'Ouch!', '#FF9AA5'); GX.hit(KM[o.ic]); hurt(); } }
      }
      ['L', 'R', 'P'].forEach(s => { const h = v.hands.find(q => q.side === s), a = trail[s]; if (h) a.push([h.x, h.y]); if (!h || a.length > 9) a.shift(); if (a.length > 2) for (let i = 1; i < a.length; i++) { g.strokeStyle = `rgba(134,220,255,${i / a.length * .85})`; g.lineWidth = u * .42 * i / a.length; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[i - 1][0], a[i - 1][1]); g.lineTo(a[i][0], a[i][1]); g.stroke(); } });
      if (B3) { v.hands.forEach(h => { const a = trail[h.side], q = a.length > 2 ? Math.atan2(h.x - a[0][0], 60 + Math.abs(h.y - a[0][1])) : 0; show.push({ id: 'h' + h.side, kind: h.side === 'L' ? 'fistL' : 'fist', x: h.x, y: h.y, size: u * 1.6, rz: -q * .5, z: 1600 }); }); B3.germs(show); B3.draw(); }
      fx = fx.filter(f => (f.t += dt * 1.5) < 1); fx.forEach(f => { g.globalAlpha = 1 - f.t; if (f.txt) { g.font = `800 ${u * .52}px "Saira Condensed",sans-serif`; g.textAlign = 'center'; g.strokeStyle = 'rgba(9,11,17,.8)'; g.lineWidth = u * .1; g.strokeText(f.txt, f.x, f.y - f.t * u); g.fillStyle = f.c; g.fillText(f.txt, f.x, f.y - f.t * u); } else { const d = f.t * u * 2.2 * f.s; g.fillStyle = f.col; g.beginPath(); g.arc(f.x + Math.cos(f.a) * d, f.y + Math.sin(f.a) * d + f.t * f.t * u, f.r, 0, TAU); g.fill(); } g.globalAlpha = 1; });
      g.restore(); if (flash > 0) { flash -= dt; g.fillStyle = `rgba(240,56,74,${flash})`; g.fillRect(0, 0, W, H); }
    }
    function finish(win) { over = true; ctx.after(700, () => win ? ctx.win({ score, stars: hp >= 5 ? 3 : hp >= 3 ? 2 : 1, stats: stats(), fact: GX.fact() || undefined }) : ctx.end({ score, title: 'Time’s up!', stats: stats() })); return false; }
    if (MBG.debug) MBG.debug.smash = { get obs() { return obs; }, get v() { return v; }, get boss() { return boss; }, get smashed() { return smashed; }, get hp() { return hp; }, set t(x) { t = x; } };
  }
});
})();
