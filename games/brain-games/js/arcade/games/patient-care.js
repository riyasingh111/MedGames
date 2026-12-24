/* Hospital Rush: patients ask for help from their beds. Pick the right item, tap the bed, before the health bar runs out. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('patient-care', `
.hr-ward{width:min(680px,100%);display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:10px}
.hr-bed{position:relative;border:0;border-radius:18px;background:#cfe0e6 center 78%/cover;padding:8px 8px 12px;display:grid;justify-items:center;gap:6px;min-height:172px;color:#1B2547;box-shadow:0 4px 0 var(--edge);overflow:hidden}
.hr-bed .hr-p{height:112px;overflow:hidden;width:100%;display:grid;place-items:start center}.hr-bed .pt-svg{height:180px;width:auto}
.hr-sheet{position:absolute;left:10%;right:10%;top:108px;height:34px;border-radius:12px 12px 6px 6px;height:52px;background:linear-gradient(#fff 0 13px,#dfe6ea 13px 15px,#6FAFBD 15px,#4F92A1);box-shadow:0 -2px 6px rgba(20,40,60,.25),0 6px 10px rgba(20,40,60,.25)}
.hr-need{position:absolute;right:6px;top:6px;width:46px;height:46px;border-radius:50% 50% 50% 8px;background:#fff;display:grid;place-items:center;font-size:1.55rem;box-shadow:0 2px 0 rgba(0,0,0,.2)}
.hr-bar{position:absolute;left:10px;right:10px;bottom:9px;height:12px;border-radius:7px;background:rgba(20,30,60,.2);overflow:hidden}.hr-bar i{display:block;height:100%;width:100%;background:var(--green);transform-origin:left}
.hr-bed.mid .hr-bar i{background:#F5A623}.hr-bed.low .hr-bar i{background:#E5323C}.hr-bed.low .hr-need{animation:hrb .5s infinite alternate}@keyframes hrb{to{transform:scale(1.14)}}
.hr-bed.happy{outline:4px solid var(--green)}.hr-bed.sad{outline:4px solid #E5323C}
.hr-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:8px;width:min(680px,100%);position:sticky;bottom:0;background:var(--card-2);padding:6px 0}
.hr-item{border:2px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);padding:7px 2px;display:grid;justify-items:center;gap:2px;font:600 .78rem/1.1 var(--font-display);min-height:68px;align-content:center}.hr-item i{font-style:normal;font-size:1.6rem;line-height:1}
.hr-item.on{border-color:var(--mi-blue-ui);background:var(--sel);transform:translateY(-3px)}
@media (max-width:560px){.hr-ward{grid-template-columns:repeat(var(--m),minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){.hr-bed.low .hr-need{animation:none}}
`);
const ITEMS = [['💧', 'Water', 'thirsty'], ['💊', 'Medicine', 'medicine time'], ['🌡️', 'Check temp', 'feeling hot'], ['🩹', 'Bandage', 'a small wound'], ['🍲', 'Meal', 'hungry'], ['🛏️', 'Blanket', 'feeling cold'], ['🩸', 'Blood test', 'needs a test'], ['🫁', 'Oxygen', 'short of breath']];
const SIGNS = ['😓', '⏰', '🥵', '🤕', '😋', '🥶', '🧪', '😮‍💨'];
MBG.css('patient-care-x', '.hr-bed.sos{outline:4px solid #E3263A;outline-offset:-4px}.hr-bed.dim .hr-need{animation:hrDim 3s forwards}@keyframes hrDim{0%,70%{opacity:1}100%{opacity:0}}');
MBG.register('patient-care', {
  twists: [['night', 'Night shift', 'The signs above the beds fade after a moment. Remember what each patient needs.'], ['bus', 'A bus accident', 'All beds fill up at once, and every patient needs two kinds of care. They can wait a little longer.'], ['sos', 'Emergencies', 'Patients in red beds get weak twice as fast. Help them first: they bring triple points.'], ['care', 'No mistakes', 'Every wrong item costs a heart today. Patients wait longer, so look twice.'], ['trolley', 'The mixed-up trolley', 'The items on the trolley change places every few seconds. Read before you tap.']],
  run(el, ctx) {
    const L = ctx.level || 1, beds = L < 3 ? 2 : L < 6 ? 3 : L < 12 ? 4 : 6, kinds = Math.min(8, 3 + Math.floor(L / 2)), goal = Math.round(Math.min(34, 5 + L * 2) * (ctx.twist === 'bus' ? .7 : 1)), TW = ctx.twist, drain = Math.min(.17, .062 + L * .0055) * (['bus', 'care', 'sos'].includes(TW) ? .7 : 1), signs = L >= 4;
    let lives = 3, score = 0, healed = 0, combo = 0, sel = -1, over = false, lost = 0, misses = 0; const B = U.range(beds).map(() => ({ hp: 0, wait: 0, need: -1, look: 0, steps: 0 }));
    el.innerHTML = `<div class="hud-row"><span class="pill hearts" id="hrL">❤️❤️❤️</span><span class="pill" id="hrG"></span><span class="pill" id="hrC"></span></div>
      <div class="hr-ward" style="--n:${Math.min(beds, 3)};--m:2">${B.map((_, i) => `<button class="hr-bed" data-b="${i}" style="background-image:url(${MBG.art.cover('_bg_bed')})"></button>`).join('')}</div>
      <div class="hr-items" role="group" aria-label="Care items">${ITEMS.slice(0, kinds).map((x, i) => `<button class="hr-item" data-i="${i}" aria-label="${x[1]}"><i>${x[0]}</i>${x[1]}</button>`).join('')}</div>
      <p class="fine">${signs ? 'Read the face: ' + ITEMS.slice(0, kinds).map((x, i) => `${SIGNS[i]} ${x[2]}`).join(', ') : 'Pick an item, then tap the patient who needs it.'}</p>`;
    const beds$ = U.$$('.hr-bed', el), items$ = U.$$('.hr-item', el);
    const hud = () => { U.$('#hrL', el).textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 3 - lives)); U.$('#hrG', el).textContent = `Healed ${healed}/${goal}`; U.$('#hrC', el).textContent = combo > 1 ? `Streak ×${combo}` : `Level ${L}`; ctx.progress(`${healed}/${goal} healed`); };
    function admit(i) { const b = B[i]; b.hp = 1; b.look = Math.floor(Math.random() * MBG.personLooks); b.need = Math.floor(Math.random() * kinds); b.steps = TW === 'bus' || L >= 7 && Math.random() < .35 ? 2 : 1; b.sos = TW === 'sos' && Math.random() < .4; paint(i); }
    function paint(i, cls = '') {
      const b = B[i], e = beds$[i]; e.className = 'hr-bed ' + cls + (b.need >= 0 ? (b.sos ? ' sos' : '') + (TW === 'night' ? ' dim' : '') : '');
      if (b.need < 0 && !cls) { e.innerHTML = '<span class="hr-p"></span><span class="hr-sheet"></span>'; e.setAttribute('aria-label', `Bed ${i + 1}: empty`); return; }
      e.innerHTML = `<span class="hr-p">${MBG.person({ look: b.look, mood: cls === 'happy' ? 'ok' : cls === 'sad' ? 'out' : 'sick' })}</span><span class="hr-sheet"></span>${b.need >= 0 ? `<span class="hr-need">${signs ? SIGNS[b.need] : ITEMS[b.need][0]}</span><span class="hr-bar"><i></i></span>` : ''}`; e.setAttribute('aria-label', b.need >= 0 ? `Bed ${i + 1}: patient is ${ITEMS[b.need][2]}` : `Bed ${i + 1}`);
    }
    function lose(i) { lives--; lost++; combo = 0; ctx.sfx('bad'); B[i].need = -1; B[i].wait = 1.4; paint(i, 'sad'); hud(); ctx.after(900, () => { if (B[i].need < 0) paint(i); });
      if (lives > 0) { ctx.oops(); return; } over = true;
      ctx.after(700, () => ctx.revive({ title: 'Too many emergencies!', text: 'Watch a short ad to get one more life and keep the ward open.', yes: () => { lives = 1; over = false; B.forEach(b => { if (b.need >= 0) b.hp = 1; }); hud(); }, no: () => ctx.end({ score, title: 'The ward is closed', stats: [['Healed', `${healed}/${goal}`], ['Moved to ICU', lost]] }) })); }
    items$.forEach((b, i) => b.addEventListener('click', () => { sel = i; items$.forEach(x => x.classList.toggle('on', x === b)); ctx.sfx('click'); }));
    ctx.on(window, 'keydown', e => { const n = +e.key; if (n >= 1 && n <= kinds) items$[n - 1].click(); });
    beds$.forEach((e, i) => e.addEventListener('click', () => {
      const b = B[i]; if (over || b.need < 0) return; if (sel < 0) { ctx.toast('Pick an item first'); return; }
      if (sel !== b.need) { b.hp -= .25; misses++; combo = 0; ctx.sfx('bad'); e.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200); ctx.toast(`This patient is ${ITEMS[b.need][2]}`); if (TW === 'care') return lose(i); if (TW === 'night') paint(i); hud(); return; }
      if (--b.steps > 0) { let n; do n = Math.floor(Math.random() * kinds); while (n === b.need); b.need = n; b.hp = Math.min(1, b.hp + .45); score += 20; ctx.sfx('pop'); paint(i); ctx.score(score); return; }
      combo++; healed++; score += (b.sos ? 90 : 30) + Math.round(b.hp * 30) + Math.min(50, combo * 5); ctx.score(score); ctx.sfx('merge', Math.min(8, combo)); b.need = -1; b.wait = Math.max(.35, 1.3 - L * .05); paint(i, 'happy'); ctx.after(500, () => { if (B[i].need < 0) paint(i); }); if (combo % 8 === 0) ctx.cheer(); hud();
      if (healed >= goal) { over = true; score += lives * 100; ctx.score(score); ctx.sfx('win'); ctx.say('Everyone is feeling better!', 'wow'); ctx.after(800, () => ctx.win({ stars: lost === 0 && misses < 3 ? 3 : lost < 2 ? 2 : 1, score, stats: [['Patients healed', healed], ['Lives left', lives], ['Wrong items', misses]] })); }
    }));
    ctx.tense(() => [...B.filter(b => b.need >= 0).map(b => b.hp)]); ctx.loop(dt => { if (over || MBG.adActive) return true; B.forEach((b, i) => { if (b.need < 0) { b.wait -= dt; if (b.wait <= 0) admit(i); return; } b.hp -= dt * drain * (b.sos ? 2 : 1) * (.85 + (i % 3) * .15); const e = beds$[i], bar = e.querySelector('.hr-bar i'); if (bar) bar.style.transform = `scaleX(${Math.max(0, b.hp)})`; e.classList.toggle('mid', b.hp < .6 && b.hp >= .3); e.classList.toggle('low', b.hp < .3); if (b.hp <= 0 && !over) lose(i); }); return true; });
    B.forEach((b, i) => { b.wait = TW === 'bus' ? .3 : i * .9 + .2; paint(i); }); if (TW === 'trolley') ctx.every(6500, () => { if (over) return; U.shuffle(U.range(kinds)).forEach((o, i) => { items$[i].style.order = o; }); ctx.sfx('swoosh'); }); hud();
    if (MBG.debug) MBG.debug.ward = { B, get s() { return { lives, healed, goal, over }; } };
  }
});
})();
