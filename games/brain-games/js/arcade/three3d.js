/* 3D engine for Code Red and Germ Wars AR. three.js is loaded only when a player opens one of these games (about 180 KB compressed, cached).
   All models are built here in code, so there is nothing else to download. */
(function(){
'use strict';
const MBG = window.MBG, U = MBG.util, TAU = Math.PI * 2, LIB = 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js';
MBG.css('three3d', `
.g3{position:relative;width:min(100%,calc((100dvh - 128px) * 1.7));margin:0 auto;border-radius:4px;overflow:hidden;background:#0B0D12;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;aspect-ratio:16/9.4;color:#fff;font-family:var(--font-display)}
.g3 canvas.gl,.g3 video{position:absolute;inset:0;width:100%;height:100%;display:block}.g3 video{object-fit:cover}
.g3-hud{position:absolute;inset:0;pointer-events:none;z-index:2}
.g3-top{position:absolute;left:10px;right:10px;top:10px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:start}
.g3-life{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:center;max-width:250px;background:rgba(9,11,17,.66);border-radius:4px;padding:4px 10px 4px 4px}
.g3-life .face{width:44px;height:44px}.g3-life b{font-size:.92rem;display:block;line-height:1.1}
.g3-bar{height:9px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:4px}.g3-bar i{display:block;height:100%;width:100%;background:#36C275;border-radius:2px;transition:width .15s}.g3-bar.low i{background:#F0384A}.g3-bar.sh{height:5px}.g3-bar.sh i{background:#5EC8FF}
.g3-map{width:92px;height:92px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(9,11,17,.66)}
.g3-goal{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:rgba(9,11,17,.66);border-radius:4px;padding:6px 14px;font-weight:700;text-align:center;line-height:1.2;white-space:nowrap}.g3-goal small{display:block;font:500 .8rem/1.2 var(--font-body);color:#C9CED8}
.g3-x{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px}.g3-x path{fill:none;stroke:#fff;stroke-width:2.5;stroke-linecap:round;filter:drop-shadow(0 0 2px #000)}.g3-x.on path{stroke:#FF5A68}
.g3-ammo{position:absolute;right:14px;bottom:14px;background:rgba(9,11,17,.66);border-radius:4px;padding:6px 13px;font-weight:800;font-size:1.35rem;display:flex;gap:8px;align-items:center}.g3-ammo small{font-size:.8rem;color:#C9CED8;font-weight:600}
.g3-feed{position:absolute;left:12px;top:76px;display:grid;gap:5px;justify-items:start}.g3-feed span{background:rgba(9,11,17,.66);border-radius:2px;padding:4px 10px;font-weight:600;font-size:.9rem;animation:g3in .2s}@keyframes g3in{from{transform:translateX(-14px);opacity:0}}
.g3-big{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);text-align:center;width:92%;font-weight:800;font-size:clamp(1.7rem,1.2rem + 3vw,3rem);line-height:1.05;text-transform:uppercase;text-shadow:0 2px 14px rgba(0,0,0,.75)}.g3-big small{text-transform:none;display:block;font-size:1.05rem;font-weight:600;margin-top:6px;text-shadow:0 1px 3px #000}
.g3-hurt{position:absolute;inset:0;box-shadow:inset 0 0 90px 30px rgba(240,30,50,.85);opacity:0;transition:opacity .25s}
.g3-num{position:absolute;font-weight:800;font-size:1.15rem;color:#FFE08A;text-shadow:0 1px 4px #000;transform:translate(-50%,-50%);animation:g3up .8s ease-out forwards;white-space:nowrap}@keyframes g3up{to{transform:translate(-50%,-240%);opacity:0}}
.g3-tag{position:absolute;transform:translate(-50%,-100%);background:rgba(9,11,17,.75);border-radius:4px;padding:2px 8px;font-size:.82rem;font-weight:700;white-space:nowrap}.g3-tag.help{background:#F0384A}
.g3 button.pad{position:absolute;z-index:4;border:2px solid rgba(255,255,255,.55);background:rgba(9,11,17,.5);color:#fff;border-radius:50%;display:grid;place-items:center;padding:0;font:700 .76rem/1 var(--font-display);touch-action:none}
.g3 button.pad .ic{width:58%;height:58%}.g3 button.pad.fire{width:86px;height:86px;right:18px;bottom:66px;background:rgba(224,38,45,.8)}.g3 button.pad.b2{width:54px;height:54px;right:116px;bottom:60px}.g3 button.pad.b3{width:54px;height:54px;right:104px;bottom:126px}.g3 button.pad.b4{width:54px;height:54px;right:30px;bottom:164px}
.g3 button.pad:disabled{opacity:.35}.g3 button.pad i{position:absolute;right:-3px;top:-5px;background:#FFC53D;color:#2B1D00;border-radius:4px;font:800 .72rem/1 var(--font-display);padding:3px 6px}
.g3-stick{position:absolute;left:22px;bottom:26px;width:118px;height:118px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(9,11,17,.35);z-index:3;pointer-events:none}.g3-stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(255,255,255,.75)}
@media (max-width:760px){.g3{aspect-ratio:auto;width:100%;height:calc(100dvh - 150px);min-height:380px;max-height:800px}.game-ov .g3{height:calc(100dvh - 92px)}.g3-map{width:74px;height:74px}.g3-goal{top:auto;bottom:calc(100% - 128px);left:10px;transform:none;text-align:left}.g3-feed{top:132px}.g3-big{top:42%;font-size:1.75rem}.g3-life{max-width:210px}}
@media (hover:hover) and (pointer:fine){.g3 .touch{display:none!important}}
`);
let lib = null;
const G3 = MBG.g3 = {
  load() { return lib = lib || import(/* webpackIgnore: true */ LIB).then(T => { G3.T = T; build(T); return T; }).catch(e => { lib = null; throw e; }); },
  /** Shows a loading card, loads the engine, then calls ready(). */
  start(el, ctx, title, ready) {
    const box = U.h(`<div class="g3"><div class="cam-ask" style="position:absolute;inset:0;display:grid;place-items:center"><div style="text-align:center"><h3 style="color:#fff">${U.esc(title)}</h3><p style="color:#C9CED8">Loading the 3D world…</p></div></div></div>`); el.append(box);
    G3.load().then(() => { if (ctx.alive()) { box.innerHTML = ''; ready(box); } }).catch(e => { console.warn(e); if (ctx.alive()) box.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:20px;text-align:center"><p>The 3D engine could not load. Please check your internet connection and try again.</p></div>'; });
  },
  /** Renderer + camera that follow the box size and clean up after the round. */
  view(box, ctx, o = {}) {
    const T = G3.T, cv = document.createElement('canvas'); cv.className = 'gl'; box.append(cv); let r;
    try { r = new T.WebGLRenderer({ canvas: cv, antialias: devicePixelRatio < 2, alpha: !!o.alpha, powerPreference: 'high-performance' }); } catch (e) { box.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:20px;text-align:center"><p>This device can’t show 3D graphics. Please try another browser.</p></div>'; return null; }
    r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); if (o.alpha) r.setClearColor(0, 0);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(o.fov || 62, 1.6, .05, 120), v = { r, scene, cam, cv, W: 1, H: 1 };
    const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w) return; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = (o.fov || 62) * (w < h ? 1.12 : 1); cam.updateProjectionMatrix(); v.W = w; v.H = h; r.render(scene, cam); };
    const ro = new ResizeObserver(size); ro.observe(box); size();
    ctx.onStop(() => { ro.disconnect(); scene.traverse(m => { if (m.geometry && !m.geometry.keep) m.geometry.dispose(); }); r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); if (document.pointerLockElement) document.exitPointerLock(); });
    scene.add(new T.HemisphereLight(0xffffff, 0x7f8fc8, 2.1)); const s = new T.DirectionalLight(0xffffff, 1.7); s.position.set(4, 9, 6); scene.add(s);
    const q = new T.Vector3(); v.screen = p => { q.copy(p).project(cam); return q.z > 1 ? null : [(q.x * .5 + .5) * v.W, (-q.y * .5 + .5) * v.H]; };
    return v;
  },
  hud(box, hero, extra = '') {
    const h = U.h(`<div class="g3-hud"><div class="g3-hurt"></div><div class="g3-top"><div class="g3-life">${MBG.face(hero)}<div><b data-n>${U.esc(MBG.faceName[hero] || 'You')}</b><div class="g3-bar" data-hp><i></i></div><div class="g3-bar sh" data-sh><i style="width:0"></i></div></div></div><canvas class="g3-map" width="184" height="184"></canvas></div>
      <div class="g3-goal" data-goal></div><svg class="g3-x" viewBox="0 0 44 44"><path d="M22 4v10M22 30v10M4 22h10M30 22h10"/></svg><div class="g3-ammo"><span data-am></span><small data-am2></small></div><div class="g3-feed"></div><div class="g3-big"></div>${extra}</div>`); box.append(h);
    const $ = s => h.querySelector(s), map = $('.g3-map').getContext('2d'); let bt = 0;
    return { el: h, map, $,
      hp(a, max, sh) { const b = $('[data-hp]'); b.firstElementChild.style.width = Math.max(0, a / max * 100) + '%'; b.classList.toggle('low', a / max < .35); $('[data-sh] i').style.width = Math.max(0, Math.min(100, sh)) + '%'; },
      goal(a, b) { const k = a + '|' + b; if (h._g !== k) { h._g = k; $('[data-goal]').innerHTML = `${U.esc(a)}<small>${U.esc(b || '')}</small>`; } },
      ammo(a, b) { const k = a + b; if (h._a !== k) { h._a = k; $('[data-am]').textContent = a; $('[data-am2]').textContent = b; } },
      cross(on) { $('.g3-x').classList.toggle('on', !!on); },
      feed(t) { const f = $('.g3-feed'), s = document.createElement('span'); s.textContent = t; f.append(s); if (f.children.length > 4) f.firstChild.remove(); setTimeout(() => s.remove(), 3500); },
      big(t, s = '', ms = 1800) { const b = $('.g3-big'); b.innerHTML = U.esc(t) + (s ? `<small>${U.esc(s)}</small>` : ''); clearTimeout(bt); if (ms) bt = setTimeout(() => { b.innerHTML = ''; }, ms); },
      hurt() { const x = $('.g3-hurt'); x.style.opacity = 1; setTimeout(() => { x.style.opacity = 0; }, 120); },
      num(p, t, c) { if (!p) return; const s = document.createElement('span'); s.className = 'g3-num'; s.textContent = t; if (c) s.style.color = c; s.style.left = p[0] + 'px'; s.style.top = p[1] + 'px'; h.append(s); setTimeout(() => s.remove(), 800); } };
  },
  /** Soap bubbles and splashes: one shared point cloud, cheap on phones. */
  bits(scene) {
    const T = G3.T, N = 260, geo = new T.BufferGeometry(), P = new Float32Array(N * 3).fill(-99), C = new Float32Array(N * 3), list = []; geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(26, 24, 3, 32, 32, 30); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(.85, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, TAU); g.fill();
    const m = new T.Points(geo, new T.PointsMaterial({ size: .2, map: new T.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false })); m.frustumCulled = false; scene.add(m); let k = 0; const col = new T.Color();
    return { add(p, n, c, sp = 3, up = 1.5) { col.set(c); for (let i = 0; i < n; i++) { const j = k = (k + 1) % N; P[j * 3] = p.x; P[j * 3 + 1] = p.y; P[j * 3 + 2] = p.z; C[j * 3] = col.r; C[j * 3 + 1] = col.g; C[j * 3 + 2] = col.b; const a = Math.random() * TAU, e = Math.random() * 2 - 1, s = sp * (.3 + Math.random()); list[j] = { x: Math.cos(a) * s, y: e * s + up, z: Math.sin(a) * s, t: .7 + Math.random() * .4 }; } geo.attributes.color.needsUpdate = true; },
      step(dt) { list.forEach((q, j) => { if (!q || q.t <= 0) return; q.t -= dt; q.y -= 7 * dt; P[j * 3] += q.x * dt; P[j * 3 + 1] += q.y * dt; P[j * 3 + 2] += q.z * dt; if (q.t <= 0) P[j * 3 + 1] = -99; }); geo.attributes.position.needsUpdate = true; } };
  }
};
function build(T) {
  const M4 = new T.Matrix4(), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .74 }), col = new T.Color();
  /** parts: [geometry, color, x, y, z, rx, ry, rz, sx, sy, sz] -> one mesh, one draw call */
  const merge = G3.merge = (parts, material) => {
    const P = [], N = [], C = []; parts.forEach(([geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx]) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); M4.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)); g.applyMatrix4(M4); col.set(c); const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } for (let i = 0; i < p.length / 3; i++) C.push(col.r, col.g, col.b); g.dispose(); });
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(o, material || mat); m.castShadow = m.receiveShadow = true; return m;
  };
  const S = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), Cy = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), Bx = (x, y, z) => new T.BoxGeometry(x, y, z), Cap = (r, h) => new T.CapsuleGeometry(r, h, 4, 10); Object.assign(G3, { S, Cy, Bx, Cap });
  /* a hospital hero: about 1.75 m tall, looks along -z */
  G3.person = (id, gun) => {
    const [skin, hair, hs, fit, c, ex] = (MBG.FACE_DATA[id] && id !== 'germy' ? MBG.FACE_DATA[id] : MBG.FACE_DATA['doc-a']), coat = fit === 'coat', top = coat ? '#FFFFFF' : c, leg = coat ? '#2B3B78' : fit === 'suit' ? '#1B2A5E' : c, g = new T.Group(), rb = ex === 'robot', sk = rb ? '#D9E3F3' : skin;
    const body = [[Cap(.2, .34), top, 0, 1.12, 0, 0, 0, 0, 1.08, 1, .8], [Cy(.21, .25, .2), top, 0, .88, 0, 0, 0, 0, 1, 1, .8], [Cy(.07, .07, .12), sk, 0, 1.44, 0], [Bx(.1, .04, .02), '#F0384A', .1, 1.25, -.165], [Bx(.04, .1, .02), '#F0384A', .1, 1.25, -.165]];
    if (coat) body.push([Cy(.25, .31, .34), '#F2F6FD', 0, .76, .01, 0, 0, 0, 1, 1, .82], [Bx(.13, .34, .02), c, 0, 1.17, -.163]); if (fit === 'vest') body.push([Bx(.09, .5, .33), '#FFE27A', -.11, 1.12, 0], [Bx(.09, .5, .33), '#FFE27A', .11, 1.12, 0]); if (fit === 'suit') body.push([Bx(.42, .62, .03), '#FFC53D', 0, 1, .19, .12]);
    body.push([S(.17), sk, 0, 1.63, 0, 0, 0, 0, .95, 1.08, .95]);
    if (rb) body.push([Bx(.28, .1, .06), '#13235C', 0, 1.65, -.14], [S(.03), '#5EE6FF', -.06, 1.65, -.17], [S(.03), '#5EE6FF', .06, 1.65, -.17], [Cy(.01, .01, .14), '#8B9BBA', 0, 1.86, 0], [S(.03), '#F0384A', 0, 1.94, 0]);
    else { body.push([S(.024), '#1B2A5E', -.06, 1.65, -.155], [S(.024), '#1B2A5E', .06, 1.65, -.155], [S(.03), sk, 0, 1.61, -.168]); if (hs !== 'none') body.push([new T.SphereGeometry(.184, 14, 8, 0, TAU, 0, Math.PI * .5), hair, 0, 1.655, .015, .18]); if (hs === 'long') body.push([Cap(.13, .16), hair, 0, 1.55, .1, 0, 0, 0, 1.2, 1, .6]); if (hs === 'bun') body.push([S(.085), hair, 0, 1.84, .07]); }
    if (ex === 'cap') body.push([Cy(.13, .16, .08), '#fff', 0, 1.8, -.02], [Bx(.07, .025, .02), '#F0384A', 0, 1.8, -.165], [Bx(.025, .07, .02), '#F0384A', 0, 1.8, -.165]); if (ex === 'surgeon') body.push([new T.SphereGeometry(.19, 14, 8, 0, TAU, 0, Math.PI * .5), '#27B98E', 0, 1.66, .01, .12], [Bx(.25, .11, .08), '#BFE8DC', 0, 1.56, -.125]); if (ex === 'helmet') body.push([new T.SphereGeometry(.2, 14, 8, 0, TAU, 0, Math.PI * .5), '#fff', 0, 1.67, .01], [Cy(.21, .21, .03), '#F0384A', 0, 1.67, 0]); if (ex === 'eyemask') body.push([Bx(.27, .07, .06), id === 'hero' ? '#B81D31' : '#FFC53D', 0, 1.655, -.132], [S(.022), '#fff', -.06, 1.655, -.165], [S(.022), '#fff', .06, 1.655, -.165]);
    const torso = merge(body); g.add(torso);
    const limb = (parts, x, y) => { const p = new T.Group(); p.position.set(x, y, 0); p.add(merge(parts)); g.add(p); return p; };
    const arm = x => limb([[Cap(.062, .22), top, 0, -.15, 0], [Cap(.052, .2), coat ? top : sk, 0, -.4, 0], [S(.066), sk, 0, -.57, 0]], x, 1.33), lg = x => limb([[Cap(.085, .3), leg, 0, -.22, 0], [Cap(.07, .28), leg, 0, -.56, 0], [Bx(.13, .09, .27), '#fff', 0, -.79, -.05], [Bx(.135, .03, .275), '#F0384A', 0, -.83, -.05]], x, .86);
    g.L = arm(-.27); g.R = arm(.27); g.l = lg(-.105); g.r = lg(.105); if (gun) { const b = G3.blaster(); b.position.set(0, -.6, -.08); b.rotation.x = -Math.PI / 2; g.R.add(b); g.gun = b; }
    const sh = new T.Mesh(new T.CircleGeometry(.38, 18), new T.MeshBasicMaterial({ color: 0x0a1238, transparent: true, opacity: .25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .015; g.add(sh); g.t = Math.random() * 6;
    /** speed 0 = idle, 1 = full run; aim = pointing the blaster */
    g.run = (dt, sp, aim, scared) => { g.t += dt * (3 + sp * 9); const s = Math.sin(g.t) * sp; g.l.rotation.x = s * .95; g.r.rotation.x = -s * .95; g.L.rotation.x = scared ? Math.PI * .92 + Math.sin(g.t * 2) * .2 : aim ? 1.35 : -s * .9; g.R.rotation.x = scared ? Math.PI * .92 - Math.sin(g.t * 2) * .2 : aim ? 1.5 : s * .9; g.L.rotation.z = aim ? .5 : -.08; g.R.rotation.z = aim ? -.08 : .08; torso.rotation.x = -sp * .1; torso.position.y = Math.abs(Math.cos(g.t)) * sp * .05; g.L.position.y = g.R.position.y = 1.33 + torso.position.y; };
    return g;
  };
  G3.blaster = () => merge([[Cy(.055, .062, .26), '#3B82F6', 0, .02, .02, Math.PI / 2], [Cy(.03, .03, .2), '#E6ECF6', 0, .035, -.2, Math.PI / 2], [Cy(.045, .045, .03), '#F0384A', 0, .035, -.3, Math.PI / 2], [Bx(.05, .15, .07), '#1B2A5E', 0, -.09, .06, .25], [S(.07), '#9BE1FF', 0, .1, .04], [Bx(.03, .09, .02), '#fff', .062, .02, .02], [Bx(.03, .02, .09), '#fff', .062, .02, .02]]);
  const GC = { green: ['#35C274', '#1C8049'], purple: ['#8C6CF5', '#5636C4'], orange: ['#FF9A3D', '#CF5D0E'], red: ['#F5485A', '#A3142A'], boss: ['#D6206A', '#7A0F3C'] }, cache = {};
  G3.germ = (kind, legs) => {
    const key = kind + !!legs; if (!cache[key]) { const [a, b] = GC[kind], parts = [[S(.5, 20, 14), a]], n = 22; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), t = i * 2.4, x = Math.cos(t) * q, z = Math.sin(t) * q; if (z < -.72) continue; const d = new T.Vector3(x, y, z), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); parts.push([Cy(.03, .055, .2, 7), b, x * .57, y * .57, z * .57, e.x, e.y, e.z], [S(.075, 8, 6), a, x * .7, y * .7, z * .7]); }
      [-1, 1].forEach(k => parts.push([S(.145), '#fff', k * .17, .1, -.4], [S(.075), '#13193B', k * .15, .09, -.505], [Bx(.2, .045, .05), '#13193B', k * .18, .27, -.43, .2, 0, k * .45])); parts.push([S(.17), '#3B0A18', 0, -.17, -.38, 0, 0, 0, 1.15, .55, .6], [new T.ConeGeometry(.04, .09, 5), '#fff', -.08, -.13, -.47, Math.PI], [new T.ConeGeometry(.04, .09, 5), '#fff', .08, -.13, -.47, Math.PI]); if (legs) [-1, 1].forEach(k => parts.push([Cap(.07, .16), b, k * .2, -.56, 0], [S(.11), b, k * .2, -.7, -.05, 0, 0, 0, 1, .6, 1.3])); const m = merge(parts); m.geometry.keep = true; cache[key] = m.geometry; }
    const m = new T.Mesh(cache[key], new T.MeshLambertMaterial({ vertexColors: true })); m.kind = kind; return m;
  };
}
/* camera card styles are shared with camera.js; keep them here too, so 3D games don't need that file */
MBG.css('cam-ask', `.cam-ask{padding:22px;display:grid;box-sizing:border-box;background:#0B0D12 var(--pic,none) center/cover;color:#fff;z-index:5;overflow:auto}.cam-ask::before{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(7,8,12,.96) 12%,rgba(7,8,12,.7) 48%,rgba(7,8,12,.05) 88%)}.cam-ask>div{position:relative;align-self:end;justify-self:start;max-width:560px;text-align:left;display:grid;gap:10px;justify-items:start;padding:8px}.cam-ask>div>.ic{display:none}.cam-ask .ic{width:62px;height:62px}.cam-ask h3{font-size:clamp(2rem,1.5rem + 2.4vw,3.4rem);font-weight:900;text-transform:uppercase;line-height:.9;color:#fff}.cam-ask p{color:#C9CED8;font-size:1rem;line-height:1.4}.cam-ask small{color:#A9B0BE;font-size:.86rem;line-height:1.35}.cam-ask .linkbtn{color:#fff}`);
})();
