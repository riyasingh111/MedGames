/* Camera engine for the body games (Body Explorer, Germs On Me, Virus Smash).
   Body tracking: Google MediaPipe Pose Landmarker, loaded only when a player turns the camera on (about 6 MB, cached by the browser).
   The video never leaves the device: every frame is read in the browser and thrown away.
   No camera, no permission, or an old phone? The same games run on a drawn patient, with a finger or the mouse as the hand. */
(function(){
'use strict';
const MBG = window.MBG, U = MBG.util, TAU = Math.PI * 2;
const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0', GM = 'https://storage.googleapis.com/mediapipe-models/', poseModel = q => `${GM}pose_landmarker/pose_landmarker_${q}/float16/1/pose_landmarker_${q}.task`, HAND = GM + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
MBG.css('camera', `
.cam{position:relative;width:min(100%,calc((100dvh - 150px) * 1.34));margin:0 auto;border-radius:4px;overflow:hidden;background:#0B0D12;touch-action:none;user-select:none;-webkit-user-select:none;aspect-ratio:4/3}
.cam canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cam video{position:absolute;width:2px;height:2px;opacity:0;pointer-events:none}
.cam-hud{position:absolute;left:10px;right:10px;top:10px;display:flex;gap:8px;justify-content:space-between;align-items:flex-start;pointer-events:none;color:#fff;font-family:var(--font-display);z-index:2}
.cam-chip{background:rgba(9,11,17,.72);border-radius:4px;padding:6px 12px;font-weight:800;font-size:1.15rem;line-height:1.2;display:flex;gap:6px;align-items:center}
.cam-task{position:absolute;left:50%;transform:translateX(-50%);bottom:14px;width:min(92%,560px);background:rgba(9,11,17,.8);border-radius:4px;padding:11px 16px;color:#fff;text-align:center;z-index:2;pointer-events:none}
.cam-task b{display:block;font:800 clamp(1.15rem,1rem + 1vw,1.7rem)/1.15 var(--font-display)}.cam-task span{display:block;font-size:.98rem;line-height:1.35;color:#C9CED8;margin-top:3px}
.cam-ask{position:absolute;inset:0;display:grid;padding:22px;background:#0B0D12 var(--pic,none) center/cover;color:#fff;z-index:3;overflow:auto}.cam-ask::before{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(7,8,12,.96) 12%,rgba(7,8,12,.7) 48%,rgba(7,8,12,.05) 88%)}
.cam-ask>div{position:relative;align-self:end;justify-self:start;max-width:560px;text-align:left;display:grid;gap:10px;justify-items:start}.cam-ask>div>.ic{display:none}.cam-ask h3{font-size:clamp(2.2rem,1.6rem + 2.6vw,3.8rem);font-weight:900;text-transform:uppercase;line-height:.88;color:#fff}.cam-ask p{color:#E4E7ED;font-size:1.08rem;line-height:1.4}
.cam-ask small{color:#A9B0BE;font-size:.88rem;line-height:1.35}.cam-ask .linkbtn{color:#fff}
.cam-flip{position:absolute;right:10px;top:58px;width:48px;height:48px;border-radius:50%;border:0;background:rgba(9,11,17,.66);color:#fff;display:grid;place-items:center;z-index:4;padding:0}.cam-flip .ic{width:26px;height:26px}
.cam-load{width:min(300px,80vw);height:5px;background:rgba(255,255,255,.18);overflow:hidden}.cam-load i{display:block;height:100%;width:35%;background:#E3263A;animation:camload 1.1s ease-in-out infinite alternate}@keyframes camload{to{margin-left:65%}}
@media (max-width:760px){.cam{aspect-ratio:auto;width:100%;height:calc(100dvh - 92px);min-height:380px}.shell .stage:has(>.cam){padding:0}.game-ov .cam{height:calc(100dvh - 92px)}}
`);
let vision = null; const kept = {};
const files = () => vision = vision || (async () => { const v = await import(/* webpackIgnore: true */ LIB + '/vision_bundle.mjs'); return { v, f: await v.FilesetResolver.forVisionTasks(LIB + '/wasm') }; })().catch(e => { vision = null; throw e; });
/* the graphics chip first; plain processor when that fails */
const make = (k, C, o) => kept[k] = kept[k] || files().then(async ({ v, f }) => { const go = (m, delegate) => v[C].createFromOptions(f, { ...o, baseOptions: { modelAssetPath: m, delegate }, runningMode: 'VIDEO' }); let e1; for (const m of [].concat(o.model)) for (const d of ['GPU', 'CPU']) try { return await go(m, d); } catch (e) { e1 = e; } throw e1; }).catch(e => { delete kept[k]; throw e; });
/* "full" finds joints much more exactly than "lite"; small phones start with lite */
const weak = (navigator.deviceMemory || 8) < 4;
const loadPose = () => make('pose', 'PoseLandmarker', { model: weak ? poseModel('lite') : [poseModel('full'), poseModel('lite')], numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .55 }), loadHands = n => make('hand' + n, 'HandLandmarker', { model: HAND, numHands: n, minHandDetectionConfidence: .5, minHandPresenceConfidence: .5, minTrackingConfidence: .5 });
/* One-Euro filter: still when you are still, quick when you are quick */
const euro = (q, x, dt, unit) => { if (q.h == null) { q.h = x; q.d = 0; return x; } const a = c => 1 / (1 + 1 / (2 * Math.PI * c * dt)), d = (x - q.h) / dt; q.d += (d - q.d) * a(3); return q.h += (x - q.h) * a(2.2 + 5 * Math.abs(q.d) / unit); };
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, v: Math.min(a.v, b.v) });
const cam = MBG.cam = {
  mix,
  /** Opens the camera view. opts: { title, text, icon, onReady(view) } */
  open(el, ctx, opts) {
    const box = U.h(`<div class="cam"><video playsinline muted></video><canvas aria-label="${U.esc(opts.title)}"></canvas><div class="cam-ask" style="--pic:url('${(document.body.dataset.root || '/')}games/brain-games/images/covers/${ctx.id}.webp?v=5')"><div><h3>${U.esc(opts.title)}</h3><p>${U.esc(opts.text)}</p>
      <button class="cbtn red big" data-cam>Turn on my camera</button><button class="linkbtn" data-touch>Play without a camera</button><small>Your video stays on your device. Nothing is recorded or sent.</small></div></div></div>`);
    el.append(box); const cv = box.querySelector('canvas'), video = box.querySelector('video'), ask = box.querySelector('.cam-ask'), g = cv.getContext('2d'); let stream = null, det = null, hdet = null, lastV = -1, lastDet = 0, seenAt = 0, tick = 0, face = opts.facing || 'user'; const flt = {}, wantHands = opts.hands || 0, wantPose = opts.pose !== false;
    const view = { box, cv, g, W: 0, H: 0, mode: 'touch', p: {}, seen: false, unit: 40, hands: [], fingers: [], video, mirror: false, t: 0, ptr: null,
      ok(i) { const q = view.p[i]; return !!q && q.v > .45 && q.x > -20 && q.y > -20 && q.x < view.W + 20 && q.y < view.H + 20; },
      head() { const p = view.p, a = p[7], b = p[8]; if (!a || !b) return null; const w = Math.max(Math.hypot(a.x - b.x, a.y - b.y), view.unit * .8), c = mix(a, b, .5), m = p[9] && p[10] ? mix(p[9], p[10], .5) : { x: c.x, y: c.y + w * .4 }; return { x: c.x, y: c.y - w * .12, w, tilt: Math.atan2(a.y - b.y, a.x - b.x), mouth: m, v: Math.min(a.v, b.v) }; },
      frame, stop };
    const size = () => { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; cv.width = w * d; cv.height = h * d; view.W = cv.width; view.H = cv.height; view.d = d; };
    const ro = new ResizeObserver(size); ro.observe(cv); size();
    function stop() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; ro.disconnect(); }
    ctx.onStop(stop);
    const at = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * view.W, y: (e.clientY - b.top) / b.height * view.H }; };
    ctx.on(cv, 'pointerdown', e => { view.ptr = at(e); if (opts.onTap) opts.onTap(view.ptr); });
    ctx.on(window, 'pointermove', e => { if (view.ptr || e.pointerType === 'mouse') view.ptr = at(e); });
    ctx.on(window, 'pointerup', e => { if (e.pointerType !== 'mouse') view.ptr = null; });
    const flip = U.h(`<button class="cam-flip" aria-label="Switch between front and back camera">${MBG.icon('camera')}</button>`); flip.addEventListener('click', async () => { const f = face === 'user' ? 'environment' : 'user'; try { await openCam(f); } catch (e) { try { await openCam(face); } catch (x) {} } });
    const go = async mode => { view.mode = mode; view.mirror = mode === 'cam' && face === 'user'; if (opts.before) { const x = ask.firstElementChild; x.innerHTML = `<h3>${U.esc(opts.title)}</h3><p>Loading the 3D models</p><div class="cam-load"><i></i></div>`; try { await opts.before(view); } catch (e) { console.warn(e); } if (!ctx.alive()) return; } ask.remove(); if (mode === 'cam' && matchMedia('(pointer:coarse)').matches) box.append(flip); ctx.sfx('level'); opts.onReady(view); };
    async function openCam(f) { if (stream) stream.getTracks().forEach(t => t.stop()); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: f }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); if (!ctx.alive() || !box.isConnected) { s.getTracks().forEach(t => t.stop()); return; } stream = s; const real = (s.getVideoTracks()[0].getSettings() || {}).facingMode; face = real || f; view.mirror = face === 'user'; for (const k in flt) delete flt[k]; video.srcObject = s; await video.play(); }
    box.querySelector('[data-touch]').addEventListener('click', () => go('touch'));
    box.querySelector('[data-cam]').addEventListener('click', async () => {
      const inner = ask.firstElementChild, fail = m => { inner.innerHTML = `<h3>No camera, no problem</h3><p>${m}</p><button class="cbtn red big">Play without a camera</button>`; inner.querySelector('button').addEventListener('click', () => go('touch')); };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fail('This browser can’t open the camera on this page.');
      inner.innerHTML = `<h3>Getting ready</h3><p data-s>Please allow the camera when your browser asks.</p><div class="cam-load"><i></i></div><small>${U.esc(opts.stand || 'Stand about 2 big steps back, with your head and arms in view.')}</small>`;
      try { await openCam(face); }
      catch (e) { return fail(e.name === 'NotAllowedError' ? 'The camera was not allowed. You can still play with your finger or mouse.' : 'We couldn’t find a camera. You can still play with your finger or mouse.'); }
      if (!ctx.alive() || !box.isConnected) return stop();
      const s = inner.querySelector('[data-s]'); if (s) s.textContent = 'Loading the body scanner. The first time takes a few seconds.';
      try { [det, hdet] = await Promise.all([wantPose ? loadPose() : null, wantHands ? loadHands(wantHands).catch(e => { if (!wantPose) throw e; return null; }) : null]); } catch (e) { console.warn(e); stop(); return fail('The body scanner could not load. Check your internet, or play without a camera.'); }
      if (ctx.alive() && box.isConnected) go('cam'); else stop();
    });
    const put = (i, x, y, v, z) => { const o = view.p[i]; if (!o) view.p[i] = { x, y, z: z || 0, v, tx: x, ty: y, tz: z || 0 }; else { o.tx = x; o.ty = y; o.tz = z || 0; o.v += (v - o.v) * .5; } };
    const F = k => flt[k] = flt[k] || {};
    /* The picture on the screen is always the exact picture the joints were found in, so bones and germs never trail behind the body. */
    const still = document.createElement('canvas'), sg = still.getContext('2d', { alpha: false }); let has = false, slow = 0, runs = 0, lite = weak;
    function grab() { const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return false; const k = Math.min(1, 1280 / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k); if (still.width !== w || still.height !== h) { still.width = w; still.height = h; } sg.drawImage(video, 0, 0, w, h); return has = true; }
    /* a device that needs too long for the exact model gets the light one, so the picture stays smooth */
    function speed(ms) { if (lite || !det) return; slow += ms; if (++runs < 30) return; const m = slow / runs; slow = runs = 0; if (m > 62) { lite = true; make('poseL', 'PoseLandmarker', { model: poseModel('lite'), numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .55 }).then(d => { if (ctx.alive()) det = d; }).catch(() => {}); } }
    function read(dt0, now) {
      const vw = video.videoWidth || 4, vh = video.videoHeight || 3, k = Math.max(view.W / vw, view.H / vh), dw = vw * k, dh = vh * k, ox = (view.W - dw) / 2, oy = (view.H - dh) / 2, X = m => ox + (view.mirror ? 1 - m.x : m.x) * dw; tick++;
      if (det) { let q = null; try { const r = det.detectForVideo(still, now); q = r && r.landmarks && r.landmarks[0]; } catch (e) {} if (q) { if (now - seenAt > 700) for (const n in flt) if (n[0] === 'p') delete flt[n]; seenAt = now; q.forEach((m, i) => { const u = view.unit; put(i, euro(F('px' + i), X(m), dt0, u), euro(F('py' + i), oy + m.y * dh, dt0, u), m.visibility == null ? 1 : m.visibility, euro(F('pz' + i), m.z * dw, dt0, u * 3)); }); } }
      if (hdet && (!det || tick % 2 === 0)) { let L = []; try { const r = hdet.detectForVideo(still, now); L = (r && r.landmarks) || []; } catch (e) {} const old = view.fingers, d2 = det ? dt0 * 2 : dt0; view.fingers = L.map(h => { const c = { x: X(h[9]), y: oy + h[9].y * dh }; let o = null, bd = view.W * .16; old.forEach(f => { const d = Math.hypot(f[9].tx - c.x, f[9].ty - c.y); if (d < bd && !f.used) { bd = d; o = f; } }); if (o) o.used = 1; const n = h.map((m, i) => { const q = o ? o[i] : null, sz = Math.hypot(X(h[5]) - X(h[17]), (h[5].y - h[17].y) * dh) + 1, e = q ? q.e : [{}, {}]; const x = euro(e[0], X(m), d2, sz), y = euro(e[1], oy + m.y * dh, d2, sz); return { x: q ? q.x : x, y: q ? q.y : y, z: m.z * dw, tx: x, ty: y, e }; }); n.id = o ? o.id : ++view.fid; n.age = o ? o.age + 1 : 0; n.miss = 0; return n; }); old.forEach(f => { if (!f.used && f.miss < 3) { f.miss++; view.fingers.push(f); } delete f.used; }); if (!det && L.length) seenAt = now; }
    }
    view.fid = 0;
    /** Call once per frame, first: finds the body, draws the picture, updates view.p, view.hands and view.fingers. */
    function frame(dt, tint = .35) {
      view.t += dt; const { W, H } = view, now = performance.now();
      if (view.mode === 'cam') {
        const vw = video.videoWidth || 4, vh = video.videoHeight || 3, k = Math.max(W / vw, H / vh), dw = vw * k, dh = vh * k, ox = (W - dw) / 2, oy = (H - dh) / 2;
        if (video.currentTime !== lastV && now - lastDet > 24) { const d0 = U.clamp((now - lastDet) / 1000, .02, .2); lastV = video.currentTime; lastDet = now; if (grab()) { read(d0, now); speed(performance.now() - now); } }
        const e = 1; for (const i in view.p) { const o = view.p[i]; o.x += (o.tx - o.x) * e; o.y += (o.ty - o.y) * e; o.z += (o.tz - o.z) * e; } view.fingers.forEach(f => f.forEach(o => { o.x += (o.tx - o.x) * e; o.y += (o.ty - o.y) * e; }));
        view.seen = now - seenAt < 700 || !wantPose;
        g.save(); if (view.mirror) { g.translate(W, 0); g.scale(-1, 1); } if (has) g.drawImage(still, ox, oy, dw, dh); g.restore();
        if (tint) { g.fillStyle = `rgba(8,10,16,${tint})`; g.fillRect(0, 0, W, H); }
      } else {
        view.seen = true; if (opts.backdrop) opts.backdrop(g, W, H, view.t); else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#20303A'); gr.addColorStop(.72, '#3E5660'); gr.addColorStop(.721, '#26353C'); gr.addColorStop(1, '#141D22'); g.fillStyle = gr; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W / 2, H * .3, 0, W / 2, H * .3, H * .8); l.addColorStop(0, 'rgba(190,225,235,.4)'); l.addColorStop(1, 'rgba(190,225,235,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); }
        if (view.body && view.body.human) view.body.patient(dt, view.act);
      }
      const p = view.p, a = p[11], b = p[12], h7 = p[7], h8 = p[8];
      if (a && b) view.unit = Math.max(view.W * .03, Math.hypot(a.x - b.x, a.y - b.y) * .42, h7 && h8 ? Math.hypot(h7.x - h8.x, h7.y - h8.y) : 0) * .5 + view.unit * .5;
      // hands: from the camera, the middle of each hand; otherwise the finger or mouse
      const old = view.hands, H2 = [];
      if (view.mode === 'cam') [[15, 19, 'L'], [16, 20, 'R']].forEach(([w, f, side]) => { if (!view.ok(w) || !view.seen) return; const f1 = p[f] || p[w], x = p[w].x + (f1.x - p[w].x) * 1.1, y = p[w].y + (f1.y - p[w].y) * 1.1; H2.push({ side, x, y }); });
      if (view.ptr) H2.push({ side: 'P', x: view.ptr.x, y: view.ptr.y });
      H2.forEach(h => { const o = old.find(q => q.side === h.side); h.px = o ? o.x : h.x; h.py = o ? o.y : h.y; const k = Math.max(dt, .008); const c = view.mode === 'cam' && h.side !== 'P' && o ? Math.min(1, dt * 24) : 1, l = (a, b) => (a || 0) + (b - (a || 0)) * c; h.sp = l(o && o.sp, Math.hypot(h.x - h.px, h.y - h.py) / k / view.unit); h.vx = l(o && o.vx, (h.x - h.px) / k); h.vy = l(o && o.vy, (h.y - h.py) / k); });
      view.hands = H2;
      if (view.mode === 'cam' && !view.seen && !opts.quiet) { g.fillStyle = 'rgba(8,10,16,.55)'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${Math.min(W * .05, 30 * view.d)}px "Saira Condensed",sans-serif`; g.fillText('Step back so I can see you', W / 2, H * .48); }
    }
    return view;
  },
  /** Draws the soap glove or fist where the player's hands are. */
  hands(v, icon = 'soap', size = 1.15) { v.hands.forEach(h => { const s = v.unit * size, im = MBG.iconImg(icon); v.g.fillStyle = 'rgba(255,255,255,.22)'; v.g.beginPath(); v.g.arc(h.x, h.y, s * .72, 0, TAU); v.g.fill(); if (im.complete) v.g.drawImage(im, h.x - s / 2, h.y - s / 2, s, s); }); },
};
})();
