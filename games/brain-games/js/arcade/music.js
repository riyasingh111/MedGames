/* Medindia Brain Games: music. Every note is made in the browser, so there are no music files to download.
   Each game has a mood and its own tune (made from the game's name). The band follows the game:
   more danger = more drums, a heartbeat and high strings; a mistake = a low hit; the end = a fanfare or a sad ending. */
(function () {
const MBG = window.MBG || window.MBG_LITE, S = MBG.state, U = MBG.util, hz = m => 440 * Math.pow(2, (m - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SCALE = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], dark: [0, 1, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], bright: [0, 2, 4, 6, 7, 9, 11], noble: [0, 2, 3, 5, 7, 8, 11] };
/* k kick, s snare, h hat: 16 steps in a bar, x loud, o soft. bass and arp: a digit is a step of the chord. heat: how busy the band starts. */
const MOOD = {
  battle: { bpm: 126, sc: 'minor', root: 38, prog: [[0, 0, 5, 6], [0, 5, 3, 4], [0, 6, 5, 4]], k: 'x..x..x.x..x..x.', s: '....x..o....x..o', h: 'o.x.o.x.o.x.o.xo', bass: '0.00.00.0.00.0.7', arp: '0.2.4.2.0.2.4.7.', ai: 'string', lead: 'brass', dens: .42, heat: .5, pad: .7 },
  chase: { bpm: 138, sc: 'dorian', root: 40, prog: [[0, 0, 3, 3], [0, 6, 3, 4], [0, 2, 3, 6]], k: 'x...x...x...x...', s: '....x.......x..o', h: '..x...x...x...x.', bass: '..0.0.0...0.0.07', arp: '0.4.2.4.7.4.2.4.', ai: 'pluck', lead: 'brass', dens: .5, heat: .52, pad: .55 },
  epic: { bpm: 104, sc: 'noble', root: 38, prog: [[0, 5, 3, 4], [0, 3, 5, 4], [0, 5, 2, 4]], k: 'x.....x.x..x....', s: '........x.....oo', h: '................', bass: '0.......0...0...', arp: '0.0204020.020402', ai: 'string', lead: 'brass', dens: .34, heat: .42, pad: .9 },
  suspense: { bpm: 74, sc: 'dark', root: 36, prog: [[0, 0, 1, 0], [0, 5, 1, 0], [0, 0, 3, 1]], k: 'x.........o.....', s: '................', h: 'x...o...x...o...', tick: 1, bass: '0...............', arp: '....4.......2...', ai: 'bell', lead: 'bell', dens: .16, heat: .3, pad: 1 },
  city: { bpm: 86, sc: 'dorian', root: 43, swing: .16, prog: [[0, 3, 0, 4], [0, 6, 3, 4], [3, 0, 6, 0]], k: 'x......x..x.....', s: '....x.......x...', h: 'o.x.o.x.o.x.o.x.', bass: '0..0....4..0..7.', arp: '..2...4...2..4..', ai: 'keys', lead: 'keys', dens: .3, heat: .44, pad: .7 },
  clinic: { bpm: 100, sc: 'minor', root: 45, prog: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0]], k: 'x.......x.o.....', s: '............o...', h: '..o...o...o...o.', bass: '0.......0.......', arp: '0.2.4.2.0.2.4.2.', ai: 'keys', lead: 'string', dens: .24, heat: .34, pad: .8 },
  wonder: { bpm: 90, sc: 'bright', root: 43, prog: [[0, 1, 0, 4], [0, 4, 5, 1], [5, 1, 0, 0]], k: 'x...............', s: '................', h: '....o.......o...', bass: '0...............', arp: '0...4...7...4...', ai: 'bell', lead: 'flute', dens: .26, heat: .26, pad: 1 },
  play: { bpm: 118, sc: 'major', root: 43, swing: .1, prog: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 4, 3, 4]], k: 'x.......x.......', s: '....o.......o..o', h: '..o...o...o...o.', bass: '0...4...0...4...', arp: '..2...4...2...4.', ai: 'pluck', lead: 'wood', dens: .5, heat: .42, pad: .35 },
  calm: { bpm: 80, sc: 'major', root: 45, prog: [[0, 5, 3, 4], [0, 2, 3, 0], [3, 0, 5, 4]], k: '................', s: '................', h: '................', bass: '0...............', arp: '0...2...4...2...', ai: 'wood', lead: 'wood', dens: .16, heat: .2, pad: .7 },
  noble: { bpm: 68, sc: 'noble', root: 45, prog: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 2, 3, 4]], k: '................', s: '................', h: '................', bass: '0.......4.......', arp: '0.2.4.2.0.2.4.2.', ai: 'pluck', lead: 'string', dens: .2, heat: .24, pad: .8 },
  /* no beat at all: the player has to hear another rhythm */
  air: { bpm: 60, sc: 'dorian', root: 43, prog: [[0, 0, 3, 3]], k: '................', s: '................', h: '................', bass: '0...............', arp: '................', ai: 'bell', lead: 'flute', dens: 0, heat: .15, pad: .8, still: 1 }
};
const GAME = {
  'code-red': 'battle', 'germ-wars-ar': 'battle', 'snap-germs': 'battle', 'virus-smash': 'battle', 'medical-run': 'chase', 'medical-polo': 'chase', 'math-sprint': 'chase', 'immune-defense': 'epic', 'hospital-kingdom': 'epic', 'germs-on-me': 'epic',
  'hidden-virus': 'suspense', 'word-imposter': 'suspense', 'quit-city': 'city', 'medical-darts': 'city', 'medical-ludo': 'play', 'doctor-game': 'clinic', 'what-would-you-do': 'clinic', 'patient-care': 'clinic', 'blood-bank': 'clinic', 'chem-sort': 'clinic', 'cpr-hero': 'air',
  'body-journey': 'wonder', 'body-explorer': 'wonder', 'block-clinic': 'wonder', 'optical-illusions': 'wonder', 'color-vision': 'wonder', 'brush-teeth': 'play', 'pet-care': 'play', 'bubble-pop': 'play', 'germ-hammer': 'play', 'medical-bingo': 'play', 'trivia-gems': 'play', 'math-magic': 'play', 'emoji-pix': 'play', 'odd-one-out': 'play', 'color-clash': 'play', 'health-game': 'play', 'medical-word-game': 'clinic', 'daily-medical-word-game': 'clinic', 'medical-word-search': 'wonder', 'medical-crossword': 'noble', 'medical-word-puzzle': 'play',
  'reaction-time': 'suspense', 'riddles': 'suspense', 'health-chess': 'noble', 'tower-of-hanoi': 'noble', 'simon-says': null, 'talking-nuri': null
};
const weak = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4, hash = s => [...s].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
let noiseBuf = null, hallBuf = null; let live = 0; const tape = new Map(), wait = [], todo = [], WET = { brass: [.5, .3], string: [.45, .3], keys: [.35, 1.7], bell: [.9, 2], wood: [.4, .5], flute: [.8, .6], pluck: [.4, .45] };
const noise = c => { if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; };
const hall = c => { if (!hallBuf || hallBuf.sampleRate !== c.sampleRate) { const n = Math.floor(c.sampleRate * 1.1); hallBuf = c.createBuffer(1, n, c.sampleRate); for (let k = 0; k < 1; k++) { const d = hallBuf.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); } } return hallBuf; };

/** The players of the band. Everything goes: instrument > muffle filter > volume > limiter. */
class Band {
  constructor(c, dest) {
    this.c = c; this.out = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.lp.Q.value = .4;
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -14; this.lim.ratio.value = 5; this.lim.attack.value = .004; this.lim.release.value = .18;
    this.lp.connect(this.out); this.out.connect(this.lim); this.lim.connect(dest); this.to = this.lp; this.room = c.createGain(); this.room.gain.value = .5;
    if (weak) { const d = c.createDelay(.6), f = c.createGain(); d.delayTime.value = .27; f.gain.value = .3; this.room.connect(d); d.connect(f); f.connect(d); d.connect(this.lp); this.fx = [d, f]; }
    else { const v = c.createConvolver(); v.buffer = hall(c); this.room.connect(v); v.connect(this.lp); this.fx = [v]; }
  }
  env(t, a, d, v) { const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(this.to); return g; }
  osc(type, f, t, d, to, tune) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (tune) o.detune.value = tune; o.connect(to); o.start(t); o.stop(t + d); return o; }
  filt(type, f, q, to) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
  hiss(t, d, to) { const s = this.c.createBufferSource(); s.buffer = noise(this.c); s.loop = true; s.connect(to); s.start(t, Math.random() * .8); s.stop(t + d); return s; }
  _note(kind, m, t, d, v) {
    const f = hz(m);
    if (kind === 'brass') { const g = this.env(t, .035, d + .12, v * .5, .5), b = this.filt('lowpass', 500, 1.2, g); b.frequency.setValueAtTime(420, t); b.frequency.linearRampToValueAtTime(2300, t + .07); b.frequency.exponentialRampToValueAtTime(700, t + d + .1); [-7, 6].forEach(x => this.osc('sawtooth', f, t, d + .2, b, x)); this.osc('square', f / 2, t, d + .2, b); }
    else if (kind === 'string') { const g = this.env(t, Math.min(.05, d * .3), d + .12, v * .42, .45), b = this.filt('lowpass', 2300, .6, g); [-8, 8].forEach(x => this.osc('sawtooth', f, t, d + .2, b, x)); }
    else if (kind === 'keys') { const g = this.env(t, .006, Math.max(.7, d * 1.6), v * .72, .35); this.osc('sine', f, t, 1.7, g); const h = this.env(t, .004, .22, v * .2); this.osc('sine', f * 3, t, .3, h); this.osc('triangle', f, t, 1.7, g, 5); }
    else if (kind === 'bell') { const g = this.env(t, .003, 1.9, v * .5, .9); this.osc('sine', f, t, 2, g); const h = this.env(t, .002, .8, v * .2, .6); this.osc('sine', f * 2.76, t, .9, h); }
    else if (kind === 'wood') { const g = this.env(t, .003, .42, v * .8, .4); this.osc('sine', f, t, .5, g); const h = this.env(t, .002, .07, v * .34); this.osc('sine', f * 4, t, .1, h); }
    else if (kind === 'flute') { const g = this.env(t, .09, d + .35, v * .6, .8), o = this.osc('sine', f, t, d + .5, g), l = this.c.createOscillator(), a = this.c.createGain(); l.frequency.value = 5.1; a.gain.value = f * .006; l.connect(a); a.connect(o.frequency); l.start(t + .12); l.stop(t + d + .5); }
    else { const g = this.env(t, .003, .34, v * .62, .4), b = this.filt('lowpass', 2600, .8, g); b.frequency.setValueAtTime(3200, t); b.frequency.exponentialRampToValueAtTime(500, t + .25); this.osc('sawtooth', f, t, .4, b); this.osc('triangle', f, t, .4, g, 4); }
  }
  _bass(m, t, d, v) { const g = this.env(t, .008, d, v), b = this.filt('lowpass', 420, 2, g); b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(220, t + d); this.osc('sawtooth', hz(m), t, d + .1, b); this.osc('triangle', hz(m), t, d + .1, g); }
  _pad(ms, t, d, v, bright) {
    const g = this.c.createGain(), b = this.filt('lowpass', 420 + bright * 1500, .5, g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(.0001, t + d * 1.25); g.connect(this.to);
    ms.forEach((m, i) => { this.osc('sawtooth', hz(m), t, d * 1.3, b, i % 2 ? 7 : -7); if (!weak) this.osc('triangle', hz(m), t, d * 1.3, b, i % 2 ? -4 : 4); });
  }
  _kick(t, v, deep) { const g = this.env(t, .002, deep ? .7 : .26, v, deep ? .5 : 0), o = this.osc('sine', deep ? 95 : 140, t, deep ? .8 : .32, g); o.frequency.exponentialRampToValueAtTime(deep ? 36 : 46, t + (deep ? .3 : .11)); }
  _snare(t, v) { const g = this.env(t, .001, .16, v * .6, .25), b = this.filt('bandpass', 1900, .7, g); this.hiss(t, .2, b); const h = this.env(t, .001, .09, v * .4); this.osc('triangle', 190, t, .12, h); }
  _hat(t, v, tick) { const g = this.env(t, .001, tick ? .025 : .045, v * .34, tick ? .7 : 0), b = this.filt(tick ? 'bandpass' : 'highpass', tick ? 3400 : 7500, tick ? 9 : .5, g); this.hiss(t, .07, b); }
  _crash(t, v) { const g = this.env(t, .003, 1.7, v * .34, .5), b = this.filt('highpass', 4200, .4, g); this.hiss(t, 1.8, b); }
  _rise(t, d, v) { const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .3, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .04); g.connect(this.to); const b = this.filt('bandpass', 300, 1.4, g); b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(5200, t + d); this.hiss(t, d + .06, b); }
  /** high shaking strings: the sound of "something is about to happen" */
  _shiver(m, t, d, v) { const g = this.c.createGain(), l = this.c.createOscillator(), a = this.c.createGain(), b = this.filt('lowpass', 3200, .5, g); g.gain.setValueAtTime(v * .5, t); g.gain.linearRampToValueAtTime(v * .5, t + d * .8); g.gain.linearRampToValueAtTime(.0001, t + d); l.type = 'triangle'; l.frequency.value = 11; a.gain.value = v * .4; l.connect(a); a.connect(g.gain); l.start(t); l.stop(t + d); g.connect(this.to); this.osc('sawtooth', hz(m), t, d, b, -6); this.osc('sawtooth', hz(m + 1), t, d, b, 6); }
  _heart(t, v) { [[0, 1], [.17, .7]].forEach(([q, k]) => { const g = this.env(t + q, .006, .17, v * k), o = this.osc('sine', 72, t + q, .22, g); o.frequency.exponentialRampToValueAtTime(40, t + q + .14); }); }
  _stab(m, t, v) { const g = this.env(t, .006, .75, v * .5, .6), b = this.filt('lowpass', 1500, 1, g); b.frequency.setValueAtTime(1900, t); b.frequency.exponentialRampToValueAtTime(180, t + .6); [0, 1, 6].forEach((x, i) => this.osc('sawtooth', hz(m + x), t, .85, b, i * 5)); this._kick(t, v * .9, 1); }
  /* Each sound is recorded once (at full volume) and then played back, which costs a phone far less than building it every time. */
  shot(key, len, t, v, wet, draw) {
    const g = this.c.createGain(); g.gain.value = v; g.connect(this.lp); if (wet) { const w = this.c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.room); }
    const hit = tape.get(key); if (hit && hit.getChannelData) { const s = this.c.createBufferSource(); s.buffer = hit; s.connect(g); s.start(t); return; }
    this.to = g; draw(this, t); this.to = this.lp; if (hit || !window.OfflineAudioContext) return;
    const sr = /^(hat|crash|snare|rise)/.test(key) ? 44100 : 24000; try { tape.set(key, 1); live++; todo.push(() => { const c = new OfflineAudioContext(1, Math.ceil(sr * len), sr), b = Object.create(Band.prototype); b.c = c; b.to = c.destination; draw(b, 0); const p = c.startRendering().then(x => tape.set(key, x)).catch(() => tape.set(key, 2)); wait.push(p); }); } catch (e) { tape.set(key, 2); }
  }
  note(k, m, t, d, v) { d = Math.round(d * 50) / 50; this.shot(`${k}${m}:${d}`, WET[k][1] + d * 1.7, t, v, WET[k][0], (b, q) => b._note(k, m, q, d, 1)); }
  bass(m, t, d, v) { d = Math.round(d * 50) / 50; this.shot(`bass${m}:${d}`, d + .12, t, v, 0, (b, q) => b._bass(m, q, d, 1)); }
  pad(ms, t, d, v, br) { d = Math.round(d * 20) / 20; br = Math.round(br * 3) / 3; this.shot(`pad${ms}:${d}:${br}`, d * 1.32, t, v, 1, (b, q) => b._pad(ms, q, d, 1, br)); }
  kick(t, v, deep) { this.shot('kick' + (deep ? 1 : 0), deep ? .85 : .35, t, v, deep ? .5 : 0, (b, q) => b._kick(q, 1, deep)); }
  snare(t, v) { this.shot('snare', .22, t, v, .25, (b, q) => b._snare(q, 1)); }
  hat(t, v, tick) { this.shot('hat' + (tick ? 1 : 0), .09, t, v, tick ? .7 : 0, (b, q) => b._hat(q, 1, tick)); }
  crash(t, v) { this.shot('crash', 1.8, t, v, .5, (b, q) => b._crash(q, 1)); }
  rise(t, d, v) { d = Math.round(d * 10) / 10; this.shot('rise' + d, d + .06, t, v, 0, (b, q) => b._rise(q, d, 1)); }
  shiver(m, t, d, v) { d = Math.round(d * 20) / 20; this.shot(`shiver${m}:${d}`, d + .02, t, v, .8, (b, q) => b._shiver(m, q, d, 1)); }
  heart(t, v) { this.shot('heart', .42, t, v, 0, (b, q) => b._heart(q, 1)); }
  stab(m, t, v) { this.shot('stab' + m, .9, t, v, .5, (b, q) => b._stab(m, q, 1)); }
  free(ms) { setTimeout(() => { try { this.lim.disconnect(); this.out.disconnect(); this.lp.disconnect(); this.room.disconnect(); this.fx.forEach(x => x.disconnect()); } catch (e) {} }, ms); }
}

/** One tune: chords, a short melody that comes back, and rules for who plays when. */
class Tune {
  constructor(band, mood, seed) {
    const r = U.rng(seed), m = this.m = MOOD[mood]; this.b = band; this.mood = mood; this.r = U.rng(seed + 77); this.root = m.root + Math.floor(r() * 5) - 2; this.sc = SCALE[m.sc]; this.prog = m.prog[Math.floor(r() * m.prog.length)];
    this.bpm = m.bpm * (.97 + r() * .06); this.step = 0; this.heat = m.heat; this.danger = 0; this.lay = {};
    const line = () => { let d = [0, 2, 4][Math.floor(r() * 3)]; return Array.from({ length: 32 }, (_, i) => { const strong = i % 8 === 0, on = i % 2 === 0 && r() < (strong ? m.dens + .4 : i % 4 === 0 ? m.dens + .12 : m.dens * .7); if (!on || !m.dens) return null; d = clamp(d + Math.floor(r() * 5) - 2, -2, 8); if (strong && d % 2) d += d > 3 ? -1 : 1; return d; }); };
    this.a = line(); this.z = line(); this.end = this.a.map((x, i) => i < 16 ? x : i === 16 ? 2 : i === 20 ? 1 : i === 24 ? 0 : null);
  }
  deg(d, oct = 0) { const n = this.sc.length; return this.root + 12 * (oct + Math.floor(d / n)) + this.sc[((d % n) + n) % n]; }
  len() { return 15 / this.bpm / (1 + .1 * clamp((this.danger - .45) * 1.8, 0, 1)); }
  /** plays one step (a 16th note) at time t */
  play(t) {
    const m = this.m, b = this.b, s = this.step++, i = s % 16, bar = Math.floor(s / 16), h = this.heat, dg = this.danger, L = this.lay, sl = this.len(), ch = this.prog[bar % 4], pt = p => p[i] === 'x' ? 1 : p[i] === 'o' ? .5 : 0;
    if (m.swing && i % 2) t += sl * m.swing * 2;
    if (i === 0) { const first = bar < 2, part = Math.floor(bar / 8) % 3; Object.assign(L, { bass: bar > 0, drums: !first && h > .27, hats: !first && h > .36, arp: bar > 0 && (h > .16) && !(part === 1 && bar % 8 < 2), lead: !first && part !== 1, full: h > .66 });
      const tri = [0, 2, 4].map(d => this.deg(ch + d, 1)); b.pad(m.still ? tri.concat(this.deg(ch, 0)) : tri, t, sl * 16, .075 * m.pad * (weak ? 1.4 : 1), clamp(h, 0, 1)); if (L.drums && bar % 8 === 0) b.crash(t, .35 + h * .3); if (bar % 8 === 7 && h > .4 && !m.still) b.rise(t, sl * 16, .3 + h * .3); }
    const bs = m.bass[i]; if (L.bass && bs !== '.') { const long = m.bass.replace(/\./g, '').length < 4; b.bass(bs === '7' ? this.deg(ch, 1) : this.deg(ch + +bs, 0), t, long ? sl * 7 : sl * 1.7, long ? .13 : .14); }
    if (L.drums) { const k = pt(m.k), sn = pt(m.s); if (k) b.kick(t, .36 * k, m.bpm < 110 && m.pad > .75); if (sn) b.snare(t, .38 * sn); if (bar % 8 === 7 && i > 11 && h > .45 && !m.tick) b.snare(t, .12 + (i - 11) * .06); }
    if (L.hats || (m.tick && bar > 0)) { const v = pt(m.h); if (v) b.hat(t, .42 * v, m.tick); }
    if (L.full && !m.still && m.pad < .95 && i % 2) b.hat(t, .1);
    const ap = m.arp[i]; if (L.arp && ap !== '.') b.note(m.ai, this.deg(ch + (ap === '7' ? 7 : +ap), m.root > 42 ? 1 : 2), t, sl * 1.6, .17 + h * .06);
    if (L.lead) { const q = Math.floor(bar % 8 / 2), ln = q === 2 ? this.z : q === 3 ? this.end : this.a, d = ln[s % 32]; if (d != null) b.note(m.lead, this.deg(ch + d, m.root > 42 ? 2 : m.lead === 'brass' ? 2 : 3), t, sl * 3.2, .28); }
    if (dg > .3 && i % 8 === 0 && !m.still) b.heart(t, .3 + dg * .35);
    if (dg > .45 && i % 8 === 0 && !m.still) b.shiver(this.deg(4, 3), t, sl * 8, .035 + dg * .05);
    return sl;
  }
}

/* ---- the conductor: follows the game ---- */
let band = null, tune = null, iv = 0, next = 0, info = null, boost = 0, lastHit = 0, lastRise = 0, muffled = 0, seen = 0;
const M = MBG.music = {
  MOOD, GAME, Band, Tune, tape, ready: () => { while (todo.length) todo.shift()(); return Promise.all(wait); },
  on: () => !!tune,
  tense(fn) { if (info) info.tense = fn; },
  moodOf: id => id in GAME ? GAME[id] : 'calm',
  level() { const s = S.settings; return !s.sound || s.music === 'off' || MBG.adActive || document.hidden ? 0 : (s.music === 'soft' ? .14 : .32) * (info && info.room ? .5 : 1); },
  start(id, o = {}) {
    M.stop(.25); if (tape.size > 110) tape.clear(); const mood = M.moodOf(id); if (!mood || !M.level() && !MBG.adActive && !document.hidden) return; const c = MBG.sound.ensure(); if (!c) return;
    info = Object.assign({ id }, o); band = new Band(c, c.destination); tune = new Tune(band, mood, (hash(id) + (o.level || 0) * 13) >>> 0); boost = 0; next = c.currentTime + .12; band.out.gain.value = .0001; seen = 0; iv = setInterval(M.tick, 60);
  },
  tick() {
    if (!tune) return; const c = band.c, now = c.currentTime; if (c.state !== 'running') { if (!document.hidden && c.state === 'suspended' && navigator.userActivation && navigator.userActivation.isActive) c.resume(); next = now + .12; return; }
    if (++seen % 4 === 0) {
      let left = 1; if (info.tense) try { left = Math.min(1, ...info.tense().map(v => v == null || isNaN(v) ? 1 : v)); } catch (e) { M.err = info.id + ': ' + e.message; info.tense = null; }
      const want = left < .36 ? .4 + .6 * (1 - Math.max(0, left) / .36) : 0; if (want - tune.danger > .5) M.swell(); tune.danger += (want - tune.danger) * (want > tune.danger ? .5 : .16); boost *= .965;
      tune.heat = clamp(tune.m.heat + Math.min(.12, (info.level || 0) * .008) + tune.danger * .4 + boost, 0, 1);
      const talk = window.speechSynthesis && speechSynthesis.speaking, ask = document.querySelector('.ask,.cam-ask'); band.out.gain.setTargetAtTime(Math.max(.0001, M.level() * (talk ? .42 : 1) * (ask ? .5 : 1)), now, talk || MBG.adActive ? .06 : .35);
      if (now > muffled) band.lp.frequency.setTargetAtTime(ask ? 420 : 5200 + tune.heat * 6000, now, .2);
    }
    if (!M.level()) { band.out.gain.setTargetAtTime(.0001, now, .03); next = now + .12; return; }
    if (next < now) next = now + .05; live = 0; let n = 0; while (next < now + .24 && (n++ < 1 || next < now + .08)) next += tune.play(next);
    if (!live && todo.length) { try { todo.shift()(); } catch (e) {} if (wait.length > 40) wait.length = 0; }
  },
  /** the game made a sound: the band answers */
  cue(k) {
    if (!tune || !M.level()) return; const c = band.c, t = c.currentTime; if (c.state !== 'running') return; const loud = !/calm|play|noble|wonder|air/.test(tune.mood);
    if (k === 'bad') { if (t - lastHit < .7) return; lastHit = t; boost = Math.min(.25, boost + .07); muffled = t + .75; band.lp.frequency.cancelScheduledValues(t); band.lp.frequency.setTargetAtTime(loud ? 420 : 1100, t, .03); band.lp.frequency.setTargetAtTime(6000, t + .4, .18); if (loud) band.stab(tune.root, t + .01, .42); }
    else if (k === 'level' || k === 'win') { boost = Math.min(.25, boost + .1); if (t - lastRise < 5 || tune.m.still) return; lastRise = t; band.crash(t, .5); if (loud) band.kick(t, .5, 1); }
    else if (k === 'good' || k === 'merge' || k === 'coin') boost = Math.min(.25, boost + .015);
  },
  /** something big arrives (a boss, a new wave) */
  swell() { if (!tune || !M.level() || band.c.state !== 'running' || band.c.currentTime - lastRise < 3) return; const t = band.c.currentTime; lastRise = t + 1; band.rise(t, 1.1, .9); band.stab(tune.root, t + 1.1, .55); band.crash(t + 1.1, .7); boost = .25; },
  /** the round is over: fanfare or sad ending. Both are in C, like the short win sound. */
  finish(win, stars) {
    if (!tune) return false; const lv = M.level(); M.stop(.2); if (!lv) return false; const c = MBG.sound.ensure(); if (!c || c.state !== 'running') return false;
    const b = new Band(c, c.destination), t = c.currentTime + .12; b.out.gain.value = Math.min(.6, lv * 1.6); M.ending(b, t, win, stars || 1); b.free(6500); return true;
  },
  ending(b, t, win, stars) {
    if (win) { const q = .17; [[0, 60], [1, 60], [2, 60], [3, 65], [6, 67], [8, 72]].forEach(([p, m], i) => { b.note('brass', m, t + p * q, i === 5 ? 1.3 : i > 2 ? q * 2 : q * .8, .3); if (i > 2) b.note('brass', m - (i === 3 ? 8 : i === 4 ? 8 : 5), t + p * q, i === 5 ? 1.3 : q * 2, .2); });
      [0, 3, 6, 8].forEach(p => b.kick(t + p * q, .55, 1)); [4, 5, 6, 7].forEach((p, i) => b.snare(t + p * q, .12 + i * .08)); b.crash(t + 8 * q, .9); b.pad([48, 60, 64, 67], t + 8 * q, 1.7, .05, .8); if (stars > 1) Array.from({ length: stars > 2 ? 10 : 5 }, (_, i) => b.note('bell', [72, 76, 79, 84, 88][i % 5] + (i > 4 ? 12 : 0), t + 8 * q + .12 + i * .09, .3, .13)); }
    else { [[0, 67, 60], [2, 65, 56], [4, 63, 55], [6, 60, 48]].forEach(([p, m, l], i) => { const at = t + p * .24, d = i === 3 ? 1.5 : .5; b.note('string', m, at, d, .3); b.note('string', l, at, d, .24); b.note('keys', m - 12, at, d, .2); }); b.kick(t, .4, 1); b.kick(t + 6 * .24, .6, 1); b.pad([36, 48, 51, 55], t + 6 * .24, 1.6, .05, .1); b.heart(t + 2.4, .35); b.heart(t + 3.3, .2); }
  },
  stop(fade = .4) { clearInterval(iv); if (band) { const c = band.c, g = band.out.gain; g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(.0001, c.currentTime, fade / 3); band.free(fade * 1000 + 300); } band = tune = info = null; },
  state: () => tune && { mood: tune.mood, heat: +tune.heat.toFixed(2), danger: +tune.danger.toFixed(2), bar: Math.floor(tune.step / 16), gain: +band.out.gain.value.toFixed(3), err: M.err }
};
document.addEventListener('visibilitychange', () => { if (tune && document.hidden) band.out.gain.setTargetAtTime(.0001, band.c.currentTime, .02); });
})();
