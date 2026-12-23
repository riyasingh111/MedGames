/* Germ facts, shared by all germ games: real names, where a germ comes from, what it attacks and what stops it.
   When a germ dies it says one last line in its own voice: the browser's speech with a different pitch for every kind, plus the words in the bar under the game.
   Kept simple but correct: vitamin C and sleep help the body's own defence, they do not kill germs; antibiotics work on bacteria, never on viruses. */
(function(){
'use strict';
const MBG = window.MBG, U = MBG.util;
MBG.css('gx', `
.stage:has(>.gx-bar){gap:0}.stage>.gx-bar{flex:none}
.gx-bar{--gh:104px;box-sizing:border-box;width:100%;height:var(--gh);display:grid;grid-template-columns:46px minmax(0,1.5fr) minmax(0,1fr);gap:0 14px;align-items:center;background:#12151D;color:#fff;border-top:3px solid #2B313D;padding:3px max(14px,env(safe-area-inset-right,0px)) 3px max(12px,env(safe-area-inset-left,0px));text-align:left;overflow:hidden;position:relative;z-index:3}
.gx-bar.nobody{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}
.gx-info,.gx-say{min-width:0;max-height:calc(var(--gh) - 9px);overflow:hidden;font:500 1rem/1.3 var(--font-body);color:#E4E7ED}
.gx-info{border-left:5px solid var(--c,#3A4252);padding-left:12px}.gx-info h4{margin:0 0 2px;font:800 1.25rem/1.05 var(--font-display);color:#fff}.gx-info h4 small{font:700 .92rem/1 var(--font-display);color:#B4BAC7;margin-left:7px}.gx-info b{color:#FFD23D;font-weight:700}
.gx-info.warn{background:#8E1428;color:#fff;padding-block:7px}.gx-info.in>*{animation:gxin .25s ease-out}@keyframes gxin{from{opacity:0;transform:translateY(8px)}}
.gx-say{background:#fff;color:#14171F;border-radius:10px;padding:8px 12px;font-weight:700;line-height:1.22;opacity:0;transition:opacity .2s}.gx-bar.talk .gx-say{opacity:1}.gx-say b{display:block;font:800 .95rem/1.1 var(--font-display);color:var(--c,#B21F33)}
.gx-info>.bt-say,.gx-info>.cam-task{position:static;transform:none;background:none;padding:0;margin:0;width:auto;max-width:none;text-align:left;color:#fff;font-size:1.12rem;line-height:1.3}.gx-info>.cam-task b{color:#fff;font-size:1.3rem}
.gx-me svg{display:block;width:43px;height:96px}.gx-me .sk{fill:#232936;stroke:#fff;stroke-width:2.2}.gx-me .o{fill:rgba(255,255,255,.2);stroke:none}.gx-me .ln{fill:none;stroke:rgba(255,255,255,.2);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.gx-me .o.on{fill:#FF4256;animation:gxp .7s infinite alternate}.gx-me .ln.on,.gx-me .sk.on{stroke:#FF4256;animation:gxp .7s infinite alternate}@keyframes gxp{to{opacity:.55}}
.gx-tag{position:absolute;left:0;top:0;pointer-events:none;font:800 .92rem/1 var(--font-display);color:#fff;background:rgba(10,13,20,.72);padding:4px 8px;white-space:nowrap}
@media (max-width:760px){.gx-bar{--gh:112px;grid-template-columns:44px minmax(0,1fr);gap:0 10px;padding-inline:8px 10px}.gx-bar.nobody{grid-template-columns:minmax(0,1fr)}.gx-info,.gx-say{font-size:.86rem;line-height:1.25;grid-row:1;grid-column:-2/-1}.gx-info h4{font-size:1.1rem}.gx-info{padding-left:9px;transition:opacity .15s}.gx-say{font-size:.98rem}.gx-bar.busy .gx-say{opacity:0}.gx-bar.talk:not(.busy) .gx-info{opacity:0}}
@media (max-height:480px) and (orientation:landscape){.stage:has(>.gx-bar){flex-direction:row;align-items:stretch}.stage:has(>.gx-bar)>.w3,.stage:has(>.gx-bar)>.g3,.stage:has(>.gx-bar)>.cam{min-height:0;min-width:0;width:auto!important}.gx-bar,.gx-bar.nobody{width:200px;height:auto;--gh:220px;grid-template-columns:minmax(0,1fr);grid-template-rows:98px minmax(0,1fr);align-items:start;border-top:0;border-left:3px solid #2B313D}.gx-bar.nobody{grid-template-rows:minmax(0,1fr)}.gx-me{justify-self:center}.gx-info,.gx-say{grid-column:1;grid-row:2;font-size:.86rem}.gx-bar.nobody>*{grid-row:1}.gx-bar.busy .gx-say{opacity:0}.gx-bar.talk:not(.busy) .gx-info{opacity:0}}
@media (prefers-reduced-motion:reduce){.gx-info.in>*,.gx-me .on{animation:none!important}}`);
/* kind = which model plays it. part = where it shows on the body */
const G = {
  flu: { name: 'Influenza virus', nick: 'Flu', type: 'virus', kind: 'red', part: 'lungs', attacks: 'your nose, throat and lungs', from: 'coughs and sneezes', stop: 'a flu vaccine every year', hurt: 'Fever, cough and sore muscles', mine: ['You had your flu shot?! That is cheating!', 'I changed my coat, and you still knew me!'] },
  covid: { name: 'SARS-CoV-2', nick: 'Coronavirus', type: 'virus', kind: 'corona', part: 'lungs', attacks: 'your airways and lungs', from: 'breath, coughs and rooms without fresh air', stop: 'vaccines, fresh air and masks', hurt: 'Cough, fever and trouble breathing', mine: ['You opened a window? My cloud is gone!', 'My beautiful spikes! All useless!'] },
  rhino: { name: 'Rhinovirus', nick: 'Cold virus', type: 'virus', kind: 'blue', part: 'nose', attacks: 'your nose', from: 'door handles, toys and unwashed hands', stop: 'washing your hands', hurt: 'A runny, stuffy nose', mine: ['I was so close to your nose!', 'You did not touch your face? Unbelievable!'] },
  measles: { name: 'Measles virus', nick: 'Measles', type: 'virus', kind: 'red', part: 'skin', attacks: 'your airways first, then your whole body', from: 'the air, up to two hours after a sick person left', stop: 'two doses of the MMR vaccine', hurt: 'High fever and a red rash', mine: ['Two MMR doses? I never had a chance!'] },
  noro: { name: 'Norovirus', nick: 'Tummy virus', type: 'virus', kind: 'slime', part: 'stomach', attacks: 'your stomach and gut', from: 'dirty hands, food and bathrooms', stop: 'soap and water. Hand gel is not enough', hurt: 'Sudden vomiting', mine: ['Gel does nothing to me. But soap? Nooo!', 'Down the drain I go!'] },
  salmonella: { name: 'Salmonella', nick: 'Salmonella', type: 'bacteria', kind: 'bacillus', part: 'gut', attacks: 'your gut', from: 'raw chicken and raw eggs', stop: 'cooking food all the way through', hurt: 'Diarrhoea, cramps and fever', mine: ['You cooked the chicken all the way? So hot!', 'You washed the cutting board!'] },
  ecoli: { name: 'E. coli O157', nick: 'Bad E. coli', type: 'bacteria', kind: 'bacillus', part: 'gut', attacks: 'your gut', from: 'undercooked meat and unwashed salad', stop: 'washing vegetables and cooking meat well', hurt: 'Strong stomach cramps', mine: ['Who washes salad?! You do?!', 'My cousins in your gut are nice. I am not!'] },
  staph: { name: 'Staphylococcus aureus', nick: 'Staph', type: 'bacteria', kind: 'slime', part: 'skin', attacks: 'cuts and scratches in your skin', from: 'skin and shared towels', stop: 'cleaning and covering every cut', hurt: 'A red, sore spot with pus', mine: ['A clean bandage? The door is closed!', 'You do not share towels? Boo!'] },
  strep: { name: 'Group A Streptococcus', nick: 'Strep', type: 'bacteria', kind: 'slime', part: 'throat', attacks: 'your throat', from: 'coughs and shared cups', stop: 'your own cup, and medicine from a doctor', hurt: 'A very sore throat', mine: ['You used your own cup! Clever!', 'You finished all your medicine? All of it?!'] },
  mutans: { name: 'Streptococcus mutans', nick: 'Tooth bug', type: 'bacteria', kind: 'slime', part: 'teeth', attacks: 'your teeth', from: 'sugar that stays on your teeth', stop: 'brushing twice a day', hurt: 'Holes in your teeth', mine: ['Brushing twice a day? I had plans here!', 'My sugar! Give me back my sugar!', 'Fluoride! The walls are too hard!'] },
  pneumo: { name: 'Streptococcus pneumoniae', nick: 'Pneumo', type: 'bacteria', kind: 'boss', part: 'lungs', attacks: 'your lungs', from: 'coughs and sneezes', stop: 'a vaccine, and antibiotics if you get ill', hurt: 'Pneumonia: fever and painful breathing', mine: ['Your lungs were going to be my palace!'] },
  tb: { name: 'Mycobacterium tuberculosis', nick: 'TB', type: 'bacteria', kind: 'boss', part: 'lungs', attacks: 'your lungs', from: 'the air near someone with TB of the lungs', stop: 'taking medicine for months, every single dose', hurt: 'A cough that lasts for weeks', mine: ['I can wait for years. But you took every pill!'] },
  pinkeye: { name: 'Adenovirus', nick: 'Pink eye virus', type: 'virus', kind: 'blue', part: 'eye', attacks: 'your eyes and throat', from: 'rubbing your eyes with unwashed hands', stop: 'clean hands, away from your eyes', hurt: 'A red, watery eye', mine: ['You did not rub your eyes? But they were itchy!'] },
  tetanus: { name: 'Clostridium tetani', nick: 'Tetanus', type: 'bacteria', kind: 'bacillus', part: 'nerves', attacks: 'your nerves and muscles', from: 'soil and dirt in deep wounds', stop: 'the tetanus vaccine', hurt: 'Stiff muscles that will not relax', mine: ['Your vaccine is still working? After all these years?'] },
  cholera: { name: 'Vibrio cholerae', nick: 'Cholera', type: 'bacteria', kind: 'bacillus', part: 'gut', attacks: 'your gut', from: 'dirty drinking water', stop: 'clean or boiled water', hurt: 'Losing a lot of water very fast', mine: ['Boiled water? I am cooked!'] },
  hepa: { name: 'Hepatitis A virus', nick: 'Hepatitis A', type: 'virus', kind: 'corona', part: 'liver', attacks: 'your liver', from: 'dirty water and unwashed hands', stop: 'a vaccine and clean hands', hurt: 'Yellow eyes and tiredness', mine: ['Your liver looked so cosy!'] },
  dengue: { name: 'Dengue virus', nick: 'Dengue', type: 'virus', kind: 'red', part: 'blood', attacks: 'your blood vessels', from: 'the bite of an Aedes mosquito', stop: 'no standing water, no mosquito bites', hurt: 'High fever and aching bones', mine: ['You emptied the flower pots! My taxi is gone!'] },
  tinea: { name: 'Tinea fungus', nick: 'Ringworm', type: 'fungus', kind: 'slime', part: 'skin', attacks: 'your skin', from: 'wet floors and shared shoes', stop: 'clean, dry skin and feet', hurt: 'An itchy red ring', mine: ['You dried between your toes?! Who does that?'] }
};
['flu', 'covid', 'measles', 'pneumo', 'tetanus', 'hepa'].forEach(k => { G[k].vax = 1; }); ['flu', 'covid', 'measles', 'pneumo', 'tb', 'strep', 'rhino'].forEach(k => { G[k].air = 1; });
/* germs that really reach you through the air, your hands or your food */
const NEAR = ['flu', 'covid', 'rhino', 'measles', 'noro', 'staph', 'strep', 'pneumo', 'pinkeye', 'salmonella', 'ecoli'], VIRUS = ['flu', 'covid', 'rhino', 'measles', 'noro', 'pinkeye', 'hepa'];
const PART = { eye: 'Eyes', nose: 'Nose', teeth: 'Teeth', throat: 'Throat', lungs: 'Lungs', blood: 'Blood', liver: 'Liver', stomach: 'Stomach', gut: 'Gut', nerves: 'Nerves', skin: 'Skin' };
const POWER = [['hands', 'Clean hands', 'Soap and 20 seconds of rubbing lift germs off your skin'], ['vitc', 'Vitamin C', 'Oranges, guava and peppers help your white blood cells work'], ['vaccine', 'Vaccines', 'They show your body what a germ looks like before it comes'], ['sleep', 'Good sleep', 'Children need 9 to 12 hours. Your defences recover at night'], ['mask', 'A mask', 'It catches many of the drops that carry germs'], ['air', 'Fresh air', 'An open window thins out the germs in a room']];
const BODY = `<svg viewBox="0 0 84 190" aria-hidden="true"><path class="sk" data-p="skin" d="M42 4C51 4 56 11 56 19c0 7-3.500 12-7 15v6c3 3 8 3.500 12 5 7 2.500 9 7 10 14l5 40c.6 6-5.500 7-7 2l-8-35-1 30c2 8 2 16 1 26l-4 56c-.5 7-9.500 7-10 0l-3-54-2-4-2 4-3 54c-.5 7-9.500 7-10 0l-4-56c-1-10-1-18 1-26l-1-30-8 35c-1.500 5-7.600 4-7-2l5-40c1-7 3-11.500 10-14 4-1.500 9-2 12-5v-6c-3.500-3-7-8-7-15C28 11 33 4 42 4Z"/><path class="ln" data-p="nerves" d="M42 40V112M42 60l-17 14M42 60l17 14M42 112l-7 40M42 112l7 40"/><path class="ln" data-p="blood" style="stroke-width:2" d="M42 62l-20-8-6 42M42 62l20-8 6 42M42 62l-9 60-1 40M42 62l9 60 1 40"/><path class="o" data-p="lungs" d="M39.500 50c-7 0-12 9-12 21 4 3.500 9 2 12-1.500ZM44.500 50c7 0 12 9 12 21-4 3.500-9 2-12-1.500Z"/><path class="o" data-p="liver" d="M28 77c6-4 14-3 18 1-4 6-12 9-17 5Z"/><path class="o" data-p="stomach" d="M46 78c4-3 10 0 9 5-1 6-8 7-10 3Z"/><path class="ln" data-p="gut" style="stroke-width:3.400" d="M33 92h17c4 0 4 5 0 5H34c-4 0-4 5 0 5h16c4 0 4 5 0 5H40"/><path class="ln" data-p="throat" style="stroke-width:5" d="M42 33v9"/><path class="o" data-p="nose" d="M42 18l3.600 6h-7.200Z"/><path class="ln" data-p="teeth" d="M37.500 28h9"/><path class="o" data-p="eye" d="M33 16a3.400 2.600 0 1 0 6.800 0 3.400 2.600 0 1 0-6.800 0ZM44.200 16a3.400 2.600 0 1 0 6.800 0 3.400 2.600 0 1 0-6.800 0Z"/></svg>`;
const COL = { corona: '#3B8F2B', blue: '#1F66B5', red: '#C2263A', bacillus: '#6A33B8', slime: '#B5661A', boss: '#A81D3C', good: '#1F66B5' };
/* what killed it: the words of the germ */
const BY = {
  soap: ['Oh no, soap! My coat is falling apart!', 'Twenty seconds of soap? I am finished!', 'Bubbles! I hate bubbles!', 'So slippery… goodbye!'],
  gel: ['Hand gel! It stings!', 'Sixty percent alcohol? Too strong!', 'Aaah, I am drying out!'],
  vaccine: ['OMG, the vaccine! This body knows my face!', 'They were waiting for me. With antibodies!', 'Vaccinated? You could have told me!'],
  vitc: ['OMG, vitamin C! The white cells are wide awake!', 'Oranges every day? No wonder the guards caught me!', 'Vitamin C for the guards? Unfair!'],
  cell: ['A white cell ate me. How rude!', 'The body police! Run!', 'I am just a snack to you!'],
  antibiotic: ['An antibiotic! My walls are breaking!', 'The doctor chose the right medicine. Ouch!'],
  brush: ['Brushed away… again!', 'Two whole minutes? Who has the time?'],
  hands: ['You washed your hands? I had a plan!', 'Clean hands! My worst enemy!', 'Oh snap!', 'I only wanted to say hello!'],
  mask: ['A mask! I cannot get in!', 'Stuck in the cloth. How embarrassing!'], heat: ['Too hot! I am cooked!'], water: ['Washed away! Glug, glug…'], sleep: ['Nine hours of sleep? The guards are too strong!', 'I waited all night, and nobody stayed up late!'], air: ['Fresh air! I am blown away!', 'Who opened the window?!'],
  horse: ['Beaten by a horse?!']
};
const VOICE = { corona: [1.75, 1.18], blue: [2, 1.32], red: [1.2, 1.12], bacillus: [.7, 1.02], slime: [.42, .86], boss: [.05, .82], good: [1.5, 1] };
let last = 0, lastB = 0, vs = null; const recent = [];
const fresh = l => { const f = l.filter(x => !recent.includes(x)), s = U.pick(f.length ? f : l); recent.push(s); if (recent.length > 9) recent.shift(); return s; };
const gx = MBG.gx = {
  G, BY, COL,
  /** ids that fit: { type, part, kind } */
  list: (o = {}) => Object.keys(G).filter(k => (!o.type || G[k].type === o.type) && (!o.part || [].concat(o.part).includes(G[k].part)) && (!o.kind || G[k].kind === o.kind)),
  /** A named germ for every model kind in this game, different from level to level. */
  cast(kinds, rng = Math.random, from) { const used = new Set(), o = {}; kinds.forEach(k => { const all = (from || Object.keys(G)).filter(i => i !== 'mutans' || from), l = all.filter(i => G[i].kind === k && !used.has(i)), id = U.pick(l.length ? l : all.filter(i => !used.has(i)), rng); used.add(id); o[k] = id; }); return o; },
  line(who, by) { const g = G[who], own = g ? g.mine : []; if (by === 'vaccine' && g && !g.vax) by = 'vitc'; if ((by === 'mask' || by === 'air') && g && !g.air) by = 'hands'; if (by === 'antibiotic' && g && g.type === 'virus') return 'Ha! Antibiotics do not work on viruses!'; const l = BY[by] || BY.hands; return fresh(own.length && Math.random() < .5 ? own : by === 'gel' && who === 'noro' ? own : l); },
  /** Speaks in the voice of that germ. Returns false when it must stay quiet (sound off, already talking). */
  say(kind, text) { const s = MBG.state.settings; if (!s.sound || s.voice === false || MBG.adActive || !window.speechSynthesis) return false; const now = performance.now(); if (now - last < 1700 || speechSynthesis.speaking) return false; try { const u = new SpeechSynthesisUtterance(text), [p, r] = VOICE[kind] || VOICE.corona; u.pitch = p; u.rate = r; u.volume = .9; u.lang = 'en-US'; vs = vs && vs.length ? vs : speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (vs.length) u.voice = vs[(kind.charCodeAt(0) + kind.length) % Math.min(vs.length, 6)]; speechSynthesis.speak(u); last = now; return true; } catch (e) { return false; } },
  /** The learning bar under a game: body picture, facts and what a germ says. It has its own space, so it never covers the game. */
  bar(box, body = true) {
    if (box._gx) return box._gx; const el = U.h(`<div class="gx-bar ${body ? '' : 'nobody'}">${body ? `<div class="gx-me">${BODY}<span class="sr"></span></div>` : ''}<div class="gx-info"></div><div class="gx-say"></div></div>`), info = el.querySelector('.gx-info'), talk = el.querySelector('.gx-say'); box.after(el); if (box.clientWidth) dispatchEvent(new Event('resize'));
    let idle = '', until = 0, from = 0, kind = '', t1 = 0, t2 = 0, wait = 0; const put = (h, k, c) => { info.className = 'gx-info in' + (k === 'warn' ? ' warn' : ''); info.style.setProperty('--c', c || '#3A4252'); info.innerHTML = h; };
    return box._gx = { el, me: el.querySelector('.gx-me'),
      /** k: card, warn or note. A warning waits until a new card had a moment to be read. */
      show(h, k = 'note', ms = 4000, c = '') { const now = performance.now(); clearTimeout(wait); if (kind === 'card' && now < until && k !== 'card' && now - from < 2000) { wait = setTimeout(() => this.show(h, k, ms, c), 2000 - (now - from)); return; } kind = k; from = now; until = now + ms; put(h, k, c); el.classList.add('busy'); clearTimeout(t1); t1 = setTimeout(() => { kind = ''; el.classList.remove('busy'); put(idle, ''); }, ms); },
      idle(h) { idle = h; if (!kind) put(h, ''); },
      say(h, c) { talk.style.setProperty('--c', c); talk.innerHTML = h; el.classList.add('talk'); clearTimeout(t2); t2 = setTimeout(() => el.classList.remove('talk'), 2600); }
    };
  },
  /** Puts a game's own hint line into the bar, so it does not cover the game. */
  hint(box, el) { const b = gx.bar(box, false), info = b.el.querySelector('.gx-info'); info.replaceChildren(el); info.style.setProperty('--c', '#E3263A'); b.idle = b.show = () => {}; return el; },
  /** What a germ says, written in the bar. */
  bubble(box, pos, text, who, kind) { if (!box.isConnected) return; const now = performance.now(); if (now - lastB < 420) return; lastB = now; const g = G[who]; gx.bar(box).say(`${g ? `<b>${U.esc(g.nick)}</b>` : ''}${U.esc(text)}`, COL[kind] || '#B21F33'); },
  /** A germ dies: last words, voice and bubble. by = what stopped it. */
  die(box, kind, by = 'hands', pos, o = {}) { const who = o.who, S = MBG.state; if (who) { S.germs = S.germs || {}; S.germs[who] = (S.germs[who] || 0) + 1; } const now = performance.now(), quiet = now - lastB < 1500 && !o.loud; if (!quiet) { const t = o.text || gx.line(who, by); gx.bubble(box, pos, t, who, kind); if (!gx.say(kind, t) && MBG.w3) MBG.w3.voice(kind, 'die', .8); } else if (MBG.w3) MBG.w3.voice(kind, 'die', .7); },
  /** The card that introduces a germ. */
  card(box, who, ms = 5200) { const g = G[who]; if (!g || !box.isConnected) return; gx.bar(box).show(`<h4>${U.esc(g.name)}<small>${g.type}</small></h4><div><b>From</b> ${U.esc(g.from)}. <b>Attacks</b> ${U.esc(g.attacks)}. <b>Stop it:</b> ${U.esc(g.stop)}.</div>`, 'card', ms, COL[g.kind]); },
  NEAR, VIRUS, PART, POWER, power: L => POWER[((L || 1) - 1) % POWER.length],
  /** Everything a germ game needs: names for its models, an intro card for each new germ, the body picture and the last words.
      kinds: the models in the game. o.from: which germs may play. o.power: false when the game has its own weapons. */
  crew(box, ctx, kinds, o = {}) {
    const L = ctx.level || 1, rng = U.rng(L * 7919 + 11), names = gx.cast(kinds, rng, o.from || NEAR), P = gx.power(ctx.inRoom ? 1 : L), sick = {}, met = new Set(), hits = {}, bar = gx.bar(box, o.body !== false), me = bar.me; let cardAt = -9e9, warnT = 0, worst = null;
    const rest = () => { const w = [...met].pop(); bar.idle(w ? `<h4>${U.esc(G[w].nick)}</h4><div><b>Stop it:</b> ${U.esc(G[w].stop)}.</div>` : o.power === false ? '<h4>Know your germs</h4><div>Every new germ is explained here.</div>' : `<h4>${P[1]}</h4><div>${P[2]}.</div>`); }, C = {
      names, power: P, sick, met, who: k => names[k],
      /** Card for a germ the first time it shows up. */
      meet(k) { const w = names[k], now = performance.now(); if (!w || met.has(w) || now - cardAt < 6500) return; met.add(w); cardAt = now; rest(); gx.card(box, w); },
      /** A short note from the game itself. */
      note(h, ms = 4000) { bar.show(`<div>${h}</div>`, 'note', ms); },
      intro() { if (o.power === false) return; cardAt = performance.now() - 2200; bar.show(`<h4>${P[1]}<small>your power in this level</small></h4><div>${P[2]}.</div>`, 'card', 4000, '#2D9C84'); },
      die(k, pos, by, opt) { const w = names[k]; if (w) met.add(w); gx.die(box, k, by || P[0], pos, { who: w, ...opt }); },
      /** A germ got through: its organ lights up and a short note says what it does there. */
      hit(k) { const w = names[k], g = G[w]; if (!g) return null; met.add(w); sick[g.part] = (sick[g.part] || 0) + 1; hits[w] = (hits[w] || 0) + 1; worst = !worst || hits[w] >= hits[worst] ? w : worst; if (me) { const q = me.querySelector(`[data-p="${g.part}"]`); if (q) q.classList.add('on'); me.lastElementChild.textContent = PART[g.part]; } const now = performance.now(); if (now - warnT > 1500) { warnT = now; bar.show(`<h4>${U.esc(g.nick)}: ${PART[g.part].toLowerCase()}</h4><div>${U.esc(g.hurt)}. It attacks ${U.esc(g.attacks)}.</div>`, 'warn', 2800, '#FF4256'); } return g.part; },
      /** Medicine, rest or a white cell: the last sick part gets well again. */
      heal(all) { const k = Object.keys(sick); (all ? k : k.slice(-1)).forEach(p => { delete sick[p]; if (me) { const q = me.querySelector(`[data-p="${p}"]`); if (q) q.classList.remove('on'); } }); if (me) me.lastElementChild.textContent = PART[Object.keys(sick).pop()] || ''; },
      stat: () => ['Germs you met', [...met].map(w => G[w].nick).slice(0, 4).join(', ') || 'none'], fact: () => { const w = worst || [...met].pop(); return w ? gx.fact(w) : ''; }
    }; rest(); return C;
  },
  fact(who) { const g = G[who]; return g ? `${g.name} is a ${g.type === 'bacteria' ? 'kind of bacteria' : g.type} that comes from ${g.from}. It attacks ${g.attacks}. What stops it: ${g.stop}.` : ''; },
  touched(who) { const g = G[who]; return g ? `${g.nick} attacks ${g.attacks}` : ''; }
};
if (window.speechSynthesis) { try { speechSynthesis.getVoices(); } catch (e) {} }
})();
