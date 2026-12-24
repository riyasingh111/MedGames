/* Pet Care: look after a pet for one day. Keep food, water, clean, fun and sleep up, and choose safe food. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('pet-care', `
.pc{width:min(560px,100%);display:grid;gap:12px}
.pc-room{position:relative;border-radius:20px;overflow:hidden;aspect-ratio:1/.68;background:linear-gradient(#FCE2B6 0 66%,#C98F5B 66%);touch-action:none}
.pc-room.night{background:linear-gradient(#26345F 0 66%,#4A3A55 66%)}
.pc-room svg{position:absolute;left:50%;bottom:4%;height:82%;transform:translateX(-50%);overflow:visible}
.pc-win{position:absolute;left:7%;top:9%;width:21%;aspect-ratio:1;border:6px solid #fff;border-radius:12px;background:#8FD3F5}.night .pc-win{background:#141D3F}
.pc-win::before{content:"☀️";position:absolute;inset:0;display:grid;place-items:center;font-size:1.7rem}.night .pc-win::before{content:"🌙"}
.pc-wish{position:absolute;right:6%;top:8%;background:#fff;color:#1B2547;border-radius:16px 16px 4px 16px;padding:7px 13px;font:600 1rem/1.25 var(--font-display);max-width:46%}
.pc-fly{position:absolute;font-size:2rem;pointer-events:none;animation:pcf .8s ease-in both}@keyframes pcf{to{transform:translate(var(--dx),var(--dy)) scale(.5);opacity:.2}}
.pc-pet.hop{animation:pch .4s 2}@keyframes pch{50%{transform:translateY(-14px)}}
.pc-bars{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.pc-bar{display:grid;gap:4px;justify-items:center;font:600 .8rem/1 var(--font-display)}.pc-bar b{font-size:1.2rem}.pc-bar span{width:100%;height:11px;border-radius:6px;background:var(--soft);overflow:hidden}.pc-bar i{display:block;height:100%;background:var(--green);border-radius:6px}.pc-bar.low i{background:#E5323C}.pc-bar.mid i{background:#F5A623}
.pc-acts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.pc-act{border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;min-height:66px;display:grid;justify-items:center;align-content:center;gap:3px;font:600 .8rem/1 var(--font-display);padding:4px 2px}.pc-act i{font-style:normal;font-size:1.6rem;line-height:1}.pc-act:disabled{opacity:.45}
.pc-tray{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;min-height:74px;align-items:center}
@media (prefers-reduced-motion:reduce){.pc-pet.hop,.pc-fly{animation-duration:.01s}}

@media (min-width:761px) and (max-height:900px){.pc-room{aspect-ratio:auto;height:clamp(200px,calc(100dvh - 385px),380px)}}`);
const FOOD = {
  dog: { good: [['🍗', 'Plain cooked chicken'], ['🥕', 'Carrot'], ['🍚', 'Plain rice'], ['🍎', 'Apple slice, no seeds'], ['🦴', 'Dog biscuit']], bad: [['🍫', 'Chocolate', 'Chocolate is poisonous to dogs.'], ['🍇', 'Grapes', 'Grapes can harm a dog’s kidneys.'], ['🧅', 'Onion', 'Onion damages a dog’s blood cells.'], ['🍬', 'Sugar-free gum', 'Xylitol in sugar-free gum is very dangerous for dogs.']] },
  cat: { good: [['🐟', 'Cooked fish'], ['🍗', 'Plain cooked chicken'], ['🥫', 'Cat food'], ['🥚', 'Cooked egg'], ['🎃', 'Plain pumpkin']], bad: [['🧅', 'Onion', 'Onion is toxic to cats.'], ['🍫', 'Chocolate', 'Chocolate is toxic to cats.'], ['🌷', 'Lily', 'Lilies are deadly to cats, even the pollen.'], ['🧄', 'Garlic', 'Garlic harms a cat’s red blood cells.']] },
  bunny: { good: [['🌾', 'Fresh hay'], ['🌿', 'Fresh herbs'], ['🥬', 'Romaine lettuce'], ['🥕', 'A little carrot'], ['🫑', 'Bell pepper']], bad: [['🍫', 'Chocolate', 'Chocolate is toxic to rabbits.'], ['🍞', 'Bread', 'Bread upsets a rabbit’s tummy. Hay is best.'], ['🥑', 'Avocado', 'Avocado is toxic to rabbits.'], ['🍪', 'Cookie', 'Sugary food upsets a rabbit’s gut.']] }
};
const LOOK = { dog: ['#D79A5B', '#F6DDBD', '#8A5426'], cat: ['#9AA5B8', '#EEF1F6', '#5F6B80'], bunny: ['#F1E4DA', '#FFFFFF', '#E7A9B4'] }, NAMES = { dog: ['Biscuit', 'Rocky', 'Honey'], cat: ['Misty', 'Shadow', 'Luna'], bunny: ['Clover', 'Snowy', 'Thumper'] };
function pet(kind, mood, dirt) {
  const [c, l, d] = LOOK[kind], ears = kind === 'dog' ? `<path d="M58 48Q30 44 34 96Q52 104 66 72zM142 48q28-4 24 48q-18 8-32-24z" fill="${d}"/>` : kind === 'cat' ? `<path d="M54 64L52 18 88 42zM146 64l2-46-36 24z" fill="${c}"/><path d="M61 50l-1-18 16 11zM139 50l1-18-16 11z" fill="#F2A9B8"/>` : `<ellipse cx="78" cy="18" rx="13" ry="40" fill="${c}"/><ellipse cx="122" cy="18" rx="13" ry="40" fill="${c}"/><ellipse cx="78" cy="20" rx="6" ry="29" fill="${d}"/><ellipse cx="122" cy="20" rx="6" ry="29" fill="${d}"/>`;
  const eye = mood === 'sleep' ? '<path d="M70 78q8 7 16 0M114 78q8 7 16 0" stroke="#1B2547" stroke-width="4" fill="none" stroke-linecap="round"/>' : `<circle cx="78" cy="77" r="8" fill="#1B2547"/><circle cx="122" cy="77" r="8" fill="#1B2547"/><circle cx="81" cy="74" r="2.700" fill="#fff"/><circle cx="125" cy="74" r="2.700" fill="#fff"/>${mood === 'sad' ? `<path d="M66 64l18-5M134 64l-18-5" stroke="${d}" stroke-width="4" stroke-linecap="round" transform="rotate(0)"/>` : ''}`;
  const mouth = mood === 'happy' ? '<path d="M84 101q16 19 32 0z" fill="#8A2338"/><path d="M92 107q8 10 16 0z" fill="#FF8FA3"/>' : mood === 'sad' ? '<path d="M88 110q12-10 24 0" stroke="#1B2547" stroke-width="4" fill="none" stroke-linecap="round"/>' : '<path d="M88 102q12 9 24 0" stroke="#1B2547" stroke-width="4" fill="none" stroke-linecap="round"/>';
  const tail = kind === 'dog' ? `<path d="M148 176q34-8 28-40" stroke="${c}" stroke-width="15" fill="none" stroke-linecap="round"/>` : kind === 'cat' ? `<path d="M146 182q44 0 32-58" stroke="${c}" stroke-width="12" fill="none" stroke-linecap="round"/>` : `<circle cx="151" cy="180" r="15" fill="#fff"/>`;
  return `<svg class="pc-pet" viewBox="0 -24 200 234" aria-hidden="true">${tail}<ellipse cx="100" cy="164" rx="52" ry="44" fill="${c}"/><ellipse cx="100" cy="172" rx="30" ry="31" fill="${l}"/>${ears}<ellipse cx="100" cy="82" rx="52" ry="46" fill="${c}"/><ellipse cx="100" cy="100" rx="27" ry="20" fill="${l}"/>${eye}<ellipse cx="100" cy="92" rx="7.500" ry="5.500" fill="#1B2547"/>${mouth}<ellipse cx="72" cy="202" rx="18" ry="9" fill="${l}"/><ellipse cx="128" cy="202" rx="18" ry="9" fill="${l}"/>${dirt ? '<g fill="#6B4A2A" opacity=".75"><circle cx="66" cy="158" r="9"/><circle cx="131" cy="150" r="7"/><circle cx="120" cy="186" r="8"/><circle cx="58" cy="92" r="6"/><circle cx="141" cy="66" r="5"/></g>' : ''}</svg>`;
}
MBG.register('pet-care', {
  twists: [['storm', 'A thunderstorm', 'The thunder scares your pet. It needs much more play and sleep today.'], ['heat', 'The hottest day of the year', 'The water bowl is empty all the time. Keep your pet drinking.'], ['party', 'Guests at home', 'Your pet is excited: wishes come twice as often and bring double points.'], ['mud', 'A muddy garden', 'Your pet gets dirty again and again. Keep the soap ready.'], ['sick', 'A sore tummy', 'Your pet can only eat small meals today. Feed it more often.']],
  run(el, ctx) {
    const L = ctx.level || 1, kind = ['dog', 'cat', 'bunny'][(L - 1) % 3], name = NAMES[kind][Math.floor((L - 1) / 3) % 3], DAY = Math.min(80, 42 + L * 3), rate = Math.min(3.4, 1.35 + L * .13), TW = ctx.twist, MUL = { storm: { food: .7, water: .7, clean: .7, fun: 1.8, sleep: 1.6 }, heat: { food: .7, water: 2.2, clean: 1, fun: .7, sleep: .8 }, mud: { food: .75, water: .75, clean: 2.1, fun: .75, sleep: .75 } }[TW] || {};
    const K = [['food', '🥣', 'Food'], ['water', '💧', 'Water'], ['clean', '🧼', 'Clean'], ['fun', '🎾', 'Fun'], ['sleep', '💤', 'Sleep']];
    const v = { food: 62, water: 70, clean: 66, fun: 60, sleep: 78 }; let lives = 3, t = 0, score = 0, over = false, busy = false, wish = null, wishT = 3, granted = 0, avg = 0, samples = 0, mood = '', night = false, badEaten = 0;
    el.innerHTML = `<div class="pc"><div class="hud-row"><span class="pill hearts" id="pcL">❤️❤️❤️</span><span class="pill" id="pcT"></span><span class="pill">${name}</span></div>
      <div class="pc-room" id="pcR"><span class="pc-win"></span><div id="pcP"></div><span class="pc-wish" id="pcW" hidden></span></div>
      <div class="pc-bars">${K.map(k => `<div class="pc-bar" data-k="${k[0]}"><b>${k[1]}</b><span role="meter" aria-label="${k[2]}"><i></i></span></div>`).join('')}</div>
      <div class="pc-tray" id="pcY"><p class="fine">Keep every bar up until bedtime.</p></div>
      <div class="pc-acts">${[['food', '🥣', 'Feed'], ['water', '💧', 'Water'], ['clean', '🧼', 'Wash'], ['fun', '🎾', 'Play'], ['sleep', '🛏️', 'Nap']].map(a => `<button class="pc-act" data-a="${a[0]}"><i>${a[1]}</i>${a[2]}</button>`).join('')}</div></div>`;
    const room = U.$('#pcR', el), tray = U.$('#pcY', el), holder = U.$('#pcP', el);
    const face = force => { const low = Math.min(...Object.values(v)), m = busy === 'sleep' ? 'sleep' : low < 25 ? 'sad' : low > 50 ? 'happy' : 'ok', key = m + (v.clean < 40); if (key !== mood || force) { mood = key; holder.innerHTML = pet(kind, m, v.clean < 40); } };
    const hop = () => { const s = U.$('.pc-pet', el); if (s) { s.classList.remove('hop'); void s.getBoundingClientRect(); s.classList.add('hop'); } };
    const add = (k, n) => { v[k] = U.clamp(v[k] + n, 0, 100); if (wish === k && n > 0) { wish = null; wishT = (5 + Math.random() * 5) * (TW === 'party' ? .35 : 1); granted++; score += TW === 'party' ? 120 : 60; U.$('#pcW', el).hidden = true; ctx.toast(`Wish granted! +${TW === 'party' ? 120 : 60}`, 900); ctx.sfx('coin'); } ctx.score(score); face(); };
    const fly = (e, x, y, dx, dy) => { const s = U.h(`<span class="pc-fly" style="left:${x}%;top:${y}%;--dx:${dx}px;--dy:${dy}px">${e}</span>`); room.appendChild(s); setTimeout(() => s.remove(), 850); };
    const reset = () => { tray.innerHTML = '<p class="fine">Keep every bar up until bedtime.</p>'; };
    const hurt = why => { lives--; U.$('#pcL', el).textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 3 - lives)); ctx.sfx('bad'); if (why) ctx.toast(why, 2600); if (lives > 0) return; over = true; ctx.after(900, () => ctx.revive({ title: `${name} must see the vet!`, text: 'Watch a short ad for a vet visit: one more life and all bars filled up.', button: '▶ Watch ad, visit the vet', yes: () => { lives = 1; over = false; U.$('#pcL', el).textContent = '❤️🤍🤍'; Object.keys(v).forEach(k => { v[k] = Math.max(v[k], 70); }); face(true); }, no: () => ctx.end({ score, title: `${name} went to the vet`, stats: [['Wishes granted', granted]] }) })); };
    const A = {
      food() { const F = FOOD[kind], o = U.shuffle([...U.shuffle(F.good).slice(0, 2), U.pick(F.bad)]); tray.innerHTML = o.map((f, i) => `<button class="pc-act" data-f="${i}" style="width:104px"><i>${f[0]}</i>${f[1]}</button>`).join('');
        U.$$('[data-f]', tray).forEach((b, i) => b.addEventListener('click', () => { if (over) return; reset(); fly(o[i][0], 14, 70, room.clientWidth * .3, -room.clientHeight * .28); if (o[i][2]) { badEaten++; add('food', -6); hurt(o[i][2]); } else { add('food', TW === 'sick' ? 19 : 36); score += 15; hop(); ctx.sfx('pop'); } })); },
      water() { fly('💧', 80, 60, -room.clientWidth * .26, -room.clientHeight * .2); add('water', 45); score += 10; ctx.sfx('pop'); hop(); },
      clean() { let n = 0; tray.innerHTML = '<p class="fine"><b>Rub your pet to wash it!</b></p>'; busy = 'clean'; const end = () => { room.removeEventListener('pointermove', rub); room.removeEventListener('pointerdown', rub); busy = false; reset(); }; let last = 0; const rub = e => { const q = performance.now(); if (q - last < 70 || over) return; last = q; n++; const b = room.getBoundingClientRect(); fly('🫧', (e.clientX - b.left) / b.width * 100 - 4, (e.clientY - b.top) / b.height * 100 - 8, 0, -40); add('clean', 6); if (n % 4 === 0) ctx.sfx('pop'); if (v.clean >= 98) { score += 25; end(); ctx.sfx('good'); } }; room.addEventListener('pointermove', rub); room.addEventListener('pointerdown', rub); ctx.after(4500, () => { if (busy === 'clean') end(); }); },
      fun() { let n = 0; tray.innerHTML = '<button class="cbtn orange" id="pcB">Throw the ball!</button>'; U.$('#pcB', tray).addEventListener('click', () => { if (over) return; n++; fly('🎾', 12, 58, room.clientWidth * .32, -room.clientHeight * .3); add('fun', 15); add('sleep', -2); score += 6; hop(); ctx.sfx('swoosh'); if (n >= 4) reset(); }); },
      sleep() { busy = 'sleep'; night = true; room.classList.add('night'); face(true); tray.innerHTML = '<p class="fine">Shh… nap time.</p>'; ctx.after(3600, () => { busy = false; night = false; room.classList.remove('night'); reset(); face(true); }); }
    };
    U.$$('.pc-acts .pc-act', el).forEach(b => b.addEventListener('click', () => { if (over || busy) return; A[b.dataset.a](); }));
    holder.addEventListener('click', () => { if (!busy && !over) { add('fun', 2); hop(); fly('❤️', 48, 30, 0, -40); } });
    const NEED = { food: 'I’m hungry!', water: 'Water, please!', clean: 'Bath time?', fun: 'Let’s play!', sleep: 'So sleepy…' };
    ctx.tense(() => [lives / 5, ...K.map(([k]) => v[k] / 70)]); ctx.every(200, () => {
      if (over || MBG.adActive) return; t += .2; K.forEach(([k], i) => { v[k] = Math.max(0, v[k] - .2 * rate * [1, 1.1, .8, 1, .7][i] * (MUL[k] || 1) * (busy === 'sleep' ? .4 : 1)); }); if (busy === 'sleep') { add('sleep', 3.4); }
      const low = Object.keys(v).filter(k => v[k] <= 0); if (low.length) { low.forEach(k => { v[k] = 35; }); hurt(`${name} needs more care!`); }
      wishT -= .2; if (!wish && wishT <= 0) { const s = Object.keys(v).sort((a, b) => v[a] - v[b]); wish = Math.random() < .7 ? s[0] : U.pick(s); const w = U.$('#pcW', el); w.textContent = NEED[wish]; w.hidden = false; ctx.sfx('pop'); }
      U.$$('.pc-bar', el).forEach(b => { const x = v[b.dataset.k]; b.classList.toggle('low', x < 25); b.classList.toggle('mid', x >= 25 && x < 50); U.$('i', b).style.width = x + '%'; }); avg += Object.values(v).reduce((a, b) => a + b, 0) / 5; samples++;
      U.$('#pcT', el).textContent = `Bedtime in ${Math.max(0, Math.ceil(DAY - t))}s`; ctx.progress(name); face();
      if (t >= DAY && !over) { over = true; const a = avg / samples; score += Math.round(a * 4) + lives * 60; ctx.score(score); room.classList.add('night'); busy = 'sleep'; face(true); ctx.sfx('win'); ctx.say(`${name} had a wonderful day!`, 'wow'); ctx.after(1200, () => ctx.win({ stars: lives === 3 && a > 62 ? 3 : a > 48 ? 2 : 1, score, stats: [['Happiness', Math.round(a) + '%'], ['Wishes granted', granted], ['Lives left', lives]] })); }
    });
    face(true); if (MBG.debug) MBG.debug.pet = { v, set t(n) { t = n; }, get s() { return { t, DAY, lives, over }; } };
  }
});
})();
