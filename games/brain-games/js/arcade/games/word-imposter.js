/* Word Imposter: everyone gets the same secret word except one person. Give one-word clues, then vote for the imposter.
   Four ways to play: alone with bots, one phone passed around, everyone on their own phone with a shared code (no server needed),
   and live rooms. In rooms every browser replays the same move log: "c:clue", "v3" vote, "g2" guess, "auto" when someone is too slow. */
(function(){
const MBG = window.MBG, U = MBG.util, { $, $$, esc } = U;
/* topic: { word: clues }. Clues start vague and end clear. At most 14 letters, so they fit a room message. */
const TOPICS = {
  'The body': {
    Heart: 'inside|muscle|important|red|busy|chest|love|beat|pump', Brain: 'inside|important|busy|soft|head|smart|memory|think', Lungs: 'inside|important|pair|soft|chest|air|breath|smoke', Stomach: 'inside|muscle|busy|acid|full|hungry|food|digest',
    Skin: 'outside|soft|colour|touch|cover|sun|cream|wrinkle', Eye: 'pair|face|colour|round|blink|glasses|tears|see', Tooth: 'white|hard|mouth|bite|smile|dentist|brush|chew', Bone: 'inside|hard|white|strong|calcium|crack|skeleton|x-ray',
    Hand: 'pair|outside|useful|soap|five|wave|glove|finger', Nose: 'face|outside|middle|cold|sneeze|tissue|smell|sniff', Ear: 'pair|outside|face|soft|music|wax|listen|noise', Tongue: 'mouth|muscle|pink|soft|wet|taste|lick|talk' },
  'At the hospital': {
    Doctor: 'person|busy|helpful|coat|clever|ask|patient|cure', Nurse: 'person|busy|helpful|kind|uniform|night|care|ward', Ambulance: 'fast|loud|outside|wheels|white|siren|rescue|emergency', Injection: 'small|quick|sharp|ouch|arm|needle|vaccine|syringe',
    Bandage: 'small|white|soft|wrap|cover|cut|wound|plaster', Medicine: 'small|helpful|daily|bitter|chemist|spoon|dose|pill', Thermometer: 'small|number|quick|glass|warm|fever|degrees|temperature', Stethoscope: 'neck|metal|cold|tube|chest|listen|doctor|heartbeat',
    Wheelchair: 'wheels|metal|helpful|seat|push|ramp|sit|roll', 'X-ray': 'picture|quick|dark|machine|still|crack|inside|bones', Operation: 'careful|serious|clean|sleep|mask|lights|surgeon|stitches', Mask: 'face|cover|soft|clean|white|ears|germs|breathe' },
  'Food and drink': {
    Apple: 'round|sweet|crunchy|red|tree|pie|doctor|orchard', Banana: 'sweet|soft|long|bunch|yellow|monkey|peel|bend', Milk: 'white|cold|drink|breakfast|glass|calcium|cow|dairy', Egg: 'white|round|breakfast|protein|boil|shell|chicken|yolk',
    Carrot: 'crunchy|healthy|long|orange|root|rabbit|eyes|snowman', Pizza: 'round|hot|party|slice|cheese|box|italy|topping', Rice: 'white|small|plain|hot|bowl|grain|boil|asia', Honey: 'sweet|sticky|golden|natural|spoon|tea|jar|bee',
    Water: 'drink|clear|healthy|cold|daily|glass|thirst|tap', Chocolate: 'sweet|brown|treat|gift|melt|bar|cocoa|milk', Soup: 'hot|bowl|liquid|healthy|winter|spoon|tomato|slurp', 'Ice cream': 'cold|sweet|treat|summer|melt|cone|scoop|vanilla' },
  'Sport and exercise': {
    Football: 'team|round|grass|run|loud|kick|goal|world-cup', Cricket: 'team|ball|grass|long|white|bat|wicket|over', Swimming: 'wet|alone|summer|arms|lane|goggles|pool|float', Running: 'fast|outside|alone|shoes|sweat|legs|marathon|jog',
    Yoga: 'calm|slow|quiet|mat|morning|breathe|stretch|pose', Cycling: 'fast|outside|wheels|legs|road|helmet|pedal|bike', Tennis: 'ball|net|white|two|serve|court|racket|love', Boxing: 'tough|two|gloves|ring|sweat|round|punch|knockout',
    Dancing: 'fun|music|party|feet|partner|stage|rhythm|steps', Skipping: 'fun|jump|feet|playground|count|spin|double|rope', Basketball: 'team|round|tall|jump|indoor|bounce|hoop|dunk', Hiking: 'outside|slow|long|boots|nature|map|mountain|trail' },
  'At home': {
    Bed: 'soft|big|night|warm|tired|pillow|blanket|sleep', Mirror: 'flat|glass|wall|shiny|face|hair|reflect|selfie', Soap: 'small|slippery|clean|smell|hands|bubbles|wash|bar', Toothbrush: 'small|daily|clean|long|bathroom|mouth|bristles|teeth',
    Fridge: 'big|cold|kitchen|door|hum|light|food|magnet', Clock: 'round|wall|number|quiet|late|alarm|tick|time', Television: 'flat|big|evening|remote|sofa|news|channel|screen', Phone: 'small|daily|flat|charge|pocket|message|ring|call',
    Umbrella: 'long|fold|handle|wet|outside|open|rain|storm', Candle: 'small|warm|smell|quiet|birthday|flame|melt|wax', Pillow: 'soft|white|night|feather|head|fight|bed|neck', Shower: 'wet|warm|daily|bathroom|morning|sing|soap|spray' },
  'Places': {
    School: 'busy|loud|morning|learn|friends|bell|teacher|homework', Beach: 'sunny|holiday|relax|warm|shells|waves|sand|towel', Airport: 'busy|big|queue|travel|bags|passport|gate|plane', Library: 'quiet|calm|learn|shelf|borrow|card|read|books',
    Zoo: 'family|outside|loud|ticket|cage|lion|animals|feed', Park: 'outside|green|relax|family|bench|dog|trees|swing', Cinema: 'dark|loud|ticket|seats|popcorn|screen|film|trailer', Gym: 'sweat|busy|mirror|music|strong|weights|treadmill|fit',
    Restaurant: 'busy|evening|table|smell|menu|waiter|order|chef', Farm: 'outside|green|early|mud|tractor|cows|crops|barn', Pharmacy: 'quiet|helpful|counter|green|shelf|cough|pills|chemist', Hotel: 'holiday|busy|travel|lift|key|towel|lobby|check-in' }
};
const CL = {}; Object.values(TOPICS).forEach(t => Object.keys(t).forEach(w => { CL[w] = t[w].split('|'); }));
const MASK = '<svg class="wi-mask" viewBox="0 0 120 70" aria-hidden="true"><path d="M4 12q28-14 56 2 28-16 56-2 3 34-20 46-20 9-36-14-16 23-36 14Q1 46 4 12z" fill="currentColor"/><path d="M20 26q18-6 28 9-18 12-28-9zM100 26q-18-6-28 9 18 12 28-9z" fill="#1A0408"/></svg>';
const SPARE = ['useful', 'common', 'simple', 'everyday', 'familiar', 'favourite', 'popular', 'special', 'normal', 'famous', 'real', 'natural', 'lovely', 'interesting', 'strange', 'classic'];
const nice = c => c.charAt(0).toUpperCase() + c.slice(1).replace(/-/g, c.includes('x-ray') || c.includes('check') ? '-' : ' '), clean = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9 -]/g, '').trim().replace(/\s+/g, '-').slice(0, 14);
MBG.css('word-imposter', `
.wi{position:relative;width:100%;min-height:min(640px,calc(100dvh - 130px));background:#0A0C12 center/cover;color:#fff;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px;padding:12px;overflow:hidden;font-family:var(--font-display);box-sizing:border-box}
.wi::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(6,8,14,.72),rgba(6,8,14,.5) 40%,rgba(6,8,14,.9))}.wi>*{position:relative;z-index:1}
.wi-top{display:flex;justify-content:space-between;align-items:center;gap:10px;width:min(900px,100%);margin:0 auto}.wi-top{text-align:left}.wi-top h3{margin:0;text-align:left;font:800 1.5rem/1 var(--font-display);text-transform:uppercase;color:#fff}.wi-top p{margin:3px 0 0;font:500 .95rem/1.25 var(--font-body);color:#C9D0DC}
.wi-my{border:0;border-radius:4px;background:#fff;color:#10131A;font:800 1rem/1.1 var(--font-display);padding:9px 12px;min-height:44px;text-transform:uppercase}.wi-my.imp{background:#C8102E;color:#fff}
.wi-tab{display:grid;grid-template-columns:repeat(var(--c,4),minmax(0,1fr));gap:8px;align-content:center;width:min(900px,100%);margin:0 auto}
.wi-p{position:relative;border:2px solid transparent;border-radius:6px;background:rgba(18,22,32,.84);color:#fff;padding:8px 6px 9px;display:grid;justify-items:center;align-content:start;gap:4px;min-height:142px;font:700 1rem/1.1 var(--font-display);min-width:0}
.wi-p .face{width:54px;height:54px}.wi-p>b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wi-p.turn{border-color:#FFC53D}.wi-p.gone{opacity:.45}button.wi-p{cursor:pointer}button.wi-p:hover,button.wi-p:focus-visible{border-color:#fff;background:rgba(42,50,70,.95)}.wi-p.pick{border-color:#E5203A;background:#4A0D18}.wi-p.was{border-color:#E5203A;background:#6B0F1E}
.wi-c{background:#fff;color:#10131A;border-radius:3px;padding:4px 9px;font:800 1.06rem/1.1 var(--font-display);max-width:100%;overflow-wrap:anywhere;animation:wic .25s cubic-bezier(.2,1.5,.5,1)}@keyframes wic{from{transform:scale(.4);opacity:0}}
.wi-d{display:flex;gap:4px;height:24px;align-items:center}.wi-d i{width:7px;height:7px;border-radius:50%;background:#FFC53D;animation:wid .7s infinite alternate}.wi-d i:nth-child(2){animation-delay:.2s}.wi-d i:nth-child(3){animation-delay:.4s}@keyframes wid{to{opacity:.2;transform:translateY(-3px)}}
.wi-v{position:absolute;right:5px;top:5px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:2px;max-width:46px}.wi-v .face{width:21px;height:21px;border:1.5px solid #E5203A;box-sizing:border-box}
.wi-tag{position:absolute;left:0;top:0;background:#E5203A;border-radius:4px 0 4px 0;padding:3px 7px;font:800 .82rem/1.1 var(--font-display);text-transform:uppercase}
.wi-dock{width:min(720px,100%);margin:0 auto;display:grid;gap:8px;min-height:112px;align-content:end}.wi-dock>p{margin:0;text-align:center;font:700 1.16rem/1.25 var(--font-display)}.wi-dock .fine{color:#C9D0DC}
.wi-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.wi-opts.six{grid-template-columns:repeat(3,minmax(0,1fr))}.wi-opts button{border:0;border-radius:4px;background:#fff;color:#10131A;min-height:48px;font:800 1.12rem/1.1 var(--font-display);padding:8px}.wi-opts button:hover{background:#FFC53D}
.wi-own{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px}.wi input,.wi-set input{min-width:0;border:2px solid #8A93A5;border-radius:4px;background:#fff;color:#10131A;font:600 1.05rem/1.2 var(--font-body);padding:10px 11px;min-height:46px;box-sizing:border-box;width:100%}
.wi-mid{display:grid;justify-items:center;align-content:center;gap:16px;text-align:center;width:min(560px,100%);margin:0 auto}.wi-mid h3{margin:0;font:900 clamp(1.8rem,7vw,2.7rem)/1 var(--font-display);text-transform:uppercase;color:#fff}.wi-mid>p{margin:0;font:500 1.08rem/1.42 var(--font-body);color:#DDE2EA}.wi-mid .face.big{width:96px;height:96px}
.wi-card{perspective:1100px;width:min(250px,64vw);aspect-ratio:5/6.6;border:0;background:none;padding:0;cursor:pointer}.wi-card>span{display:block;position:relative;width:100%;height:100%;transition:transform .55s cubic-bezier(.3,1.2,.5,1);transform-style:preserve-3d}.wi-card.on>span{transform:rotateY(180deg)}
.wi-card i{position:absolute;inset:0;border-radius:10px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;align-content:center;gap:10px;font-style:normal;padding:14px;box-shadow:0 18px 40px rgba(0,0,0,.6);box-sizing:border-box}
.wi-card .bk{background:repeating-linear-gradient(45deg,#8E1024 0 12px,#A5152C 12px 24px);border:8px solid #fff;color:#fff;font:800 1.2rem/1.2 var(--font-display);text-transform:uppercase}.wi-card .bk .wi-mask{width:62%;color:#fff}
.wi-card .ft{background:#F7F4EC;color:#10131A;transform:rotateY(180deg)}.wi-card .ft small{font:700 1rem/1.2 var(--font-display);color:#5A6272;text-transform:uppercase}.wi-card .ft b{font:900 clamp(1.7rem,8.6vw,2.6rem)/1 var(--font-display);text-transform:uppercase;overflow-wrap:anywhere}.wi-card .ft.imp{background:#C8102E;color:#fff}.wi-card .ft.imp small{color:#FFD9DE}.wi-card .ft.imp .wi-mask{width:70%;color:#fff}
.wi-list{list-style:none;margin:0;padding:0;display:grid;gap:5px;width:min(380px,100%)}.wi-list li{display:flex;justify-content:space-between;gap:12px;background:rgba(18,22,32,.86);border-radius:4px;padding:9px 13px;font:700 1.08rem/1.2 var(--font-display);text-align:left}.wi-list li.me{background:#C8102E}
.wi-clock{font:900 3.4rem/1 var(--font-display);font-variant-numeric:tabular-nums}.wi-clock.low{color:#FF6072}.wi .cbtn.white{background:rgba(255,255,255,.12);color:#fff;border-color:#fff}.wi-row{display:flex;flex-wrap:wrap;gap:9px;justify-content:center}
.wi-set{display:grid;gap:13px}.wi-set h3{margin:0 0 7px}.wi-set .nm{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px}.wi-set .nm div{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:3px}.wi-set .nm button{border:0;background:none;color:var(--ink-2);font-size:1.5rem;min-height:44px}.wi-set select{min-height:46px;border:2px solid var(--line);border-radius:4px;background:var(--card);color:var(--ink);font:600 1.02rem/1.2 var(--font-body);padding:8px 10px;max-width:100%}.wi-set .cd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:440px}.wi-set .cd label{font:700 .95rem/1.3 var(--font-display);display:grid;gap:4px}.wi-set .cd input{text-transform:uppercase;letter-spacing:.12em}.wi-set .cd select{width:100%}
@media (max-width:560px){.wi{padding:10px 8px}.wi-p{min-height:122px;padding:7px 3px;font-size:.94rem}.wi-p .face{width:44px;height:44px}.wi-c{font-size:.94rem;padding:4px 6px}.wi-tab{gap:6px}.wi-top h3{font-size:1.28rem}.wi-opts button{font-size:1.02rem}}
@media (prefers-reduced-motion:reduce){.wi-card>span{transition:none}.wi-c,.wi-d i{animation:none}}`);

const like = (a, b) => CL[a].filter(c => CL[b].includes(c)).length;
/** Picks the topic, the word and the six words offered to a caught imposter. The same seed gives the same result on every phone. */
function deal(seed, n, o = {}) {
  const R = U.rng(seed), names = Object.keys(TOPICS), topic = TOPICS[o.topic] ? o.topic : names[Math.floor(R() * names.length)], words = Object.keys(TOPICS[topic]), word = words[Math.floor(R() * words.length)];
  return { topic, words, word, imp: Math.floor(R() * (o.humans || n)), first: Math.floor(R() * n), six: U.shuffle([word, ...U.shuffle(words.filter(w => w !== word), R).sort((a, b) => like(b, word) - like(a, word)).slice(0, 5)], R) };
}
/** The rules, without any drawing. Bots think with a seeded random number, so every phone in a room gets the same bots. */
function engine(o) {
  const spare = () => SPARE.filter(c => !used(c)), { seed, n, human, level, rounds } = o, D = Object.assign(deal(seed, n, o), o.fix || {}), { words, word, six } = D, imp = D.imp;
  const S = { phase: 'clue', turn: 0, clues: [], votes: {}, gone: {}, ev: [], out: -1, guess: null, winner: '' }, rnd = k => U.rng(seed + 977 * (k + 3))(), who = () => (D.first + S.turn) % n, used = c => S.clues.some(x => x.text === c), fits = c => words.filter(w => CL[w].includes(c)).length;
  const infer = () => { const s = words.map(w => [w, S.clues.reduce((a, c) => a + (c.i !== imp && CL[w].includes(c.text) ? 2 / Math.max(1, fits(c.text)) + .3 : 0), 0)]).sort((a, b) => b[1] - a[1]); return { best: s[0][0], sure: s[0][1] ? Math.min(1, (s[0][1] - s[1][1]) / 1.5) : 0 }; };
  function botClue(p) {
    const r = rnd(S.turn * 7 + p), r2 = rnd(S.turn * 13 + p + 50); let from = CL[word], lo = human[imp] ? 0 : level < 6 ? 0 : 1, hi = human[imp] ? (level < 4 ? 6 : level < 10 ? 4 : 3) : level < 6 ? 5 : 6;
    if (p === imp) { const g = infer(); from = CL[S.clues.length && r2 < Math.min(.6, .08 + level * .025 + g.sure * .15) ? g.best : words[Math.floor(r2 * 997) % words.length]]; lo = 0; hi = level < 4 ? 6 : 4; }
    const free = from.filter(c => !used(c)), mid = from.slice(lo, hi).filter(c => !used(c)); return (mid.length ? mid : free.length ? free : spare())[Math.floor(r * (mid.length || free.length || spare().length))];
  }
  function doubt(p, by) { const c = S.clues.filter(x => x.i === p); let d = c.length ? 0 : .3; c.forEach(x => { d += x.text === '' ? .5 : CL[word].includes(x.text) ? fits(x.text) > 2 ? .18 + (x.i === imp && human[imp] ? level * .012 : 0) : 0 : x.typed ? .4 : 1; }); return d / Math.max(1, c.length) + (p === imp && human[imp] ? .06 + Math.min(level, 10) * .012 : 0) + rnd(p * 31 + by * 57) * (human[imp] ? Math.max(.3, .75 - level * .03) : .2); }
  function botVote(b) { const c = U.range(n).filter(p => p !== b && !S.gone[p]); if (b === imp) return c[Math.floor(rnd(b * 11 + 5) * c.length)]; return c.reduce((a, p) => doubt(p, b) > doubt(a, b) ? p : a, c[0]); }
  function done(w) { S.phase = 'end'; S.winner = w; S.ev.push({ t: 'end' }); }
  function advance() {
    if (S.phase !== 'end' && S.gone[imp] && S.phase !== 'guess') { S.out = imp; done('crew'); return; }
    while (S.phase === 'clue') { if (S.turn >= n * rounds) { S.phase = 'vote'; S.ev.push({ t: 'vote' }); break; } const p = who(); if (S.gone[p]) { S.turn++; continue; } if (human[p]) break; put(p, botClue(p)); }
    if (S.phase === 'vote') {
      if (U.range(n).some(p => human[p] && !S.gone[p] && S.votes[p] == null)) return; U.range(n).forEach(p => { if (!human[p] && !S.gone[p]) S.votes[p] = botVote(p); });
      const c = Array(n).fill(0); Object.values(S.votes).forEach(v => { if (v >= 0) c[v]++; }); const m = Math.max(...c); S.out = m && c.filter(x => x === m).length === 1 ? c.indexOf(m) : -1; S.ev.push({ t: 'count' });
      if (S.out !== imp) return done('imp'); S.phase = 'guess'; S.ev.push({ t: 'guess' });
      if (!human[imp]) { const g = infer(), r = rnd(901), i = r < Math.min(.32, .02 + level * .01 + g.sure * .08) ? six.indexOf(g.best) : Math.floor(rnd(902) * 6); guess(i < 0 ? Math.floor(rnd(903) * 6) : i); } else if (S.gone[imp]) guess(-1);
    }
  }
  function put(i, text, typed) { S.clues.push({ i, text, typed: typed && !words.some(w => CL[w].includes(text)) }); S.turn++; S.ev.push({ t: 'clue', i, text }); }
  function guess(i) { if (S.phase !== 'guess') return; S.guess = i; S.ev.push({ t: 'guessed', i }); done(i >= 0 && six[i] === word ? 'imp' : 'crew'); }
  /** p = who sent it. Moves that do not fit the moment are ignored, the same way on every phone. */
  function move(p, m) {
    if (S.phase === 'end') return;
    if (m === 'left') { S.gone[p] = 1; S.ev.push({ t: 'left', i: p }); if (S.phase === 'guess' && p === imp) guess(-1); }
    else if (m === 'auto') { if (S.phase === 'clue') put(who(), ''); else if (S.phase === 'vote') U.range(n).forEach(q => { if (human[q] && !S.gone[q] && S.votes[q] == null) S.votes[q] = -1; }); else guess(-1); }
    else if (m.startsWith('c:') && S.phase === 'clue' && p === who()) { const c = clean(m.slice(2)); if (!c || used(c)) return; put(p, c, true); }
    else if (m[0] === 'v' && S.phase === 'vote' && S.votes[p] == null) { const v = +m.slice(1); if (!(v >= 0 && v < n) || v === p) return; S.votes[p] = v; S.ev.push({ t: 'voted', i: p }); }
    else if (m[0] === 'g' && S.phase === 'guess' && p === imp) guess(+m.slice(1));
    advance();
  }
  function options(p) { // four ready clues for a human
    const R = U.rng(seed + S.turn * 101 + p), free = w => CL[w].filter(c => !used(c)); if (p !== imp) { const f = free(word); return U.shuffle([...U.shuffle(f.slice(0, 3), R).slice(0, 2), ...U.shuffle(f.slice(3), R).slice(0, 2), ...U.shuffle(spare(), R)].slice(0, 4), R); }
    const out = new Set([U.pick(free(word).slice(0, 5), R)]); for (let i = 0; i < 80 && out.size < 4; i++) { const c = U.pick(free(U.pick(words, R)).slice(0, 7), R); if (c) out.add(c); } return U.shuffle([...out].filter(Boolean).concat(U.shuffle(spare(), R)).slice(0, 4), R);
  }
  return { S, D, n, imp, who, move, advance, options, used, infer };
}
const card = (imp, word, topic, hint) => `<button type="button" class="wi-card" aria-label="Turn the card to see your word"><span><i class="bk">${MASK}Tap to look</i><i class="ft ${imp ? 'imp' : ''}">${imp ? `${MASK}<b>Imposter</b><small>${hint ? 'Topic: ' + esc(topic) : 'You get no word'}</small>` : `<small>${esc(topic)}</small><b>${esc(word)}</b><small>Secret word</small>`}</i></span></button>`;
const cfg = S => (S.wi = Object.assign({ mode: 'solo', names: ['Player 1', 'Player 2', 'Player 3', 'Player 4'], topic: '', hint: true, role: 'any', code: '', n: 4, me: 1, plays: 0 }, S.wi));
const newCode = () => U.range(4).map(() => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9999991, 7);

MBG.register('word-imposter', {
  setup(el, o) {
    const C = cfg(o.state), q = new URLSearchParams(location.search), d = document.createElement('div'); d.className = 'wi-set'; el.append(d); if (/^[A-Za-z]{4}$/.test(q.get('party') || '')) { C.mode = 'own'; C.code = q.get('party').toUpperCase(); C.n = U.clamp(+q.get('n') || 4, 3, 12); C.hint = q.get('h') !== '0'; C.topic = Object.keys(TOPICS)[+q.get('t') - 1] || ''; }
    if (o.target) C.mode = 'solo'; if (!C.code) C.code = newCode(); const go = document.querySelector('#goBtn'), label = go && go.innerHTML;
    const btn = (k, v, t, s, cur) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}"><span>${t}${s ? `<small>${s}</small>` : ''}</span></button>`, sel = (k, a, b, cur) => `<select data-s="${k}">${U.range(b - a + 1).map(i => `<option ${i + a === cur ? 'selected' : ''}>${i + a}</option>`).join('')}</select>`;
    function paint() {
      const m = C.mode; C.me = Math.min(C.me, C.n); d.innerHTML = `<div><h3>How do you want to play?</h3><div class="pick-row">${btn('mode', 'solo', 'Alone', 'Against 4 to 6 computer players', m)}${btn('mode', 'pass', 'One phone', '3 to 10 friends pass it around', m)}${btn('mode', 'own', 'Own phones', 'Same code, no sign-up', m)}<a class="cbtn blue small" href="play-together.htm?game=word-imposter">${MBG.icon('users')} Live room</a></div></div>
        ${m === 'solo' ? `<div><h3>Your role</h3><div class="pick-row">${btn('role', 'any', 'Surprise me', '', C.role)}${btn('role', 'crew', 'I know the word', '', C.role)}${btn('role', 'imp', 'I am the imposter', '', C.role)}</div></div>` : ''}
        ${m === 'pass' ? `<div><h3>Who is playing?</h3><div class="nm">${C.names.map((n, i) => `<div><input data-n="${i}" maxlength="12" value="${esc(n)}" aria-label="Name of player ${i + 1}">${C.names.length > 3 ? `<button type="button" data-x="${i}" aria-label="Remove ${esc(n)}">×</button>` : ''}</div>`).join('')}</div>${C.names.length < 10 ? '<p style="margin:9px 0 0"><button type="button" class="cbtn white small" data-add>Add a player</button></p>' : ''}</div>` : ''}
        ${m === 'own' ? `<div><h3>Same code on every phone</h3><div class="cd"><label>Code<input data-code maxlength="4" value="${esc(C.code)}" autocomplete="off" autocapitalize="characters"></label><label>Players${sel('n', 3, 12, C.n)}</label><label>I am number${sel('me', 1, C.n, C.me)}</label></div><p class="fine">Everyone types the same code and the same number of players. Each person picks a different number.</p><button type="button" class="cbtn blue small" data-share>${MBG.icon('share')} Send the link to friends</button></div>` : ''}
        <div><h3>Topic</h3><div class="pick-row"><select data-s="topic" aria-label="Topic"><option value="">Any topic</option>${Object.keys(TOPICS).map(t => `<option ${C.topic === t ? 'selected' : ''}>${t}</option>`).join('')}</select>${btn('hint', !C.hint, C.hint ? 'Imposter sees the topic' : 'Imposter sees nothing', 'Tap to change', '')}</div></div>`;
      if (go) go.innerHTML = m === 'solo' ? label : 'Deal the cards';
    }
    const keep = () => o.save(); paint();
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) C[b.dataset.k] = b.dataset.k === 'hint' ? b.dataset.v === 'true' : b.dataset.v; else if (b.dataset.x) C.names.splice(+b.dataset.x, 1); else if ('add' in b.dataset) C.names.push('Player ' + (C.names.length + 1));
      else if ('share' in b.dataset) { const url = `${location.origin}${location.pathname}?party=${C.code}&n=${C.n}${C.hint ? '' : '&h=0'}${C.topic ? '&t=' + (Object.keys(TOPICS).indexOf(C.topic) + 1) : ''}`, text = `Play Word Imposter with me! Code ${C.code}, ${C.n} players. Pick your own number:`; if (navigator.share) navigator.share({ title: 'Word Imposter', text, url }).catch(() => {}); else navigator.clipboard.writeText(text + ' ' + url).then(() => MBG.toast('Link copied. Send it to your friends.'), () => MBG.toast(url)); return; }
      keep(); MBG.sound.play('pop'); paint(); });
    d.addEventListener('input', e => { const t = e.target; if (t.dataset.n) C.names[+t.dataset.n] = t.value; if ('code' in t.dataset) { t.value = t.value.toUpperCase().replace(/[^A-Z]/g, ''); C.code = t.value; } keep(); });
    d.addEventListener('change', e => { const t = e.target; if (t.dataset.s) { C[t.dataset.s] = t.dataset.s === 'topic' ? t.value === 'Any topic' ? '' : t.value : +t.value; keep(); paint(); } });
  },
  run(el, ctx) {
    const C = cfg(ctx.state), room = !!ctx.room, mode = room ? 'room' : ctx.inRoom ? 'solo' : C.mode, box = U.h(`<div class="wi" style="background-image:url(${MBG.art.cover('_bg_table')})"></div>`); el.append(box);
    if (mode === 'pass' || mode === 'own') party(box, ctx, C, mode); else table(box, ctx, C, room);
  }
});

/* ---------- alone with bots, and live rooms ---------- */
function table(box, ctx, C, room) {
  const L = room ? 5 : ctx.level || 1, link = ctx.room, H = room ? link.names.length : 1, n = room ? Math.max(4, H) : L < 3 ? 5 : L < 7 ? 6 : 7, me = room ? link.seat : 0, human = U.range(n).map(i => i < H), challenge = /[?&]challenge=/.test(location.search), seed = ctx.seed + (room || challenge ? 0 : (C.plays = (C.plays || 0) + 1) * 97), rounds = n > 6 ? 1 : 2;
  const fix = {}; if (!room) { const r = U.rng(seed + 5), role = C.role === 'any' || challenge ? (r() < .3 ? 'imp' : 'crew') : C.role; fix.imp = role === 'imp' ? 0 : 1 + Math.floor(r() * (n - 1)); if (role === 'imp') fix.first = L < 4 ? 1 + Math.floor(r() * Math.max(1, n - 3)) : n - 2 - Math.floor(r() * 2); }
  const E = engine({ seed, n, humans: H, human, level: L, rounds, topic: room ? '' : C.topic, fix }), { S, D } = E, evil = me === E.imp, watch = me < 0, hint = room || C.hint;
  const taken = new Set(), F = U.shuffle(MBG.FACES.filter(f => f !== 'germy' && f !== 'robot'), U.rng(seed + 9)), ps = room && MBG.roomState ? MBG.roomState.players || [] : [];
  const P = U.range(n).map(i => { const q = ps.find(p => p.seat === i); let f = q ? q.avatar : i === me ? MBG.hero().id : F.find(x => !taken.has(x) && x !== (me === 0 && !room ? MBG.hero().id : '')); if (!MBG.FACE_DATA[f]) f = F.find(x => !taken.has(x)); taken.add(f); return { f, name: i === me ? 'You' : room && i < H ? link.names[i] : MBG.faceName[f] }; });
  let applied = 0, shown = [], busy = false, showVotes = false, over = false, ready = false, wait = 0, note = 'Look at your card', picking = false, sent = ''; const log = [], cols = innerWidth < 560 ? n > 4 ? 3 : 2 : n > 6 ? 4 : n > 4 ? 3 : n;
  box.innerHTML = `<div class="wi-top"><div><h3 id="wiH"></h3><p id="wiS"></p></div><button class="wi-my ${evil ? 'imp' : ''}" hidden></button></div><div class="wi-tab" style="--c:${cols}"></div><div class="wi-dock" aria-live="polite"></div>`;
  const tab = $('.wi-tab', box), dock = $('.wi-dock', box), myB = $('.wi-my', box), head = (h, s) => { $('#wiH', box).textContent = h; $('#wiS', box).textContent = s; };
  const q = () => S.ev.length || busy, turnOf = () => q() ? S.ev[0] && S.ev[0].t === 'clue' ? S.ev[0].i : -1 : S.phase === 'clue' ? E.who() : -1;
  function paint() {
    const t = turnOf(), vote = !q() && S.phase === 'vote' && !watch && S.votes[me] == null && !sent;
    tab.innerHTML = P.map((p, i) => { const c = shown.filter(x => x.i === i), tag = vote && i !== me && !S.gone[i] ? 'button' : 'div', v = showVotes ? Object.keys(S.votes).filter(k => S.votes[k] === i) : [];
      return `<${tag} class="wi-p ${ready && i === t ? 'turn' : ''} ${S.gone[i] ? 'gone' : ''} ${over && i === E.imp ? 'was' : ''}" ${tag === 'button' ? `type="button" data-v="${i}" aria-label="Vote for ${esc(p.name)}"` : ''}>${MBG.face(p.f)}<b>${esc(p.name)}</b>${c.map(x => `<span class="wi-c">${x.text ? esc(nice(x.text)) : 'No clue'}</span>`).join('')}${ready && i === t ? '<span class="wi-d"><i></i><i></i><i></i></span>' : ''}${over && i === E.imp ? '<span class="wi-tag">Imposter</span>' : ''}${v.length ? `<span class="wi-v">${v.map(k => MBG.face(P[k].f)).join('')}</span>` : ''}</${tag}>`; }).join('');
  }
  const say = (t, s = '') => { dock.innerHTML = `<p>${esc(t)}</p>${s ? `<p class="fine">${esc(s)}</p>` : ''}`; };
  async function send(m) { if (over || sent) return; sent = m; wait = 0; if (!room) { log.push({ s: 0, m }); sent = ''; sync(); return; } for (let k = 0; k < 6 && ctx.alive(); k++) { const seq = link.moves.length; await link.send(seq, m); const g = link.moves[seq]; if (g && g.s === me && g.m === m) break; await new Promise(r => setTimeout(r, 250)); } sent = ''; sync(); dockUp(); }
  function sync() { const all = room ? link.moves : log; let any = false; while (applied < all.length) { const e = all[applied++]; E.move(e.s, String(e.m)); any = true; } if (any) wait = 0; if (ready) play(); }
  /** Shows what happened one step at a time, so bots and friends seem to think. */
  function play() {
    if (busy || over) return; const e = S.ev[0]; if (!e) { paint(); dockUp(); return; } busy = true; paint();
    const next = ms => ctx.after(ms, () => { busy = false; play(); }), bot = !human[e.i];
    if (e.t === 'clue') { head('Clue time', `One word each. Topic: ${evil && !hint ? 'hidden' : D.topic}`); if (e.i !== me) say(`${P[e.i].name} is thinking…`); ctx.after(e.i === me ? 0 : bot ? 1100 : 300, () => { S.ev.shift(); shown.push(e); paint(); ctx.sfx('pop'); say(e.text ? `${P[e.i].name}: “${nice(e.text)}”` : `${P[e.i].name} gave no clue`); next(e.i === me ? 450 : 900); }); return; }
    S.ev.shift(); if (e.t === 'vote') { ctx.sfx('level'); next(300); return; }
    if (e.t === 'count') { showVotes = true; paint(); ctx.sfx('tick'); head('The votes are in', S.out < 0 ? 'It is a tie. Nobody is out.' : `Most votes: ${P[S.out].name}`); say(S.out < 0 ? 'No clear answer…' : `Is ${P[S.out].name === 'You' ? 'it you' : P[S.out].name + ' the imposter'}?`); next(2300); return; }
    if (e.t === 'guess') { ctx.sfx('good'); head('Caught!', 'The imposter can still win by guessing the word'); say(`${evil ? 'You were' : P[E.imp].name + ' was'} the imposter!`, evil ? '' : 'Now comes the last guess.'); next(1700); return; }
    if (e.t === 'guessed') { say(e.i < 0 ? 'No guess was made' : `${evil ? 'You' : P[E.imp].name} guessed “${D.six[e.i]}”`); next(1700); return; }
    if (e.t === 'left') { ctx.toast(`${P[e.i].name} left`); next(200); return; }
    if (e.t === 'end') { finish(); return; } next(50);
  }
  function dockUp() {
    if (over || busy || picking) return; const on = !watch && !S.gone[me];
    if (S.phase === 'clue') { const w = E.who(); head('Clue time', `One word each. Topic: ${evil && !hint ? 'hidden' : D.topic}`); if (w !== me || !on || sent) { say(`Waiting for ${P[w].name}…`); return; } picking = true; ctx.sfx('tick');
      dock.innerHTML = `<p>${evil ? 'Blend in. Give a clue that could fit' : 'Your clue. Do not make it too easy'}</p><div class="wi-opts">${E.options(me).map(c => `<button type="button" data-c="${c}">${esc(nice(c))}</button>`).join('')}</div><form class="wi-own"><input maxlength="14" placeholder="Or type your own word" aria-label="Your own clue" autocomplete="off"><button class="cbtn red">Say it</button></form>`; return; }
    if (S.phase === 'vote') { head('Who is the imposter?', 'Read the clues again, then vote'); if (!on || S.votes[me] != null || sent) say('Waiting for the other votes…'); else say('Tap the player you do not trust', evil ? 'You are the imposter. Blame someone else.' : 'Whose clue does not fit the word?'); return; }
    if (S.phase === 'guess') { if (!evil) { say(`${P[E.imp].name} is guessing the word…`); return; } picking = true; dock.innerHTML = `<p>Last chance: what was the word?</p><div class="wi-opts six">${D.six.map((w, i) => `<button type="button" data-g="${i}">${esc(w)}</button>`).join('')}</div>`; }
  }
  const give = (t, own) => { const c = clean(t); if (!c) { ctx.toast('Type one word first'); return; } if (E.used(c)) { ctx.toast('That clue was already used'); return; } const w = D.word.toLowerCase().replace(/ /g, '-'); if (own && !evil && (c.includes(w) || w.includes(c) && c.length > 3)) { ctx.toast('You cannot say the secret word'); return; } picking = false; say('…'); send('c:' + c); };
  dock.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !picking) return; if (b.dataset.c) give(b.dataset.c); else if (b.dataset.g) { picking = false; say('…'); send('g' + b.dataset.g); } });
  dock.addEventListener('submit', e => { e.preventDefault(); if (picking) give($('input', dock).value, true); });
  tab.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || q() || S.phase !== 'vote' || sent || S.votes[me] != null) return; ctx.sfx('click'); const v = +b.dataset.v; say(`You voted for ${P[v].name}`); send('v' + v); paint(); });
  function finish() {
    over = true; busy = true; paint(); picking = false; const mine = evil ? S.winner === 'imp' : S.winner === 'crew', right = !evil && S.votes[me] === E.imp, fooled = Object.values(S.votes).filter(v => v !== E.imp && v >= 0).length;
    const why = S.winner === 'crew' ? S.gone[E.imp] ? 'The imposter left the game' : 'The imposter was caught' : S.out === E.imp ? 'The imposter guessed the word' : 'The imposter got away'; head(watch ? why : mine ? 'You win!' : 'You lose', why); say(`The word was “${D.word}”`, `${evil ? 'You were' : P[E.imp].name + ' was'} the imposter.`); ctx.sfx(mine ? 'win' : 'lose'); if (mine) ctx.confetti();
    const score = watch ? 0 : (mine ? evil ? 700 : 500 : 0) + (right ? 200 : 0) + (evil ? fooled * 40 : 0) + (mine ? L * 20 : 0); ctx.score(score);
    const res = { score, stars: mine ? evil ? S.out === E.imp ? 2 : 3 : right ? 3 : 2 : 0, title: mine ? undefined : why, stats: [['Secret word', D.word], ['Imposter', evil ? 'You' : P[E.imp].name], ...(watch ? [] : [['Your vote', S.votes[me] >= 0 ? S.votes[me] === E.imp ? 'Right' : 'Wrong' : 'None']])] }; ctx.after(3400, () => mine && !room ? ctx.win(res) : ctx.end(res));
  }
  // first the card
  const veil = U.h(`<div class="wi-mid">${watch ? '<h3>You are watching</h3><p>You can play in the next round.</p>' : card(evil, D.word, D.topic, hint)}<p id="wiT">${watch ? '' : 'Tap the card. Do not let anyone see it.'}</p><button class="cbtn red big" ${watch ? '' : 'hidden'}>I am ready</button></div>`); tab.replaceWith(veil); head('Your secret card', `${n} players, one imposter`); say('');
  const cd = $('.wi-card', veil), go = $('.cbtn', veil), start = () => { if (ready) return; ready = true; veil.replaceWith(tab); if (!watch) { myB.hidden = false; myB.textContent = evil ? 'Imposter' : D.word; } E.advance(); sync(); play(); };
  if (cd) cd.addEventListener('click', () => { cd.classList.toggle('on'); ctx.sfx('click'); if (cd.classList.contains('on')) { go.hidden = false; $('#wiT', veil).textContent = evil ? `Everyone else has the same word. Listen to the clues and act as if you know it.` : 'Everyone has this word except one person. Find that person.'; } }); go.addEventListener('click', start);
  if (room) { ctx.onStop(link.subscribe(sync)); ctx.after(14000, start); ctx.every(1000, () => { if (over) return; ctx.progress(S.phase === 'clue' ? 'Giving clues' : S.phase === 'vote' ? 'Voting' : 'Last guess'); ctx.score(0); if (!ready || S.phase === 'end' || q()) return; if (++wait >= 40 && !watch && !sent) { wait = 28; link.send(link.moves.length, 'auto').then(sync); } }); }
  ctx.progress(`${n} players`);
  if (MBG.debug) MBG.debug.wi = { E, S, D, me, evil, start, send, get over() { return over; }, get busy() { return !!q(); }, get picking() { return picking; }, get ready() { return ready; }, TOPICS, engine, deal };
}

/* ---------- friends in one place: one phone, or everyone on their own phone ---------- */
function party(box, ctx, C, mode) {
  const own = mode === 'own', names = own ? U.range(C.n).map(i => 'Player ' + (i + 1)) : C.names.map((x, i) => x.trim() || 'Player ' + (i + 1)), n = names.length, pts = names.map(() => 0), base = own ? hash(`${C.code}|${n}|${C.topic}`) : Math.floor(Math.random() * 9e6), me = C.me - 1; let r = 0, D, stop = null, played = 0;
  const show = (html, on) => { if (stop) { stop(); stop = null; } box.innerHTML = `<div class="wi-top"><div><h3>Round ${r}</h3><p>${own ? `Code ${esc(C.code)} · ${n} players · you are ${names[me]}` : `${n} players, one imposter`}</p></div></div><div class="wi-mid">${html}</div><div></div>`; $$('[data-a]', box).forEach(b => b.addEventListener('click', () => { ctx.sfx('click'); on[b.dataset.a](b); })); };
  function round(k) { r = k; D = deal(base + r * 7919, n, { topic: C.topic }); ctx.progress(`Round ${r}`); if (own) look(me); else pass(0); }
  function pass(i) { show(`<h3>${esc(names[i])}</h3><p>Take the phone. Nobody else should look.</p><button class="cbtn red big" data-a="go">I am ${esc(names[i])}</button>`, { go: () => look(i) }); }
  function look(i) {
    const imp = i === D.imp; show(`${card(imp, D.word, D.topic, C.hint)}<p id="wiT">Tap the card to see it.</p><button class="cbtn red big" data-a="ok" hidden>${own ? 'Hide my card' : i + 1 < n ? `Hide it and pass to ${esc(names[i + 1])}` : 'Hide it and start'}</button>`, { ok: () => own || i + 1 >= n ? talk() : pass(i + 1) });
    const c = $('.wi-card', box); c.addEventListener('click', () => { c.classList.toggle('on'); ctx.sfx('click'); $('[data-a=ok]', box).hidden = false; $('#wiT', box).textContent = imp ? 'You are the imposter. Pretend you know the word.' : 'Remember it. One person does not have this word.'; });
  }
  function talk() {
    let left = 180; show(`<h3>${esc(names[D.first])} starts</h3><p>Go around the circle. Each person says <b>one word</b> about the secret word. Do two turns, talk about it, then vote.</p><div class="wi-clock" role="timer">3:00</div><div class="wi-row"><button class="cbtn red big" data-a="vote">${own ? 'We have voted' : 'Vote now'}</button>${own ? '<button class="cbtn white" data-a="again">See my card</button>' : ''}</div>`, { vote: own ? sure : vote, again: () => look(me) });
    const c = $('.wi-clock', box), id = ctx.every(1000, () => { if (left <= 0) return; left--; c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; c.classList.toggle('low', left < 20); if (left && left < 6) ctx.sfx('tick'); if (!left) { ctx.sfx('level'); ctx.toast('Time to vote'); } }); stop = () => clearInterval(id);
  }
  function sure() { show('<h3>Everyone voted?</h3><p>Point at the imposter together on three. Then look at the answer.</p><div class="wi-row"><button class="cbtn red big" data-a="yes">Show the imposter</button><button class="cbtn white" data-a="no">Not yet</button></div>', { yes: () => { played++; reveal(null); }, no: talk }); }
  function vote() { show(`<h3>Who is it?</h3><p>Point at the imposter together on three. Tap the person with the most votes.</p><div class="wi-tab" style="--c:${n > 4 ? 3 : 2};width:100%">${names.map((x, i) => `<button type="button" class="wi-p" style="min-height:64px;align-content:center" data-a="v" data-i="${i}"><b>${esc(x)}</b></button>`).join('')}</div><button class="cbtn white" data-a="tie">It is a tie</button>`, { v: b => { played++; reveal(+b.dataset.i); }, tie: () => { played++; reveal(-1); } }); }
  function reveal(v) {
    const imp = names[D.imp]; ctx.sfx('tick'); show(`<h3>The imposter is…</h3>`, {}); ctx.after(1500, () => {
      if (own) { ctx.sfx('level'); show(`<div style="width:130px;color:#E5203A">${MASK}</div><h3>${me === D.imp ? 'You' : esc(imp)}!</h3><p>If you caught the imposter, the imposter gets one guess at the word before you look.</p><button class="cbtn red big" data-a="w">Show the word</button>`, { w: () => { show(`<p>The word was</p><h3>${esc(D.word)}</h3><p>Everyone taps next round together, so all phones stay on the same round.</p>${foot()}`, acts()); } }); return; }
      if (v !== D.imp) { pts[D.imp] += 2; ctx.sfx('lose'); board(`${imp} got away!`, `${esc(imp)} was the imposter and gets 2 points.`); return; }
      ctx.sfx('good'); show(`<div style="width:130px;color:#E5203A">${MASK}</div><h3>Caught: ${esc(imp)}</h3><p>${esc(imp)}, say your guess out loud. What was the secret word?</p><button class="cbtn red big" data-a="w">Show the word</button>`, { w: () => show(`<p>The word was</p><h3>${esc(D.word)}</h3><p>Did ${esc(imp)} guess it?</p><div class="wi-row"><button class="cbtn red big" data-a="y">Yes</button><button class="cbtn white big" data-a="n">No</button></div>`, { y: () => { pts[D.imp]++; board(`${imp} steals it!`, 'A right guess gives the imposter 1 point.'); }, n: () => { pts.forEach((_, i) => { if (i !== D.imp) pts[i]++; }); ctx.sfx('win'); ctx.confetti(); board('The group wins!', 'Everyone except the imposter gets 1 point.'); } }) });
    });
  }
  const foot = () => `<div class="wi-row"><button class="cbtn red big" data-a="next">Next round</button><button class="cbtn white" data-a="end">Finish</button></div>`, acts = () => ({ next: () => round(r + 1), end: () => { const best = Math.max(...pts); ctx.end({ score: played * 100, title: own || !best ? 'Good game!' : `${names.filter((_, i) => pts[i] === best).join(' and ')} won!`, stats: [['Rounds', played], ['Players', n]] }); } });
  function board(h, p) { const s = names.map((x, i) => [x, pts[i], i]).sort((a, b) => b[1] - a[1]); show(`<h3>${esc(h)}</h3><p>${p} The word was <b>${esc(D.word)}</b>.</p><ul class="wi-list">${s.map(x => `<li class="${x[2] === D.imp ? 'me' : ''}"><span>${esc(x[0])}</span><span>${x[1]}</span></li>`).join('')}</ul>${foot()}`, acts()); }
  round(1); if (MBG.debug) MBG.debug.wi = { get D() { return D; }, get r() { return r; }, pts, names, me };
}
})();
