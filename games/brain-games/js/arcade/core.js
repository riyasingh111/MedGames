/* Medindia Brain Games. Created, designed and developed by Riya Singh. */
/* Medindia Brain Games: core engine.
   Loads game modules on demand, runs sessions (intro → play → results), saves progress,
   plays sound, and drives Nuri (the talking companion).
   Events for other scripts (social.js, room.js): MBG.on('start'|'score'|'result'|'close', fn). */
(function(){
'use strict';
const D = window.MBG_DATA;
const MBG = window.MBG = window.MBG || {};
const ROOT = document.body.dataset.root || '';
MBG.data = D; MBG.root = ROOT;
const GAMES = D.games, GBY = {};
GAMES.forEach((g, i) => { g.index = i; GBY[g.id] = g; });
MBG.meta = id => GBY[id];
MBG.gameUrl = id => ROOT + 'brain-games/' + (GBY[id] ? GBY[id].slug : id + '.htm');
const ASSET_V = '20261305';
const CFG = MBG.cfg = Object.assign({ demo: 'ask', demoRounds: 1 }, window.MBG_CFG || {});
/* tiny event bus */
const bus = {};
MBG.on = (e, f) => { (bus[e] = bus[e] || []).push(f); };
MBG.emit = (e, d) => { (bus[e] || []).forEach(f => { try { f(d); } catch (err) { console.error(err); } }); };

/** Picks n things this player has not seen yet (remembered on this device). When too few are left, the oldest come back first. */
MBG.fresh = (key, list, n, id = x => typeof x === 'string' ? x : Array.isArray(x) ? x[0] + '|' + x[1] : (x.q || x.w) + (x.v || '')) => {
  const H = s => { let a = 7; for (const c of String(s)) a = (a * 31 + c.charCodeAt(0)) | 0; return a; }, seen = S.seen = S.seen || {}, old = seen[key] || [], ids = new Map(list.map(x => [H(id(x)), x]));
  const pool = U.shuffle([...ids.keys()].filter(k => !old.includes(k))), back = old.filter(k => ids.has(k)), got = pool.concat(back).slice(0, n);
  seen[key] = old.filter(k => ids.has(k) && !got.includes(k)).concat(got).slice(-Math.max(n, ids.size - 1)); MBG.save(); return U.shuffle(got).map(k => ids.get(k));
};
/** Darkens the edges of a 3D picture (night, fog), under the buttons. */
MBG.gloom = (cv, a = .93) => cv && cv.insertAdjacentHTML('afterend', `<div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 52%,transparent 0 24%,rgba(4,7,14,${a * .55}) 46%,rgba(4,7,14,${a}) 80%)"></div>`);
/* ---------- utils ---------- */
const U = MBG.util = {
  rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  shuffle(arr, r = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
  pick(arr, r = Math.random) { return arr[Math.floor(r() * arr.length)]; },
  int(a, b, r = Math.random) { return a + Math.floor(r() * (b - a + 1)); },
  esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  $(s, r = document) { return r.querySelector(s); },
  $$(s, r = document) { return Array.from(r.querySelectorAll(s)); },
  range(n) { return Array.from({ length: n }, (_, i) => i); },
  reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; },
  stars(n, max = 3) { return '★'.repeat(n) + '☆'.repeat(max - n); }
};
const { $, $$, esc, h } = U;
/* Each game ships its own CSS; injected once on first load */
MBG.css = (id, text) => { if (document.querySelector(`style[data-css="${id}"]`)) return; const s = document.createElement('style'); s.dataset.css = id; s.textContent = text; document.head.appendChild(s); };

/* ---------- store ---------- */
const KEY = 'mbg-v2';
const S = MBG.state = { plays: {}, best: {}, level: {}, stars: {}, points: 0, playSec: 0, breakShown: false,
  settings: { sound: true, music: 'on', voice: true, rate: 'normal', size: 'm', nuri: true, shapes: true, theme: 'auto' } };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { Object.assign(S, s); S.settings = Object.assign({ sound: true, music: 'on', voice: true, rate: 'normal', size: 'm', nuri: true, shapes: true, theme: 'auto' }, s.settings || {}); } } catch (e) {}
const save = MBG.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
MBG.totalStars = () => Object.values(S.stars).reduce((t, lv) => t + Object.values(lv).reduce((a, b) => a + b, 0), 0);
MBG.unlocked = id => S.level[id] || 1;

/* ---------- sound ---------- */
const Snd = MBG.sound = {
  ctx: null,
  ensure() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  tone(f, d, type = 'sine', vol = .12, delay = 0, f2) {
    const c = this.ensure(); if (!c) return; const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05);
  },
  play(kind, n) {
    if (!S.settings.sound || MBG.adActive) return;
    if (MBG.music) MBG.music.cue(kind);
    try {
      switch (kind) {
        case 'pop': this.tone(600, .07, 'sine', .1, 0, 900); break;
        case 'click': this.tone(900, .03, 'triangle', .06); break;
        case 'tick': this.tone(1400, .025, 'triangle', .04); break;
        case 'good': this.tone(660, .1, 'sine', .11); this.tone(990, .14, 'sine', .1, .08); break;
        case 'bad': this.tone(220, .18, 'sawtooth', .05, 0, 150); break;
        case 'merge': this.tone(300 + (n || 1) * 60, .09, 'sine', .1, 0, 500 + (n || 1) * 80); break;
        case 'coin': this.tone(988, .07, 'square', .05); this.tone(1319, .18, 'square', .05, .07); break;
        case 'swoosh': this.tone(400, .15, 'triangle', .05, 0, 1200); break;
        case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .16, 'sine', .11, i * .1)); break;
        case 'lose': [392, 349, 311, 262].forEach((f, i) => this.tone(f, .3, 'triangle', .1, i * .2)); break;
        case 'win': [523, 659, 784].forEach((f, i) => this.tone(f, .18, 'sine', .12, i * .12)); this.tone(1047, .4, 'sine', .12, .36); break;
        case 'note': this.tone([329.6, 261.6, 392, 220, 440, 493.9][n || 0], .32, 'triangle', .13); break;
      }
    } catch (e) {}
  }
};
const sfx = MBG.sfx = (k, n) => Snd.play(k, n);

/* ---------- voice (Nuri talks) ---------- */
const V = MBG.voice = {
  ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  voice: null, unlocked: false, warned: false, heard: false,
  pickVoice() {
    if (!this.ok) return; const vs = speechSynthesis.getVoices(); if (!vs.length) return;
    const pref = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Ava', 'Allison', 'Karen', 'Victoria'];
    this.voice = vs.find(v => /en[-_]US/i.test(v.lang) && pref.some(p => v.name.includes(p))) || vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || vs[0];
  },
  unlock() {
    Snd.ensure();
    if (!this.ok || this.unlocked) return; this.unlocked = true;
    try { this.pickVoice(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {}
  },
  speak(text, o = {}) {
    if (!this.ok || !S.settings.voice || MBG.adActive) return false;
    const clean = String(text).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
    if (!clean) return false;
    try {
      if (!this.voice) this.pickVoice();
      speechSynthesis.cancel();
      if (speechSynthesis.paused) speechSynthesis.resume();
      setTimeout(() => {
        const u = new SpeechSynthesisUtterance(clean);
        if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-US';
        u.rate = o.rate || (S.settings.rate === 'slow' ? .85 : 1.0); u.pitch = o.pitch || 1.35; u.volume = 1;
        u.onstart = () => { this.heard = true; Nuri.talking(true); };
        u.onend = u.onerror = () => Nuri.talking(false);
        speechSynthesis.speak(u);
        setTimeout(() => {
          if (!this.heard && !this.warned && !speechSynthesis.speaking) {
            this.warned = true;
            /* no voice in this browser: the captions on screen say the same */
          }
        }, 2500);
      }, 70);
      return true;
    } catch (e) { return false; }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) {} Nuri.talking(false); }
};
if (V.ok) { V.pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', () => V.pickVoice()); } catch (e) { speechSynthesis.onvoiceschanged = () => V.pickVoice(); } }
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => V.unlock(), { capture: true, passive: true }));

/* ---------- toast ---------- */
function toast(text, ms = 2600) {
  let t = $('#mbgToast'); if (!t) { t = h('<div id="mbgToast" class="toast" role="status" aria-live="polite"></div>'); document.body.appendChild(t); }
  t.textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}
MBG.toast = toast;

/* ---------- shared UI pieces ---------- */
MBG.ui = {
  /* On-screen number pad with an answer box. onEnter(value, api) runs when ✓ is pressed. */
  numpad(host, onEnter, opts = {}) {
    let val = '';
    host.innerHTML = `<div class="answer-box" aria-live="polite">?</div><div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="del" aria-label="Delete">⌫</button><button data-k="0">0</button><button data-k="ok" aria-label="Check answer" style="background:var(--green);color:#fff;box-shadow:0 4px 0 var(--green-d)">✓</button></div>`;
    const box = host.querySelector('.answer-box');
    const paint = () => { box.textContent = val || '?'; box.className = 'answer-box'; };
    const api = {
      press(k) { if (api.locked) return; if (k === 'del') val = val.slice(0, -1); else if (k === 'ok') { if (val !== '') onEnter(+val, api); return; } else if (val.length < (opts.max || 6)) val += k; sfx('click'); paint(); },
      clear() { val = ''; paint(); }, mark(ok) { box.classList.add(ok ? 'right' : 'wrong'); }, locked: false, host, get value() { return val; }
    };
    host.querySelector('.numpad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) api.press(b.dataset.k); });
    return api;
  },
  /* Map physical keys to a numpad api */
  numKeys(ctx, api) {
    ctx._numApi = api; // only the newest pad listens to the keyboard
    if (ctx._numKeys) return; ctx._numKeys = true;
    ctx.on(window, 'keydown', e => { const p = ctx._numApi; if (!p || !p.host || !p.host.isConnected) return; if (/^[0-9]$/.test(e.key)) p.press(e.key); else if (e.key === 'Backspace') p.press('del'); else if (e.key === 'Enter') { e.preventDefault(); p.press('ok'); } });
  }
};

/* ---------- Nuri widget ---------- */
const Nuri = MBG.nuri = {
  el: null, bubble: null, text: null, acts: null, hideT: null, lastCheer: 0, pendingGreet: null,
  init() {
    const dock = h(`<div class="nuri-dock" id="nuriDock">
      <div class="bubble" id="nuriBubble" role="status" aria-live="polite" hidden><p id="nuriText"></p><div class="bubble-acts" id="nuriActs"></div><button class="bubble-x" aria-label="Hide message">×</button></div>
      <button class="nuri-btn" id="nuriBtn" aria-label="Nuri, your guide. Tap for a fun fact.">${MBG.art.nuri()}</button></div>`);
    document.body.appendChild(dock);
    this.el = $('.nuri-svg', dock); this.bubble = $('#nuriBubble'); this.text = $('#nuriText'); this.acts = $('#nuriActs');
    $('.bubble-x', dock).addEventListener('click', () => { this.hide(); V.stop(); });
    $('#nuriBtn').addEventListener('click', () => { V.unlock(); this.say(U.pick(D.content.facts), 'wow'); });
    this.apply();
  },
  apply() { document.body.classList.toggle('nuri-off', !S.settings.nuri); },
  mood(m) { if (this.el) this.el.dataset.mood = m; },
  talking(on) { if (this.el) this.el.classList.toggle('talking', !!on); },
  say(text, mood = 'happy', actions, o = {}) {
    if (!this.el) return;
    this.text.textContent = text; this.acts.innerHTML = '';
    (actions || []).forEach(a => { const b = h(`<button class="${a.alt ? 'alt' : ''}">${esc(a.label)}</button>`); b.addEventListener('click', a.fn); this.acts.appendChild(b); });
    this.bubble.hidden = false; this.mood(mood);
    this.el.classList.remove('bounce'); void this.el.getBoundingClientRect(); this.el.classList.add('bounce');
    if (!o.silent) V.speak(text);
    clearTimeout(this.hideT);
    const inGame = document.body.classList.contains('in-game');
    if (!actions && (inGame || o.autoHide)) this.hideT = setTimeout(() => this.hide(), Math.max(3500, text.length * 70));
  },
  hide() { if (this.bubble) this.bubble.hidden = true; },
  line(k, mood, throttle) {
    const now = Date.now();
    if (throttle && now - this.lastCheer < 8000) return;
    this.lastCheer = now;
    const arr = D.content.nuri[k]; if (arr) this.say(U.pick(arr), mood);
  }
};

/* ---------- confetti ---------- */
function confetti() {
  if (U.reduced()) return;
  const cv = h('<canvas class="confetti" aria-hidden="true"></canvas>'); document.body.appendChild(cv);
  const d = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight; cv.width = W * d; cv.height = H * d; const c = cv.getContext('2d'); c.scale(d, d);
  const cols = MBG.art.ballColors; const P = U.range(140).map(() => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: U.pick(cols) }));
  let t0 = performance.now();
  (function f(t) { const k = (t - t0) / 1000; c.clearRect(0, 0, W, H);
    P.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); c.restore(); });
    if (k < 2.2) requestAnimationFrame(f); else cv.remove(); })(t0);
}
MBG.confetti = confetti;

/* ---------- shared by Ball Sort and Water Sort: a shuffled level that is proven solvable ---------- */
MBG.sortSolvable = (tubes, cap, limit = 9000) => {
  const seen = new Set(), done = t => t.every(x => !x.length || (x.length === cap && x.every(b => b === x[0])));
  const stack = [tubes.map(t => t.slice())]; let n = 0;
  while (stack.length) {
    const s = stack.pop(); if (done(s)) return true; if (++n > limit) return false;
    const next = [];
    for (let i = 0; i < s.length; i++) {
      const f = s[i]; if (!f.length) continue; const c = f[f.length - 1]; let run = 1; while (run < f.length && f[f.length - 1 - run] === c) run++;
      if (run === f.length && f.length === cap) continue; let empty = false;
      for (let j = 0; j < s.length; j++) {
        const t = s[j]; if (i === j || t.length >= cap) continue;
        if (!t.length) { if (empty || run === f.length) continue; empty = true; } else if (t[t.length - 1] !== c) continue;
        const k = Math.min(run, cap - t.length), m = s.map(x => x.slice()); for (let q = 0; q < k; q++) m[j].push(m[i].pop());
        const key = m.map(x => x.join('')+'|').sort().join(); if (!seen.has(key)) { seen.add(key); next.push([t.length ? k + 1 : 0, m]); }
      }
    }
    next.sort((a, b) => a[0] - b[0]).forEach(x => stack.push(x[1]));
  }
  return false;
};
MBG.sortLevel = (colors, cap, empty, rng) => {
  for (let k = 0; ; k++) {
    const b = U.shuffle(U.range(colors).flatMap(c => new Array(cap).fill(c)), rng), t = U.range(colors).map(i => b.slice(i * cap, i * cap + cap));
    if (t.some(x => x.every(q => q === x[0]))) continue; for (let i = 0; i < empty + (k > 24 ? 1 : 0); i++) t.push([]);
    if (MBG.sortSolvable(t, cap)) return t;
  }
};

/* ---------- heroes: the same team in every action game (saved on this device) ---------- */
const HEROES = MBG.HEROES = [['nurse-a', 'speed', 'Runs faster'], ['doc-b', 'heal', 'Heals over time'], ['medic', 'shield', 'Starts with a shield'], ['surgeon', 'hit', 'Hits harder'], ['hero', 'power', 'Powers charge faster'], ['robot', 'magnet', 'Pulls in pickups']];
MBG.hero = () => { const h = HEROES.find(x => x[0] === S.hero) || HEROES[0]; return { id: h[0], perk: h[1], text: h[2], name: MBG.faceName[h[0]] }; };
MBG.heroPicker = (host, o) => {
  const el = document.createElement('div'); host.append(el);
  const paint = () => { const c = MBG.hero(); el.innerHTML = `<div><h3>Choose your hero</h3><div class="heroes" role="radiogroup" aria-label="Choose your hero">${HEROES.map(h => `<button type="button" role="radio" aria-checked="${h[0] === c.id}" data-h="${h[0]}" aria-label="${MBG.faceName[h[0]]}: ${h[2]}">${MBG.face(h[0])}</button>`).join('')}</div><p class="hero-perk"><b>${esc(c.name)}</b>${o && o.plain ? '' : ' ' + esc(c.text)}</p></div>`; };
  paint(); el.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; S.hero = b.dataset.h; save(); sfx('pop'); paint(); if (o && o.onPick) o.onPick(); });
};

/* ---------- game loading ---------- */
const defs = MBG.defs = {}; const waiting = {};
MBG.register = (id, def) => { defs[id] = def; (waiting[id] || []).forEach(f => f(def)); delete waiting[id]; };
/* libraries each game needs */
const W = ['three3d', 'world3d', 'germ-facts'], BODY = [...W, 'camera', 'body3d'];
const MORE = ['more-content'], NEEDS = { 'trivia-gems': MORE, 'riddles': MORE, 'iq-puzzles': MORE, 'mix-words': MORE, 'word-search': MORE, 'emoji-pix': MORE, 'medical-bingo': MORE, 'doctor-game': W.concat(MORE), 'patient-care': W, 'what-would-you-do': W.concat(MORE), 'body-explorer': BODY, 'germs-on-me': BODY, 'virus-smash': BODY, 'body-journey': BODY, 'snap-germs': BODY, 'germ-wars-ar': W, 'code-red': W, 'hidden-virus': W, 'medical-run': W, 'brush-teeth': W, 'germ-hammer': W, 'quit-city': W, 'block-clinic': W, 'hospital-kingdom': W.concat('hospital-life'), 'medical-polo': W, 'immune-defense': W, 'cpr-hero': W, 'blood-bank': W }, libs = {};
MBG.assetV = ASSET_V;
const loadLib = n => libs[n] = libs[n] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = ROOT + 'games/brain-games/js/arcade/' + n + '.js?v=' + ASSET_V; s.onload = ok; s.onerror = () => { libs[n] = null; no(new Error('load')); }; document.head.appendChild(s); });
/* these draw their patients as 3D pictures, so the people must be here first */
const PEOPLE = ['doctor-game', 'patient-care', 'what-would-you-do'];
/* ---------- music (js/arcade/music.js, loaded with the first game) ---------- */
let tuneNow = null;
const band = {
  start(id, o) { tuneNow = [id, o]; if (!S.settings.sound || S.settings.music === 'off') { band.quiet(); return; } loadLib('music').then(() => { if (tuneNow && tuneNow[1] === o) MBG.music.start(id, o); }).catch(() => {}); },
  quiet() { if (MBG.music) MBG.music.stop(); },
  stop() { tuneNow = null; band.quiet(); },
  /** plays the ending; false when music is off, so the short sound plays instead */
  finish(win, stars) { tuneNow = null; return !!(MBG.music && MBG.music.finish(win, stars)); },
  /** after a change in the settings */
  sync() { if (tuneNow && S.settings.sound && S.settings.music !== 'off' && !(MBG.music && MBG.music.on())) band.start(tuneNow[0], tuneNow[1]); }
};
MBG.band = band;
const loadGame = id => (NEEDS[id] || []).reduce((p, n) => p.then(() => loadLib(n)), Promise.resolve()).then(() => PEOPLE.includes(id) ? MBG.w3.load('people') : 0).then(() => loadScript(id));
function loadScript(id) {
  if (defs[id]) return Promise.resolve(defs[id]);
  return new Promise((res, rej) => {
    (waiting[id] = waiting[id] || []).push(res);
    if (!document.querySelector(`script[data-game="${id}"]`)) {
      const s = document.createElement('script'); s.src = ROOT + 'games/brain-games/js/arcade/games/' + id + '.js?v=' + ASSET_V; s.dataset.game = id;
      s.onerror = () => rej(new Error('Could not load ' + id)); document.head.appendChild(s);
    }
  });
}
MBG.loadGame = loadGame;

/* ---------- challenge codes ---------- */
const codeFor = (g, seed, mode, level, score) => `G${String(g.index + 1).padStart(2, '0')}-${seed}-${level ? 'L' + level : (mode === 'classic' ? 'C' : 'Q')}-${score}`;
MBG.parseCode = str => {
  const m = String(str).trim().toUpperCase().match(/^G(\d{2,3})-(\d{1,7})-(Q|C|L\d{1,4})-(\d{1,7})$/);
  if (!m) return null; const g = GAMES[+m[1] - 1]; if (!g) return null;
  return { id: g.id, seed: +m[2], mode: m[3] === 'C' ? 'classic' : m[3][0] === 'L' && g.goal ? 'level' : 'quick', level: m[3][0] === 'L' ? +m[3].slice(1) : 0, target: +m[4] };
};

/* ---------- sessions ---------- */
let active = null;
class Session {
  constructor(container, id, opts = {}) {
    if (window.MiGameAds) MiGameAds.load();
    this.c = container; this.id = id; this.m = GBY[id]; this.opts = opts; this.inline = !!opts.inline;
    this.timers = []; this.offs = []; this.token = 0; this.score = 0; this.def = null;
    container.innerHTML = `<div class="shell" style="--cc:var(--cat-${this.m.category})">
      <div class="shell-bar">
        <button class="ibtn sh-back" aria-label="${this.inline ? 'Game menu' : 'Close game'}">${MBG.icon(this.inline ? 'menu' : 'close')}</button>
        <div class="sh-title"><b class="sh-name">${esc(this.m.name)}</b><span class="sh-sub"></span></div>
        <div class="sh-score"><span>Score</span><b class="sh-pts">0</b></div>
        <button class="ibtn sh-sound" aria-label="Sound and voice on or off"></button>
      </div>
      <div class="stage" tabindex="-1"></div></div>`;
    this.stage = $('.stage', container); this.sub = $('.sh-sub', container); this.pts = $('.sh-pts', container);
    $('.sh-back', container).addEventListener('click', () => { if (this.inline) { document.body.classList.remove('in-game'); this.intro(); } else closeOverlay(); });
    const sb = $('.sh-sound', container); const paint = () => { sb.innerHTML = MBG.icon(S.settings.sound || S.settings.voice ? 'sound' : 'mute'); };
    paint(); sb.addEventListener('click', () => { const on = !(S.settings.sound || S.settings.voice); S.settings.sound = on; S.settings.voice = on; save(); paint(); if (!on) V.stop(); else Nuri.say('Sound is on!', 'happy'); syncSoundButtons(); });
    this._paintSound = paint;
    this.stage.innerHTML = '<div class="loading">Loading…</div>';
    loadGame(id).then(def => { this.def = def; this.intro(); }).catch(() => { this.stage.innerHTML = '<p class="err">This game could not load. Check your connection and try again.</p>'; });
  }
  clear() { this.timers.forEach(t => { clearTimeout(t); clearInterval(t); }); this.timers = []; this.offs.forEach(f => f()); this.offs = []; this.token++; if (this.def && this.def.cleanup) try { this.def.cleanup(); } catch (e) {} }
  setScore(n) { this.score = Math.round(n); this.pts.textContent = this.score.toLocaleString('en-US'); if (this.run) MBG.emit('score', { session: this, id: this.id, score: this.score, progress: this.sub.textContent + (this.pos || '') }); }
  intro() {
    this.clear(); band.stop(); this.pos = ''; this.setScore(0); this.sub.textContent = '';
    const m = this.m, o = this.opts, def = this.def;
    if (o.room) { this.start({ mode: o.mode || 'quick', level: o.level || 1 }); return; } // live rooms skip the intro
    let mode = o.mode || (m.goal ? 'level' : 'quick');
    let level = o.level || (m.levels || m.goal ? MBG.unlocked(m.id) : 0);
    const maxL = MBG.unlocked(m.id);
    let pick = '';
    if (o.target != null) pick = `<div class="banner">Challenge! Your friend scored <b>${o.target.toLocaleString('en-US')}</b>${o.level ? ' on level ' + o.level : ''}. Same puzzle. Can you beat it?</div>`;
    else if (o.chain) pick = `<div class="banner">Daily Workout · game ${o.chain.idx + 1} of ${o.chain.list.length}</div>`;
    else if (m.levels || m.goal) {
      const top = Math.max(maxL + 6, 30), sv = S.stars[m.id] || {};
      if (m.goal) pick = `<div class="modes three" role="group" aria-label="Choose a mode">${['level'].concat(m.modes ? ['quick', 'classic'] : ['quick']).map(k => `<button class="mode ${k === mode ? 'on' : ''}" data-m="${k}" aria-pressed="${k === mode}"><b>${{ level: 'Levels', quick: m.modes ? 'Quick' : 'Free play', classic: 'Classic' }[k]}</b><span>${k === 'level' ? 'Beat the goal, earn stars' : m.modes ? esc(m.modes[k]) : 'Go for your best score'}</span></button>`).join('')}</div>`;
      pick += `<div class="lvl-pick" ${mode === 'level' || m.levels ? '' : 'hidden'}><p class="lvl-label">Choose a level${maxL > 1 && MBG.shareProgress ? ' <button type="button" class="linkbtn" data-prog>Share my progress</button>' : ''}</p><div class="lvl-grid">${U.range(top).map(i => { const L = i + 1, lock = L > maxL;
        return `<button class="lvl ${L === level ? 'on' : ''} ${lock ? 'locked' : ''}" data-l="${L}" ${lock ? 'disabled aria-label="Level ' + L + ' locked"' : 'aria-label="Level ' + L + '"'}><b>${lock ? MBG.icon('lock') : L}</b><i>${sv[L] ? MBG.icon('star').repeat(sv[L]) : ''}</i></button>`; }).join('')}</div></div>`;
    } else if (m.modes) {
      pick = `<div class="modes" role="group" aria-label="Choose a mode">${['quick', 'classic'].map(k => `<button class="mode ${k === mode ? 'on' : ''}" data-m="${k}" aria-pressed="${k === mode}"><b>${k === 'quick' ? 'Quick' : 'Classic'}</b><span>${esc(m.modes[k])}</span></button>`).join('')}</div>`;
    }
    const best = S.best[m.id];
    this.stage.innerHTML = `<div class="intro">
      <div class="intro-art"><img src="${MBG.art.cover(m.id, m.wide)}" alt="" width="1600" height="${m.wide ? 800 : 1200}"><div class="intro-top"><h2>${esc(m.name)}</h2><p class="intro-lead">${esc(m.tagline || m.intro)}</p>
        <div class="intro-go"><button class="cbtn red big" id="goBtn">Play<span id="goW" ${m.levels || (m.goal && mode === 'level') ? '' : 'hidden'}> level <span id="goL">${level || 1}</span></span></button>
        ${best ? `<span class="best-chip">Best ${best.toLocaleString('en-US')}</span>` : ''}</div></div></div>
      <div class="intro-body">
        ${pick}
        <div class="setup" id="setup"></div>
        <div class="rules"><h3>How to play</h3><ol>${m.howTo.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ol></div>
        ${m.category === 'vision' || m.id === 'reaction-time' ? '<p class="fine">Just for fun, not a medical test.</p>' : ''}
      </div></div>`;
    $$('.mode', this.stage).forEach(b => b.addEventListener('click', () => { mode = b.dataset.m; $$('.mode', this.stage).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      if (m.goal) { const on = mode === 'level'; const lp = $('.lvl-pick', this.stage); if (lp) lp.hidden = !on; $('#goW', this.stage).hidden = !on; } sfx('click'); }));
    $$('.lvl:not(.locked)', this.stage).forEach(b => b.addEventListener('click', () => { level = +b.dataset.l; $$('.lvl', this.stage).forEach(x => x.classList.toggle('on', x === b)); $('#goL', this.stage).textContent = level; sfx('click'); }));
    const pg = $('[data-prog]', this.stage); if (pg) pg.addEventListener('click', () => MBG.shareProgress(m.id));
    const cur = $('.lvl.on', this.stage); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (def.setup) def.setup($('#setup', this.stage), { meta: m, state: S, save, target: o.target != null }); else $('#setup', this.stage).remove();
    $('#goBtn', this.stage).addEventListener('click', () => this.start({ mode, level }));
    if (!this.inline) $('#goBtn', this.stage).focus();
  }
  start(cfg) {
    // "Required" sign-up mode: one free round per game, then an account is needed. The default ("ask") never blocks.
    if (!this.opts.room && MBG.demoGate && !MBG.demoGate(this.m.id, () => this.start(cfg))) return;
    this.clear(); const tok = this.token; const m = this.m, self = this;
    const goalMode = !!m.goal && cfg.mode === 'level' && !this.opts.room;
    const level = m.levels || goalMode ? (cfg.level || 1) : 0;
    const goal = goalMode ? Math.min(m.goal.max, m.goal.base + m.goal.step * (level - 1)) : 0;
    const seed = this.opts.seed || (level ? (level * 7919 + m.index * 104729) % 9999991 : Math.floor(Math.random() * 899999) + 100000);
    this.run = { mode: cfg.mode || 'quick', level, seed, goal, t0: Date.now(), p0: performance.now(), freeLife: !this.opts.room };
    this.setScore(0); this.sub.textContent = level ? 'Level ' + level + (goal ? ' · Goal ' + goal.toLocaleString('en-US') : '') : '';
    document.body.classList.add('in-game'); this.toTop();
    if (MBG.moreContent) MBG.moreContent(D.content);
    /* from level 4 on, games with special missions change their rules from level to level */
    const tws = !this.opts.room && level > 3 && this.def.twists, tw = tws ? tws[(level - 4) % tws.length] : null;
    const ctx = {
      twist: tw ? tw[0] : '',
      /** n things from a list that this player has not seen yet. Friends in a room or a challenge get the same ones. */
      fresh(list, n, key) { return self.opts.room || self.opts.link || self.opts.seed ? U.shuffle(list, this.rng).slice(0, n) : MBG.fresh(m.id + (key || ''), list, n); },
      id: m.id, meta: m, mode: this.run.mode, quick: this.run.mode !== 'classic', level, seed, goal, diff: level ? level - 1 : 0, room: this.opts.link || null, inRoom: !!this.opts.room, rng: U.rng(seed),
      content: D.content, stage: this.stage, art: MBG.art, util: U, state: S,
      score(n) { self.setScore(n); self.goalCheck(ctx); }, add(n) { self.setScore(self.score + n); self.goalCheck(ctx); }, getScore() { return self.score; },
      progress(t) { const at = String(t).indexOf(' @'); self.pos = at < 0 ? '' : t.slice(at); if (at >= 0) t = t.slice(0, at); self.sub.textContent = (level ? 'Level ' + level + ' · ' : '') + (goal ? 'Goal ' + goal.toLocaleString('en-US') + ' · ' : '') + t; },
      alive() { return self.token === tok; },
      after(ms, fn) { const t = setTimeout(() => { if (self.token === tok) fn(); }, ms); self.timers.push(t); return t; },
      every(ms, fn) { const t = setInterval(() => { if (self.token === tok) fn(); }, ms); self.timers.push(t); return t; },
      loop(fn) { let last = performance.now(); const f = (t) => { if (self.token !== tok) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (fn(dt, t) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); },
      on(t, type, fn, opt) { t.addEventListener(type, fn, opt); self.offs.push(() => t.removeEventListener(type, fn, opt)); },
      /** Runs when the round stops, for clean-up. */
      onStop(fn) { self.offs.push(fn); },
      sfx, say(t, mood) { Nuri.say(t, mood || 'happy'); }, cheer() { Nuri.line('good', 'wow', true); }, oops() { Nuri.line('oops', 'oops', true); },
      confetti, toast,
      fact() { const f = (D.content.gameFacts[m.id] || []).concat(D.content.facts); return U.pick(f, this.rng); },
      interstitial(title, text, next, label) {
        self.stage.innerHTML = `<div class="inter pop-in"><h3>${esc(title)}</h3>${text ? `<div class="fact"><b>Fun fact</b><p>${esc(text)}</p></div>` : ''}<button class="cbtn green big" id="nextBtn">${esc(label || 'Next ▶')}</button></div>`;
        Nuri.line('level', 'happy'); sfx('level'); const b = $('#nextBtn', self.stage); b.focus(); b.addEventListener('click', () => { self.stage.innerHTML = ''; next(); });
      },
      /** Out of lives? Offer one more: a short rewarded ad, or one free life per game when no ad is available.
          opts: { title, text, button, yes(), no() }. Never offered in live rooms, so rounds stay fair. */
      revive(o) {
        if (self.opts.room) { o.no(); return; }
        const guard = f => () => { if (self.token === tok) f(); };
        const free = () => {
          if (!self.run.freeLife) { o.no(); return; }
          self.run.freeLife = false;
          self.ask({ title: o.title || 'Out of lives!', text: 'Keep your score and carry on with one free extra life.', yes: 'Use my free life', no: 'End game', onYes: guard(o.yes), onNo: guard(o.no) });
        };
        if (window.MiGameAds && MiGameAds.ready()) MiGameAds.offerReward({ name: 'extra_life', title: o.title || 'Out of lives!', text: o.text || 'Watch a short ad to get one more life and keep your score.', button: o.button || '▶ Watch ad, get 1 life', onReward: guard(o.yes), onDecline: guard(o.no), onNoAd: guard(free) });
        else free();
      },
      /** A bonus the player asks for (extra tube, hint…). Falls back to giving it when no ad can be shown. */
      bonus(o) {
        const give = () => { if (self.token === tok) o.give(); };
        if (!self.opts.room && window.MiGameAds && MiGameAds.ready()) MiGameAds.offerReward({ name: o.name || 'bonus', title: o.title, text: o.text, button: o.button || '▶ Watch ad', onReward: give, onDecline() {}, onNoAd: give });
        else give();
      },
      end(res) {
        if (self.token !== tok) return; res = res || {};
        const s = Math.round(res.score != null ? res.score : self.score);
        if (goal && s >= goal) self.results(Object.assign({ stars: s >= goal * 1.4 ? 3 : s >= goal * 1.15 ? 2 : 1 }, res), true);
        else { if (goal) res.title = `Almost! Level ${level} needs ${goal.toLocaleString('en-US')}`; self.results(res, false); }
      },
      win(res) { if (self.token === tok) self.results(res || {}, level > 0); }
    };
    this.ctx = ctx;
    this.stage.innerHTML = '';
    if (!this.opts.room) Nuri.line('start', 'happy');
    MBG.emit('start', { session: this, id: m.id, mode: this.run.mode, level, seed });
    const tuneOpt = { level, room: !!this.opts.room }; ctx.tense = fn => { tuneOpt.tense = fn; if (MBG.music && MBG.music.tense) MBG.music.tense(fn); }; band.start(m.id, tuneOpt);
    const go = () => { try { this.def.run(this.stage, ctx); }
    catch (e) { console.error(e); this.stage.innerHTML = '<p class="err">Something went wrong. Please restart the game.</p>'; } };
    if (tw) { this.stage.innerHTML = `<div class="inter pop-in"><h3>${esc(tw[1])}</h3><div class="fact"><b>Special mission</b><p>${esc(tw[2])}</p></div><button class="cbtn green big" id="twGo">Start</button></div>`; const b = $('#twGo', this.stage); b.addEventListener('click', () => { this.stage.innerHTML = ''; sfx('click'); go(); }); b.focus({ preventScroll: true }); return; }
    go();
    if (this.stage.focus && !this.inline) this.stage.focus({ preventScroll: true });
  }
  /** Endless games stop as soon as the level goal is reached. */
  goalCheck(ctx) { const r = this.run; if (r && r.goal && this.m.goal.stop && this.score >= r.goal && !r.hit) { r.hit = true; ctx.after(900, () => ctx.win({ stars: 3 })); } }
  /** Small in-game question box (used for extra lives). */
  ask(o) {
    const b = h(`<div class="ask" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><div class="ask-box"><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p><button class="cbtn green big" data-y>${esc(o.yes)}</button><button class="linkbtn" data-n>${esc(o.no)}</button></div></div>`);
    this.stage.appendChild(b); const done = f => { b.remove(); f(); };
    $('[data-y]', b).addEventListener('click', () => done(o.onYes)); $('[data-n]', b).addEventListener('click', () => done(o.onNo)); $('[data-y]', b).focus({ preventScroll: true });
  }
  /** Brings the game to the top of the screen, so nothing is cut off when a round starts or ends. */
  toTop() { this.stage.scrollTop = 0; if (this.inline) { const el = $('#playArea'); if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' }); } }
  results(res, levelWin) {
    const m = this.m, o = this.opts, run = this.run, score = Math.round(res.score != null ? res.score : this.score);
    this.clear(); document.body.classList.remove('in-game');
    this.setScore(score);
    S.plays[m.id] = (S.plays[m.id] || 0) + 1;
    const prev = S.best[m.id] || 0, isBest = score > prev && prev > 0; if (score > prev) S.best[m.id] = score;
    S.points = (S.points || 0) + Math.max(1, Math.round(score / 10));
    let stars = 0;
    if (levelWin) {
      stars = U.clamp(res.stars || 1, 1, 3);
      const sv = S.stars[m.id] = S.stars[m.id] || {};
      sv[run.level] = Math.max(sv[run.level] || 0, stars);
      S.level[m.id] = Math.max(S.level[m.id] || 1, run.level + 1);
    }
    save(); MBG.refreshHeader && MBG.refreshHeader();
    if (o.chain) o.chain.total += score;
    const elapsedMs = Math.round(performance.now() - run.p0);
    const code = codeFor(m, run.seed, run.mode, run.level, score);
    const challengeUrl = location.origin + MBG.gameUrl(m.id) + '?challenge=' + code, dare = `I challenge you to ${m.name}! I scored ${score.toLocaleString('en-US')} points${run.level ? ' on level ' + run.level : ''}. Can you beat me? Code: ${code}`;
    const vs = o.target != null ? `<div class="banner ${score > o.target ? 'win' : ''}">${score > o.target ? 'You won the challenge!' : score === o.target ? 'It’s a tie!' : 'Your friend wins this one. Rematch?'} You ${score.toLocaleString('en-US')} · Friend ${o.target.toLocaleString('en-US')}</div>` : '';
    const nextChain = o.chain && o.chain.idx < o.chain.list.length - 1;
    const chainDone = o.chain && !nextChain ? `<div class="banner win">Daily Workout complete! Total ${o.chain.total.toLocaleString('en-US')} points</div>` : '';
    const stats = (res.stats || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const fact = res.fact || this.ctx.fact();
    const fun = m.category === 'vision' || m.id === 'reaction-time';
    this.stage.innerHTML = `<div class="results pop-in">
      ${levelWin ? `<p class="res-kicker">Level ${run.level} complete!</p><div class="res-stars" aria-label="${stars} of 3 stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * .18}s">${MBG.icon('star')}</span>`).join('')}</div>` : `<p class="res-kicker">${isBest ? 'New best score!' : (res.title || 'Game over')}</p>`}
      <div class="res-score"><span class="num">${score.toLocaleString('en-US')}</span><span>points</span></div>
      ${!levelWin && prev && !isBest ? `<span class="best-chip">Best ${Math.max(prev, score).toLocaleString('en-US')}</span>` : ''}
      ${vs}${chainDone}
      ${res.persona ? `<div class="persona-box"><p class="lvl-label">Your brain style (just for fun)</p><p class="persona">${esc(res.persona)}</p><p>${esc(res.personaText || '')}</p></div>` : ''}
      ${stats ? `<dl class="stats">${stats}</dl>` : ''}
      <div class="fact"><b>Fun fact</b><p>${esc(fact)}</p></div>
      ${fun ? '<p class="fine">Just for fun, not a medical test. Worried about your health? Talk to a doctor.</p>' : ''}
      <div class="res-acts">
        ${nextChain ? `<button class="cbtn orange big" data-a="chain">Next: ${esc(GBY[o.chain.list[o.chain.idx + 1]].name)} ▶</button>`
          : levelWin ? `<button class="cbtn orange big" data-a="next">Next level ▶</button><button class="cbtn white" data-a="replay">↻ Replay</button><button class="cbtn white" data-a="levels">Levels</button>`
          : `<button class="cbtn orange big" data-a="${run.level ? 'replay' : 'again'}">↻ ${run.level ? 'Try level ' + run.level + ' again' : 'Play again'}</button>${run.level ? '<button class="cbtn white" data-a="levels">Levels</button>' : ''}`}
        <button class="cbtn blue" data-a="challenge">Challenge a friend</button>
        ${this.inline ? '' : '<button class="cbtn white" data-a="more">More games</button>'}
      </div>
      <div class="code-box" hidden><p>Send this link to a friend. They get the exact same puzzle and see your score to beat.</p><span class="code">${code}</span>
        <div class="toolbar"><button class="cbtn white small" data-a="copy">Copy challenge link</button><a class="cbtn blue small" href="${ROOT}brain-games/play-together.htm?game=${m.id}">Play live instead</a></div></div>
      <div class="res-extra" data-res-extra></div>
    </div>`;
    this.toTop();
    if (levelWin || isBest || (o.target != null && score > o.target)) { confetti(); if (!band.finish(true, stars)) sfx('win'); } else if (!band.finish(false)) sfx('level');
    if (!o.room) Nuri.line(isBest ? 'best' : (levelWin ? 'level' : 'end'), isBest || levelWin ? 'wow' : 'happy');
    MBG.emit('result', { session: this, id: m.id, score, levelWin, stars, isBest, level: run.level, mode: run.mode, seed: run.seed,
      durationSec: Math.round((Date.now() - run.t0) / 1000), elapsedMs, code, challengeUrl, extra: $('[data-res-extra]', this.stage), opts: o });
    $('.res-acts', this.stage).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; sfx('click');
      // A full-screen ad may show here, between rounds: the player just pressed a button on the results screen.
      const go = f => (window.MiGameAds && !o.room ? MiGameAds.levelComplete(run.level || 1, f) : f());
      if (a === 'next') go(() => { this.opts = { inline: this.inline }; this.start({ mode: run.mode, level: run.level + 1 }); });
      else if (a === 'replay') go(() => this.start({ mode: run.mode, level: run.level }));
      else if (a === 'levels') { this.opts = { inline: this.inline }; this.intro(); }
      else if (a === 'again') go(() => { this.opts = { inline: this.inline, mode: run.mode }; this.start({ mode: run.mode }); });
      else if (a === 'chain') go(() => { const c = o.chain; c.idx++; openGame(c.list[c.idx], { mode: 'quick', chain: c }); });
      else if (a === 'challenge') { if (MBG.share) MBG.share({ title: m.name + ' challenge', text: dare, url: challengeUrl, gameId: m.id, cardFor: { id: m.id, score, level: run.level, levelWin, stars, isBest } }); const box = $('.code-box', this.stage); box.hidden = false; box.scrollIntoView({ block: 'nearest' }); MBG.emit('challenge', { id: m.id, code, url: challengeUrl, score }); }
      else if (a === 'more') { closeOverlay(); const g = $('#games'); if (g) g.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth' }); else location.href = ROOT + 'brain-games/index.htm#games'; }
    });
    $('[data-a="copy"]', this.stage).addEventListener('click', e => {
      const t = MBG.shareMessage ? MBG.shareMessage(dare, challengeUrl) : dare + '\n\nPlay games at Medindia: ' + challengeUrl, b = e.currentTarget;
      const fallback = () => { const r = document.createRange(); r.selectNodeContents($('.code', this.stage)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected: copy it'; };
      try { navigator.clipboard.writeText(t).then(() => { b.textContent = 'Copied!'; }, fallback); } catch (err) { fallback(); }
    });
  }
  destroy() { this.clear(); band.stop(); document.body.classList.remove('in-game'); this.c.innerHTML = ''; }
}
MBG.Session = Session;

/* ---------- overlay (hub) ---------- */
let overlay = null, lastFocus = null;
function openGame(id, opts = {}) {
  if (!GBY[id]) return;
  if (GBY[id].external) { location.href = MBG.gameUrl(id); return; }
  closeSheet();
  if (!overlay) { overlay = h('<div class="overlay game-ov" role="dialog" aria-modal="true" aria-label="Game"><div class="ov-box"></div></div>'); document.body.appendChild(overlay); }
  if (active) active.destroy();
  if (!overlay.classList.contains('open')) lastFocus = document.activeElement;
  overlay.classList.add('open'); document.body.classList.add('locked');
  active = new Session($('.ov-box', overlay), id, opts);
}
function closeOverlay() {
  if (active) { active.destroy(); active = null; }
  if (overlay) overlay.classList.remove('open');
  document.body.classList.remove('locked', 'in-game'); V.stop(); Nuri.hide();
  if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  MBG.refreshHeader && MBG.refreshHeader(); MBG.onClose && MBG.onClose(); MBG.emit('close', {});
  if (lastFocus && lastFocus.focus) lastFocus.focus(); lastFocus = null;
}
MBG.openGame = openGame; MBG.closeOverlay = closeOverlay;
MBG.mountInline = (container, id, opts = {}) => { active = new Session(container, id, Object.assign({ inline: true }, opts)); return active; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheetEl && sheetEl.classList.contains('open')) closeSheet(); else if (overlay && overlay.classList.contains('open')) closeOverlay(); } });

/* ---------- sheets: settings, friends, progress ---------- */
let sheetEl = null;
function openSheet(title, html, bind) {
  if (!sheetEl) { sheetEl = h(`<div class="overlay sheet-ov" role="dialog" aria-modal="true" aria-labelledby="sheetT"><div class="sheet"><div class="sheet-head"><h2 id="sheetT"></h2><button class="ibtn" id="sheetX" aria-label="Close">${MBG.icon('close')}</button></div><div class="sheet-body" id="sheetB"></div></div></div>`); document.body.appendChild(sheetEl); $('#sheetX').addEventListener('click', closeSheet); sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeSheet(); }); }
  $('#sheetT').textContent = title; $('#sheetB').innerHTML = html; sheetEl.classList.add('open'); document.body.classList.add('locked');
  if (bind) bind($('#sheetB')); $('#sheetX').focus();
}
function closeSheet() { if (sheetEl && sheetEl.classList.contains('open')) { sheetEl.classList.remove('open'); if (!overlay || !overlay.classList.contains('open')) document.body.classList.remove('locked'); } }
MBG.closeSheet = closeSheet;

function syncSoundButtons() { $$('.snd-toggle').forEach(b => { const on = S.settings.sound || S.settings.voice; b.innerHTML = MBG.icon(on ? 'sound' : 'mute'); b.setAttribute('aria-pressed', on); }); if (active && active._paintSound) active._paintSound(); band.sync(); }
MBG.syncSoundButtons = syncSoundButtons;

MBG.settings = () => {
  const s = S.settings;
  const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(s[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  openSheet('Settings', `
    <div class="row"><label>Theme</label>${seg('theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])}</div>
    <div class="row"><label>Sound effects</label>${seg('sound', [[true, 'On'], [false, 'Off']])}</div>
    <div class="row"><label>Music<small>Plays inside the games</small></label>${seg('music', [['on', 'On'], ['soft', 'Soft'], ['off', 'Off']])}</div>
    <div class="row"><label>Nuri's voice${V.ok ? '' : '<small>Not supported in this browser</small>'}</label>${seg('voice', [[true, 'On'], [false, 'Off']])}</div>
    <div class="row"><label>Voice speed</label>${seg('rate', [['normal', 'Normal'], ['slow', 'Slower']])}</div>
    <div class="row"><label>Text size</label>${seg('size', [['m', 'A'], ['l', 'A+'], ['xl', 'A++']])}</div>
    <div class="row"><label>Show Nuri</label>${seg('nuri', [[true, 'On'], [false, 'Off']])}</div>
    <div class="row"><label>Shapes on colored balls<small>Helps if colors are hard to tell apart</small></label>${seg('shapes', [[true, 'On'], [false, 'Off']])}</div>
    <div class="row"><button class="cbtn white small" id="testVoice">🔊 Test Nuri's voice</button></div>
    <p class="fine">Nuri's words always show in the speech bubble too.</p>
    <p class="fine"><b>Created, designed and developed by Riya Singh</b></p>`, b => {
    b.addEventListener('click', e => {
      const x = e.target.closest('button[data-k]'); if (!x) return; let v = x.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false;
      s[x.dataset.k] = v; save(); applySettings(); $$(`button[data-k="${x.dataset.k}"]`, b).forEach(y => y.setAttribute('aria-pressed', y === x));
      if (x.dataset.k === 'sound' && v) sfx('good'); if (x.dataset.k === 'voice') { if (v) Nuri.say('Yay, I can talk again!', 'wow'); else V.stop(); }
      syncSoundButtons();
    });
    $('#testVoice', b).addEventListener('click', () => { S.settings.voice = true; save(); syncSoundButtons(); V.unlock(); Nuri.say("Hi! I'm Nuri. Can you hear me?", 'wow'); });
  });
};
const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
function paintTheme() { const t = S.settings.theme, dark = t === 'dark' || (t !== 'light' && darkMq.matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const mc = $('meta[name="theme-color"]'); if (mc) mc.content = '#0B0D12'; $$('.theme-toggle').forEach(b => { b.innerHTML = MBG.icon(dark ? 'sun' : 'moon'); b.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme'); }); }
try { darkMq.addEventListener('change', paintTheme); } catch (e) {}
function applySettings() { paintTheme(); document.documentElement.dataset.size = S.settings.size; Nuri.apply(); document.body.classList.toggle('shapes-off', !S.settings.shapes); }
MBG.friends = () => openSheet('Play with friends', `
  <p><b>Play live:</b> create a room, share the code, and everyone plays the same puzzle with live scores.</p>
  <a class="cbtn red" href="${ROOT}brain-games/play-together.htm">Create or join a room</a>
  <p style="margin-top:14px"><b>Got a challenge code?</b> Type it here to play the exact same puzzle as your friend.</p>
  <form id="codeForm" class="code-form" novalidate><label class="sr" for="codeIn">Challenge code</label><input id="codeIn" placeholder="e.g. G02-0-L3-450" autocomplete="off" autocapitalize="characters"><button class="cbtn orange" type="submit">Play</button></form>
  <p class="err" id="codeErr" aria-live="polite"></p>`, b => {
  $('#codeForm', b).addEventListener('submit', e => { e.preventDefault(); const c = MBG.parseCode($('#codeIn', b).value);
    if (!c) { $('#codeErr', b).textContent = 'That code doesn’t look right. It looks like G02-0-L3-450.'; return; }
    location.href = MBG.gameUrl(c.id) + '?challenge=' + encodeURIComponent($('#codeIn', b).value.trim().toUpperCase()); });
});
MBG.progress = () => {
  const total = Object.values(S.plays).reduce((a, b) => a + b, 0), tried = GAMES.filter(g => S.plays[g.id]).length;
  const cats = Object.keys(D.categories); const cp = c => GAMES.filter(g => g.category === c).reduce((t, g) => t + (S.plays[g.id] || 0), 0); const mx = Math.max(1, ...cats.map(cp));
  openSheet('My progress', `
    <div class="prog-top"><div><b>${total}</b><span>games played</span></div><div><b>${tried}/${GAMES.length}</b><span>games tried</span></div><div><b>${MBG.totalStars()}</b><span>stars</span></div><div><b>${(S.points || 0).toLocaleString('en-US')}</b><span>brain points</span></div></div>
    <p class="lvl-label">Your brain map</p><div class="bars">${cats.map(c => `<div class="bar" style="--c:var(--cat-${c})"><span>${esc(D.categories[c].name)}</span><i><em style="width:${Math.round(cp(c) / mx * 100)}%"></em></i><span>${cp(c)}</span></div>`).join('')}</div>
    <table class="ptable"><thead><tr><th>Game</th><th>Played</th><th>Best</th><th>Level</th></tr></thead><tbody>${GAMES.filter(g => S.plays[g.id]).map(g => `<tr><td>${esc(g.name)}</td><td>${S.plays[g.id]}</td><td>${(S.best[g.id] || 0).toLocaleString('en-US')}</td><td>${g.levels || g.goal ? MBG.unlocked(g.id) : '–'}</td></tr>`).join('') || '<tr><td colspan="4">Play a game to see it here.</td></tr>'}</tbody></table>
    <div class="row"><button class="cbtn white small" id="resetBtn">Reset my progress</button><span id="resetOk" hidden><button class="cbtn orange small" id="resetYes">Yes, reset</button> <button class="cbtn white small" id="resetNo">Keep it</button></span></div>
    <p class="fine">Progress is saved on this device only.</p>`, b => {
    $('#resetBtn', b).addEventListener('click', () => { $('#resetOk', b).hidden = false; $('#resetBtn', b).hidden = true; });
    $('#resetNo', b).addEventListener('click', () => { $('#resetOk', b).hidden = true; $('#resetBtn', b).hidden = false; });
    $('#resetYes', b).addEventListener('click', () => { Object.assign(S, { plays: {}, best: {}, level: {}, stars: {}, points: 0, playSec: 0, breakShown: false }); save(); MBG.refreshHeader(); MBG.progress(); MBG.onClose && MBG.onClose(); });
  });
};

/* ---------- header ---------- */
MBG.refreshHeader = () => {
  $$('[data-hdr="stars"]').forEach(e => e.textContent = MBG.totalStars());
  $$('[data-hdr="points"]').forEach(e => e.textContent = (S.points || 0).toLocaleString('en-US'));
  MBG.emit('header', {});
};
function wireHeader() {
  $$('.snd-toggle').forEach(b => b.addEventListener('click', () => { const on = !(S.settings.sound || S.settings.voice); S.settings.sound = on; S.settings.voice = on; save(); syncSoundButtons(); if (on) Nuri.say('Sound and voice are on!', 'wow'); else V.stop(); }));
  $$('.theme-toggle').forEach(b => b.addEventListener('click', () => { S.settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; save(); paintTheme(); sfx('click'); }));
  $$('[data-open="settings"]').forEach(b => b.addEventListener('click', MBG.settings));
  $$('[data-open="friends"]').forEach(b => b.addEventListener('click', MBG.friends));
  $$('[data-open="progress"]').forEach(b => b.addEventListener('click', MBG.progress));
  syncSoundButtons(); MBG.refreshHeader();
}

/* break reminder */
setInterval(() => { if (document.body.classList.contains('in-game')) { S.playSec += 30; if (S.playSec >= 1800 && !S.breakShown) { S.breakShown = true; Nuri.line('brk', 'think'); } save(); } }, 30000);

/* ---------- boot ---------- */
function boot() {
  applySettings();
  // External games (medical-word-game, health-game, …) already have their own companion — skip Nuri dock.
  const gid = document.body.dataset.game;
  const hasOwnCompanion = !!(gid && GBY[gid] && GBY[gid].external);
  if (hasOwnCompanion) document.body.classList.add('nuri-off');
  else Nuri.init();
  wireHeader();
  const logo = $('#logoNuri'); if (logo) logo.innerHTML = MBG.art.nuri();
  $$('.gcard .gthumb').forEach(t => { if (!t.querySelector('.thumb-svg')) t.insertAdjacentHTML('afterbegin', MBG.art.thumb(t.closest('.gcard').dataset.id)); });
  if (gid === 'talking-nuri') {
    const first = !localStorage.getItem('mbg-greeted');
    setTimeout(() => {
      if (window.innerWidth > 760) Nuri.say(first ? "Hi! I'm Nuri, your brain buddy. Tap anywhere and I'll talk. Pick a game to start!" : "Welcome back! Ready to play?", 'wow', null, { autoHide: true });
      try { localStorage.setItem('mbg-greeted', '1'); } catch (e) {}
    }, 700);
    // Speak the greeting out loud after the first tap (browsers block speech before a tap)
    const once = () => { document.removeEventListener('pointerdown', once, true); setTimeout(() => { if (Nuri.bubble && !Nuri.bubble.hidden && !V.heard) V.speak(Nuri.text.textContent); }, 120); };
    document.addEventListener('pointerdown', once, true);
  }
  if (MBG.socialInit) MBG.socialInit();
  if (gid && GBY[gid]) {
    const box = $('#playArea');
    if (box) {
      const q = new URLSearchParams(location.search), ch = q.get('challenge') && MBG.parseCode(q.get('challenge'));
      const opts = ch && ch.id === gid ? { seed: ch.level ? 0 : ch.seed, mode: ch.mode, level: ch.level || undefined, target: ch.target } : {};
      const sess = MBG.mountInline(box, gid, opts);
      if (q.get('play') === '1' && !ch) { const go = () => sess.def ? sess.start({ mode: GBY[gid].goal ? 'level' : 'quick', level: GBY[gid].levels || GBY[gid].goal ? MBG.unlocked(gid) : 0 }) : setTimeout(go, 80); go(); box.scrollIntoView({ block: 'start' }); }
    }
  }
  $$('[data-face]').forEach(e => { e.innerHTML = MBG.face(e.dataset.face); });
  if (MBG.hubInit) MBG.hubInit();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
