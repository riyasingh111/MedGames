/* Save the Patient: you are the hero on call. One emergency, two choices, a few seconds.
   General first-aid education, based on widely taught first-aid basics. Medindia: please have a doctor review CASES before launch. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('what-would-you-do', `
.ww{width:min(720px,100%);display:grid;gap:11px}
.ww-scene{position:relative;border-radius:18px;height:clamp(210px,38vh,330px);overflow:hidden;background:#BFD8F5;isolation:isolate}
.ww-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 80%;transition:filter .4s}.ww-scene.bad .ww-bg{filter:grayscale(.9) brightness(.75)}
.ww-pt{position:absolute;left:50%;bottom:-4%;height:82%;transform:translateX(-50%);animation:wwin .45s cubic-bezier(.2,1.3,.5,1)}.ww-pt svg{height:100%;width:auto;display:block}@keyframes wwin{from{transform:translate(-50%,40%)}}
.ww-pt.hurt{animation:wwin .45s,wwsh .5s .5s infinite}@keyframes wwsh{25%{transform:translateX(calc(-50% - 2px)) rotate(-.6deg)}75%{transform:translateX(calc(-50% + 2px)) rotate(.6deg)}}
.ww-pt.down{height:74%;bottom:-26%;left:52%;transform:translateX(-50%) rotate(-82deg);transform-origin:50% 60%;animation:none}
.ww-pt.ok{animation:wwj .5s 3 alternate}@keyframes wwj{to{transform:translate(-50%,-7%)}}
.ww-call{position:absolute;left:10px;top:10px;right:10px;display:grid;grid-template-columns:46px minmax(0,1fr) 46px;gap:9px;align-items:center;background:rgba(10,18,56,.84);color:#fff;border-radius:14px;padding:7px 9px;z-index:2;text-align:left}
.ww-call .face{width:46px;height:46px}.ww-call b{display:block;font:700 .82rem/1 var(--font-display);color:#FFD97A;margin-bottom:3px}.ww-call p{font:600 clamp(.98rem,.9rem + .5vw,1.18rem)/1.22 var(--font-display);margin:0;color:#fff}
.ww-ring{width:46px;height:46px;position:relative;display:grid;place-items:center;font:800 1.05rem/1 var(--font-display)}.ww-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}.ww-ring circle{fill:none;stroke-width:5;stroke:rgba(255,255,255,.18)}.ww-ring .r{stroke:#4ADE80;stroke-dasharray:119.4;stroke-linecap:round}
.ww-item{position:absolute;right:5%;bottom:9%;width:clamp(58px,17%,92px);aspect-ratio:1;border-radius:18px;background:rgba(255,255,255,.93);display:grid;place-items:center;box-shadow:0 6px 0 rgba(10,18,56,.25)}.ww-item .ic{width:72%;height:72%}
.ww-mon{position:absolute;left:12px;bottom:12px;background:#0B1B18;border:3px solid #22335F;border-radius:12px;padding:5px 8px;width:clamp(96px,24%,140px)}.ww-mon svg{height:36px;width:100%;display:block}.ww-mon polyline{fill:none;stroke:#4ADE80;stroke-width:3;stroke-dasharray:240;animation:wwb 1.3s linear infinite}@keyframes wwb{from{stroke-dashoffset:240}}.ww-scene.bad .ww-mon polyline{stroke:#FF6B72;animation:none}
.ww-stamp{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%) rotate(-7deg);font:800 clamp(1.7rem,6vw,2.7rem)/1 var(--font-display);border:5px solid;border-radius:14px;padding:9px 18px;background:rgba(255,255,255,.95);animation:wwst .3s cubic-bezier(.2,1.6,.5,1);white-space:nowrap;z-index:3}.ww-stamp.y{color:#14824A}.ww-stamp.n{color:#C81B30}@keyframes wwst{from{transform:translate(-50%,-50%) rotate(-7deg) scale(2.4);opacity:0}}
.ww-amb{position:absolute;bottom:-3%;left:-45%;width:36%;animation:wwa 2.2s .35s ease-in-out forwards;z-index:3}@keyframes wwa{to{left:112%}}
.ww-hud{display:flex;justify-content:space-between;align-items:center;gap:8px}.ww-hud .h{display:flex;gap:2px}.ww-hud .ic{width:24px;height:24px}.ww-hud .off{opacity:.25;filter:grayscale(1)}.ww-q{display:flex;gap:5px}.ww-q i{width:13px;height:13px;border-radius:50%;background:var(--line)}.ww-q i.y{background:#1F9D5B}.ww-q i.n{background:#E0262D}.ww-q i.c{outline:3px solid #FFC53D}
.ww-two{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.ww-c{border:2.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:16px;padding:13px 12px;font:700 1.05rem/1.28 var(--font-display);min-height:92px;display:grid;grid-template-columns:36px minmax(0,1fr);gap:10px;align-items:center;text-align:left}.ww-c>span:first-child{width:36px;height:36px;border-radius:11px;background:#23409E;color:#fff;display:grid;place-items:center;font-weight:800}.ww-c:not(:disabled):hover{border-color:#23409E}
.ww-c.right{border-color:#1F9D5B;background:var(--ok-bg)}.ww-c.right>span:first-child{background:#1F9D5B}.ww-c.wrong{border-color:var(--bad);background:var(--no-bg)}.ww-c.wrong>span:first-child{background:#E0262D}
.ww-out{background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:13px 16px;display:grid;gap:9px;justify-items:center;text-align:center}
.ww-out b{font:800 1.2rem/1.2 var(--font-display)}.ww-out.ok b{color:var(--good)}.ww-out.no b{color:var(--bad)}
@media (max-width:480px){.ww-c{grid-template-columns:1fr;justify-items:start;font-size:1rem;gap:7px;padding:11px;align-content:start}.ww-scene{height:clamp(270px,45vh,350px)}.ww-pt{height:67%}.ww-pt.down{height:62%}}
@media (prefers-reduced-motion:reduce){.ww-pt,.ww-mon polyline{animation:none!important}}`);
/* [picture, situation, right choice, wrong choice, why, patient mood, extra] */
const CASES = [
  ['🍽️', 'A man at dinner grabs his throat. He cannot talk, cough or breathe.', 'Give back blows and belly thrusts', 'Give him water to drink', 'He is choking. Water cannot pass a blocked airway. Clear it with firm back blows and abdominal thrusts, and call for help.', 'hurt'],
  ['🏬', 'A woman collapses. She does not respond and is not breathing.', 'Call an ambulance and start chest compressions', 'Wait to see if she wakes up', 'Her heart may have stopped. Push hard and fast in the center of the chest until help arrives.', 'out'],
  ['💼', 'A man has crushing chest pain that spreads to his left arm.', 'Call an ambulance right away', 'Let him sleep it off', 'These are warning signs of a heart attack. Every minute matters.', 'hurt'],
  ['🗣️', 'Grandma’s face droops on one side and her speech is slurred.', 'Call an ambulance and note the time', 'Give her tea and wait an hour', 'Face, arm or speech trouble can mean a stroke. Some treatments only work in the first hours.', 'sick'],
  ['🔪', 'Blood is pouring from a deep cut on the arm.', 'Press firmly with a clean cloth', 'Rinse it again and again under the tap', 'Firm, steady pressure is the first step to stop heavy bleeding. Call for help if it does not slow down.', 'hurt', 'cut'],
  ['🍳', 'Hot oil splashes on a hand. The skin is red.', 'Cool it under running water', 'Spread butter on it', 'Cool, running water for 10 to 20 minutes helps. Butter traps heat and can carry germs.', 'hurt', 'burn'],
  ['👃', 'A child has a nosebleed.', 'Lean forward and pinch the nose', 'Tilt the head far back', 'Leaning back makes blood run down the throat. Lean forward and pinch the soft part for about 10 minutes.', 'hurt', 'nose'],
  ['🥜', 'After eating peanuts, a girl’s lips swell and she wheezes.', 'Use her epinephrine pen, call an ambulance', 'Give her a glass of milk', 'This is anaphylaxis, a severe allergic reaction. Epinephrine is the first treatment.', 'sick', 'rash'],
  ['⚡', 'A person is shaking on the floor with a seizure.', 'Move things away and time it', 'Put a spoon in the mouth', 'Nothing should go in the mouth. Protect the head and call an ambulance if it lasts over 5 minutes.', 'out'],
  ['🌞', 'A runner on a hot day is confused, and the skin is very hot.', 'Call an ambulance and cool the body fast', 'Ask the runner to walk it off', 'Confusion in the heat means heat stroke. Cool with water and ice packs while help is on the way.', 'sick', 'fever'],
  ['🐍', 'A hiker is bitten on the leg by a snake.', 'Keep still and call for help', 'Cut the bite and suck out the venom', 'Cutting and sucking cause more harm. Keep the person calm and still, and get medical help fast.', 'hurt', 'cut'],
  ['🧴', 'A toddler drank some cleaning liquid.', 'Call poison control or an ambulance now', 'Make the child throw up', 'Some liquids burn again on the way up. In the US, Poison Help is 1-800-222-1222.', 'sick'],
  ['🔌', 'A man is stuck to a live electric wire.', 'Turn off the power first', 'Pull him off with your hands', 'Electricity can pass through him to you. Switch off the power, then help.', 'hurt'],
  ['🏊', 'Someone is struggling in deep water. You are not a trained rescuer.', 'Throw a float and call for help', 'Jump in after them', 'A panicking swimmer can pull you under. Reach or throw, don’t go.', 'sick'],
  ['🥴', 'Your friend with diabetes is awake, shaky and sweaty.', 'Give fruit juice or sugar', 'Tell them to skip food and rest', 'These are signs of low blood sugar. Fast sugar can help within minutes if the person is awake and can swallow.', 'sick'],
  ['🚗', 'After a car crash, a driver says his neck hurts.', 'Keep him still and call an ambulance', 'Help him out for a walk', 'Moving someone with a neck injury can harm the spine. Move him only if there is danger, such as fire.', 'hurt'],
  ['💨', 'Your classmate has asthma and cannot catch her breath.', 'Sit her upright with her inhaler', 'Lay her flat on her back', 'Sitting up makes breathing easier. Call an ambulance if the inhaler does not help.', 'sick'],
  ['🐝', 'A bee stinger is stuck in the skin.', 'Scrape it out quickly', 'Leave it in for a day', 'The stinger keeps releasing venom. Remove it fast, then use a wrapped cold pack.', 'hurt', 'rash'],
  ['🩸', 'A piece of glass is stuck deep in a leg.', 'Leave it in and press around it', 'Pull it out fast', 'The object may be slowing the bleeding. Press on both sides of it and get help.', 'hurt', 'cut'],
  ['🍼', 'A baby is choking and cannot cry.', 'Five back blows, then five chest thrusts', 'Sweep a finger blindly in the mouth', 'A blind finger sweep can push the object deeper. For babies, use back blows and chest thrusts.', 'sick'],
  ['🥶', 'A man was lost in the snow. He is shivering and very cold.', 'Dry clothes, blankets, warm slowly', 'Rub his arms hard with snow', 'Rubbing can damage cold skin. Warm the person gently and call for help.', 'sick'],
  ['👁️', 'Bleach splashes in someone’s eye.', 'Rinse with clean water for 15 minutes or more', 'Rub the eye well', 'Rubbing spreads the chemical. Rinse at once and keep rinsing, then get medical help.', 'hurt'],
  ['🦷', 'A teen’s adult tooth is knocked out in a game.', 'Keep it in milk and see a dentist fast', 'Scrub it with soap and wrap it dry', 'A tooth kept moist may be saved. Hold it by the crown, not the root.', 'hurt'],
  ['😵', 'Your friend feels faint and turns pale.', 'Lie down and raise the legs', 'Stand up and walk fast', 'Lying down helps blood reach the brain. Get help if they do not recover quickly.', 'sick'],
  ['🦴', 'A skateboarder’s arm is bent in an odd way.', 'Keep it still and get medical care', 'Pull it straight yourself', 'Straightening a broken bone can hurt nerves and blood vessels.', 'hurt'],
  ['🛌', 'A person is unconscious but breathing normally.', 'Roll them onto their side', 'Give them coffee', 'The recovery position keeps the airway open. Never give drinks to someone who is not awake.', 'out'],
  ['🌡️', 'A one-month-old baby has a fever of 100.4 °F (38 °C).', 'Call the doctor right away', 'Wait three days', 'Fever in a baby under three months always needs quick medical advice.', 'sick', 'fever'],
  ['🐕', 'A stray dog bites a boy and breaks the skin.', 'Wash with soap and see a doctor', 'Just cover it and forget it', 'Wash for 15 minutes. A doctor decides about rabies and tetanus shots.', 'hurt', 'cut'],
  ['💊', 'Dad took his blood pressure pill twice by mistake.', 'Call the doctor or poison control', 'Give him another medicine to balance it', 'Never fix a double dose by guessing. Ask an expert at once.', 'sick'],
  ['🔥', 'A shirt catches fire.', 'Stop, drop and roll', 'Run for help', 'Running feeds the flames with air. Stop, drop to the ground and roll.', 'hurt', 'burn'],
  ['🚿', 'You smell gas and a person feels dizzy at home.', 'Go outside to fresh air, then call', 'Switch on the lights to look around', 'A spark can light the gas. Get everyone out first, then call from outside.', 'sick'],
  ['🤢', 'A child has been vomiting and is very thirsty.', 'Give small sips of ORS', 'Give a big glass of cola', 'Small sips of oral rehydration solution are easier to keep down and replace salts.', 'sick'],
  ['🦵', 'After a long flight, one calf is swollen, warm and painful.', 'See a doctor today', 'Massage it hard', 'It could be a blood clot. Rubbing may move it.', 'hurt', 'swell'],
  ['🏃', 'A player twists an ankle. It swells up.', 'Rest and use a wrapped cold pack', 'Keep playing on it', 'Playing on can turn a small sprain into a big one.', 'hurt', 'swell'],
  ['🧠', 'A boy hit his head an hour ago. Now he keeps vomiting.', 'Go to the emergency room', 'Let him sleep until morning', 'Repeated vomiting after a head injury is a danger sign.', 'sick'],
  ['❤️‍🩹', 'An AED is on the wall. A man’s heart has stopped.', 'Turn it on and follow the voice', 'Wait for a doctor to use it', 'An AED talks you through each step. It only shocks if a shock is needed.', 'out'],
  ['💬', 'A friend says life is not worth living.', 'Stay, listen and get help now', 'Change the subject', 'Take it seriously and stay with them. In the US, call or text 988 at any time.', 'sick'],
  ['🌶️', 'Chili pepper juice burns someone’s hands.', 'Wash with soap and water', 'Rub the eyes to clear tears', 'Chili oil spreads by touch. Wash it off and keep hands away from the eyes.', 'hurt', 'burn'],
  ['🕯️', 'The room fills with smoke. A person is coughing.', 'Crawl low and get out', 'Hide in a closet', 'Cleaner air is near the floor. Get out, stay out and call an ambulance.', 'sick'],
  ['🤰', 'A pregnant woman has a bad headache and blurry vision.', 'Get medical help now', 'Tell her to rest for a week', 'These can be signs of dangerously high blood pressure in pregnancy.', 'sick']
];
/* the room or place behind the patient is a picture made by tools/brain-games/covers (_bg_*.webp) */
const place = q => /snow/.test(q) ? 'snow' : /water|swim/.test(q) ? 'water' : /hik|runner|bee|dog|skate|player|game|teen/i.test(q) ? 'park' : /car |collapses|electric|AED|chest pain|snake|classmate|flight/i.test(q) ? 'street' : /dinner|cut on the arm|oil|peanut|cleaning|chili|gas|Bleach|bottle/i.test(q) ? 'kitchen' : /unconscious|not worth|fever|vomiting/i.test(q) ? 'night' : 'home';
const AMB = `<svg class="ww-amb" viewBox="0 0 220 120"><rect x="6" y="22" width="150" height="72" rx="9" fill="#fff"/><path d="M152 40h34l28 32v22h-62z" fill="#fff"/><path d="M160 48h22l19 23h-41z" fill="#7CC4EA"/><rect x="6" y="66" width="208" height="11" fill="#E0262D"/><path d="M72 30h14v12h12v14H86v12H72V56H60V42h12z" fill="#E0262D"/><rect x="118" y="10" width="28" height="13" rx="5" fill="#3D8BFF"/><circle cx="50" cy="96" r="18" fill="#1B2547"/><circle cx="50" cy="96" r="8" fill="#CBD4E3"/><circle cx="170" cy="96" r="18" fill="#1B2547"/><circle cx="170" cy="96" r="8" fill="#CBD4E3"/></svg>`;
MBG.register('what-would-you-do', {
  setup(el, o) { MBG.heroPicker(el, Object.assign({ plain: true }, o)); },
  run(el, ctx) {
    const L = ctx.level || 1, count = Math.min(12, 5 + Math.floor((L + 1) / 2)), TIME = Math.max(7, 17 - L * .6), hero = MBG.hero();
    const offset = ((L - 1) * 6) % CASES.length, list = U.shuffle([...CASES.slice(offset), ...CASES.slice(0, offset)].slice(0, Math.max(count, 10)), ctx.rng).slice(0, count);
    let i = 0, lives = 3, score = 0, saved = 0, streak = 0; const log = [];
    const hud = () => `<span class="h">${U.range(3).map(k => `<span class="${k < lives ? '' : 'off'}">${MBG.icon('heart')}</span>`).join('')}</span><span class="ww-q" aria-label="Patient ${Math.min(count, log.length + 1)} of ${count}">${U.range(count).map(k => `<i class="${log[k] == null ? k === log.length ? 'c' : '' : log[k] ? 'y' : 'n'}"></i>`).join('')}</span><span class="pill">${streak > 1 ? 'Streak ' + streak : 'Saved ' + saved}</span>`;
    const beat = ok => `<span class="ww-mon"><svg viewBox="0 0 100 34" preserveAspectRatio="none"><polyline points="${ok ? '0,20 18,20 24,8 30,30 36,20 56,20 62,8 68,30 74,20 100,20' : '0,20 100,20'}"/></svg></span>`;
    function finish(ok) { const stats = [['Patients saved', `${saved}/${count}`], ['Lives left', Math.max(0, lives)]]; if (ok) ctx.win({ stars: saved === count ? 3 : saved >= count - 1 ? 2 : 1, score, stats }); else ctx.end({ score, title: 'You ran out of chances', stats }); }
    function next() {
      if (i >= count) { score += lives * 60; ctx.score(score); finish(true); return; }
      const c = list[i], [pic, q, right, wrong, why, mood, extra] = c, flip = ctx.rng() < .5, look = Math.floor(ctx.rng() * MBG.personLooks), talk = /not worth living/.test(q), bg = `<img class="ww-bg" src="${MBG.art.cover('_bg_' + place(q))}" alt="" decoding="async">`; let left = TIME, done = false, sec = 99; ctx.progress(`Patient ${i + 1}/${count}`);
      const pt = (m, cls, ex) => `<div class="ww-pt ${cls}">${MBG.person({ look, mood: m, extra: ex })}</div>`;
      el.innerHTML = `<div class="ww"><div class="ww-hud" id="wwH">${hud()}</div>
        <div class="ww-scene" id="wwS">${bg}${pt(mood, mood === 'out' ? 'down' : mood === 'hurt' ? 'hurt' : '', extra)}<div class="ww-call">${MBG.face(hero.id)}<div><b>Emergency ${i + 1}</b><p>${U.esc(q)}</p></div><span class="ww-ring"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="19"/><circle class="r" cx="23" cy="23" r="19"/></svg><span id="wwT"></span></span></div>${MBG.emoName(pic) ? `<span class="ww-item">${MBG.emo(pic)}</span>` : ''}${beat(true)}</div>
        <div class="ww-two">${(flip ? [wrong, right] : [right, wrong]).map((x, k) => `<button class="ww-c" data-r="${x === right ? 1 : 0}"><span>${'AB'[k]}</span><span>${U.esc(x)}</span></button>`).join('')}</div><div id="wwO" aria-live="polite"></div></div>`;
      const ring = U.$('.ww-ring .r', el), tx = U.$('#wwT', el), cs = U.$$('.ww-c', el), sc = U.$('#wwS', el);
      function answer(ok, late) {
        if (done) return; done = true; cs.forEach(b => { b.disabled = true; if (b.dataset.r === '1') b.classList.add('right'); }); i++; log.push(ok);
        const p = U.$('.ww-pt', sc); if (ok) { saved++; streak++; score += 100 + Math.round(left / TIME * 50) + Math.min(50, (streak - 1) * 10); ctx.score(score); ctx.sfx('good'); if (streak % 4 === 0) ctx.cheer(); p.outerHTML = pt('ok', 'ok'); sc.insertAdjacentHTML('beforeend', `<span class="ww-stamp y">${talk ? 'WELL DONE' : 'SAVED!'}</span>${talk ? '' : AMB}`); }
        else { lives--; streak = 0; ctx.sfx('bad'); if (!talk) { p.outerHTML = pt('out', 'down', extra); sc.classList.add('bad'); U.$('.ww-mon', sc).outerHTML = beat(false); } sc.insertAdjacentHTML('beforeend', `<span class="ww-stamp n">${late ? 'TOO SLOW' : talk ? 'NOT THIS WAY' : 'LOST'}</span>`); }
        U.$('#wwH', el).innerHTML = hud(); const o = U.$('#wwO', el); o.innerHTML = `<div class="ww-out ${ok ? 'ok' : 'no'}"><b>${talk ? (ok ? 'You were there for your friend.' : 'Your friend still needs help.') : ok ? 'You saved the patient!' : late ? 'Too slow. The patient did not make it.' : 'The patient did not make it.'}</b><p>${U.esc(why)}</p><button class="cbtn red" id="wwN">${i < count && lives > 0 ? 'Next patient' : 'Continue'} ${MBG.icon('play')}</button></div>`;
        const n = U.$('#wwN', o); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', behavior: U.reduced() ? 'auto' : 'smooth' });
        n.addEventListener('click', () => { if (lives > 0) next(); else { n.disabled = true; ctx.revive({ title: 'Out of chances!', text: 'Watch a short ad to get one more life and save the next patient.', yes: () => { lives = 1; next(); }, no: () => finish(false) }); } });
      }
      cs.forEach(b => b.addEventListener('click', () => { const ok = b.dataset.r === '1'; if (!ok) b.classList.add('wrong'); answer(ok); }));
      const tok = i; ctx.tense(() => [left / 20]); ctx.loop(dt => { if (done || i !== tok || !ring.isConnected) return false; if (MBG.adActive) return true; left -= dt; ring.style.strokeDashoffset = 119.4 * (1 - Math.max(0, left / TIME)); const n = Math.ceil(Math.max(0, left)); if (n !== sec) { sec = n; tx.textContent = n; if (n < 5) ctx.sfx('tick'); ring.style.stroke = left < TIME * .3 ? '#FF5A68' : left < TIME * .6 ? '#FFC53D' : ''; } if (left <= 0) answer(false, true); });
    }
    next();
  }
});
if (MBG.debug) MBG.debug.wwCases = CASES;
})();
