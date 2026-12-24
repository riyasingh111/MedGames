/* Dr. Nuri's Clinic: examine the patient with the right tool, name the problem, then give care in the right order.
   General health education only; the care steps are simple home-care and "see a doctor" basics. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('doctor-game', `
.dc{width:min(720px,100%);display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:16px;align-items:start}
.dc-pt{position:relative;background:#cfe0e6 center 60%/cover;border-radius:18px;padding:12px 12px 0;overflow:hidden}
.dc-pt svg{display:block;width:100%;max-height:44vh}
.dc-spot{position:absolute;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px dashed var(--mi-blue-ui);background:rgba(255,255,255,.35);padding:0}
.dc-spot.ok{border-style:solid;border-color:var(--green)}
.dc-say{background:var(--card);border-radius:16px;padding:12px 14px;box-shadow:0 4px 0 var(--edge);font-weight:600;line-height:1.4}
.dc-side{display:grid;gap:12px;min-width:0}
.dc-step{font-family:var(--font-display);font-weight:600;font-size:1.12rem}
.dc-tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.dc-tool{border:2px solid var(--line);background:var(--card);border-radius:14px;padding:8px 4px;display:grid;justify-items:center;gap:3px;color:var(--ink);font:600 .82rem/1.15 var(--font-display);min-height:78px;align-content:center}
.dc-tool i{font-style:normal;font-size:1.7rem;line-height:1}
.dc-tool.on{border-color:var(--mi-blue-ui);background:var(--sel)}.dc-tool.used{border-color:var(--green);background:var(--ok-bg)}.dc-tool.no{border-color:var(--bad);background:var(--no-bg)}
.dc-find{background:var(--note);border-radius:14px;padding:11px 14px;font-weight:600}
.dc-opts{display:grid;gap:8px}
@media (max-width:620px){.dc{grid-template-columns:minmax(0,120px) minmax(0,1fr);gap:10px}.dc-low{grid-column:1/-1}.dc-spot{width:38px;height:38px;margin:-19px 0 0 -19px}}
`);
const TOOLS = { therm: ['🌡️', 'Thermometer'], steth: ['🩺', 'Stethoscope'], light: ['🔦', 'Throat light'], oto: ['👂', 'Ear scope'], lens: ['🔎', 'Magnifier'], xray: ['🩻', 'X-ray'], bp: ['💓', 'Pulse check'] };
const CARE = { rest: ['🛏️', 'Rest'], fluid: ['💧', 'Drink water'], wash: ['🚿', 'Clean, cool water'], cream: ['🧴', 'Soothing cream'], band: ['🩹', 'Bandage'], ice: ['🧊', 'Cold pack'], up: ['🦵', 'Raise the leg'], warm: ['🍯', 'Warm drink'], doc: ['📋', 'Doctor follow-up'], splint: ['🪵', 'Splint'], soft: ['🥣', 'Light food'], press: ['✋', 'Press firmly'], ors: ['🥤', 'ORS drink'], inhale: ['💨', 'Rescue inhaler'], sit: ['🪑', 'Sit upright'], shade: ['🌳', 'Move to shade'], cool: ['💦', 'Cool the skin'], lean: ['🙇', 'Lean forward'], pinch: ['🤏', 'Pinch the nose'], cover: ['🧻', 'Clean cover'], sugar: ['🧃', 'Fruit juice'], drops: ['💊', 'Prescribed medicine'],
  butter: ['🧈', 'Butter'], candy: ['🍬', 'Candy'], run: ['🏃', 'Go running'], cola: ['🥤', 'Cola'], pick: ['🥢', 'Cotton swab'], back: ['🙆', 'Tilt head back'], spice: ['🌶️', 'Chili'], sun: ['☀️', 'Sunbathe'] };
/* say, spot, tool, finding, problem, two wrong names, care in order, wrong care, fact, extra */
const CASES = [
  ['I feel hot and shivery, Doctor.', 'head', 'therm', '101.3 °F (38.5 °C). That is above normal.', 'Fever', ['Broken bone', 'Ear wax'], ['rest', 'fluid', 'doc'], ['run', 'spice'], 'A fever is often a sign that the body is fighting an infection.', 'fever', 'sick'],
  ['I fell off my bike and my knee is bleeding.', 'knee', 'lens', 'A small, shallow cut with some dirt in it.', 'Scraped knee', ['Fever', 'Sore throat'], ['press', 'wash', 'band'], ['butter', 'spice'], 'Rinse a small cut with clean running water, then cover it.', 'cut', 'hurt'],
  ['It hurts when I swallow.', 'mouth', 'light', 'The throat looks red and swollen.', 'Sore throat', ['Sprained ankle', 'Sunburn'], ['warm', 'rest', 'doc'], ['spice', 'run'], 'Most sore throats are caused by viruses and get better within a week.', '', 'sick'],
  ['My ear hurts a lot since last night.', 'ear', 'oto', 'The eardrum looks red and bulging.', 'Ear infection', ['Food poisoning', 'Scraped knee'], ['doc', 'drops', 'rest'], ['pick', 'candy'], 'Never push cotton swabs into the ear canal. They can harm the eardrum.', 'ear', 'hurt'],
  ['I touched a hot pan!', 'arm', 'lens', 'Red, sore skin. No blisters.', 'Minor burn', ['Allergy', 'Bruise'], ['wash', 'cream', 'cover'], ['butter', 'sun'], 'Cool a minor burn under cool running water. Never use butter or ice on it.', 'burn', 'hurt'],
  ['I twisted my leg playing football.', 'knee', 'xray', 'No break on the X-ray, but the joint is swollen.', 'Sprain', ['Broken bone', 'Skin rash'], ['rest', 'ice', 'up'], ['run', 'sun'], 'Wrap a cold pack in a cloth. Never put ice straight on the skin.', 'swell', 'hurt'],
  ['I fell from a tree. My arm hurts so much!', 'arm', 'xray', 'There is a clear crack in the bone.', 'Broken bone', ['Sprain', 'Bug bite'], ['splint', 'doc', 'rest'], ['run', 'butter'], 'A broken bone must be kept still until it has healed.', '', 'hurt'],
  ['My arm is itchy with red spots.', 'arm', 'lens', 'Small raised red bumps on the skin.', 'Skin rash', ['Minor burn', 'Broken bone'], ['wash', 'cream', 'doc'], ['sun', 'spice'], 'Scratching can break the skin and let germs in.', 'rash', 'sick'],
  ['I threw up and my tummy hurts.', 'tummy', 'steth', 'The tummy is very noisy and gurgling.', 'Stomach bug', ['Asthma', 'Ear infection'], ['ors', 'rest', 'soft'], ['cola', 'spice'], 'Oral rehydration solution replaces the water and salts lost in vomiting and diarrhea.', '', 'sick'],
  ['I am wheezing and my chest feels tight.', 'chest', 'steth', 'A whistling sound with each breath.', 'Asthma flare-up', ['Stomach bug', 'Sprain'], ['sit', 'inhale', 'doc'], ['run', 'candy'], 'People with asthma should keep their rescue inhaler close at all times.', '', 'sick'],
  ['My nose won’t stop bleeding!', 'mouth', 'light', 'Blood is coming from the front of the nose.', 'Nosebleed', ['Sore throat', 'Toothache'], ['lean', 'pinch', 'rest'], ['back', 'spice'], 'Lean forward, not back, and pinch the soft part of the nose for about 10 minutes.', 'nose', 'hurt'],
  ['I was in the sun for hours. I feel dizzy.', 'head', 'therm', 'The skin is warm and sweaty. A little over 100 °F (38 °C).', 'Heat exhaustion', ['Common cold', 'Ear infection'], ['shade', 'cool', 'fluid'], ['sun', 'run'], 'Confusion or fainting in the heat can mean heat stroke, which is an emergency.', 'fever', 'sick'],
  ['I have a runny nose and I keep sneezing.', 'mouth', 'light', 'A stuffy nose and a slightly pink throat. No fever.', 'Common cold', ['Broken bone', 'Minor burn'], ['cover', 'fluid', 'rest'], ['cola', 'run'], 'Antibiotics do not work on colds, because colds are caused by viruses.', '', 'sick'],
  ['I have diabetes and I feel shaky and sweaty.', 'arm', 'bp', 'A fast pulse. A finger-prick test shows low blood sugar.', 'Low blood sugar', ['Heat rash', 'Sprain'], ['sit', 'sugar', 'doc'], ['run', 'sun'], 'Fast sugar such as fruit juice helps when an awake person has low blood sugar.', '', 'sick'],
  ['A bee stung my arm. It is sore.', 'arm', 'lens', 'A small stinger is still in the skin. Breathing is normal.', 'Bee sting', ['Fever', 'Ear wax'], ['wash', 'ice', 'cream'], ['butter', 'spice'], 'Swelling of the face or trouble breathing after a sting is an emergency.', 'rash', 'hurt'],
  ['I feel tired, and my mouth is very dry.', 'arm', 'bp', 'A quick pulse, dry lips and dark urine.', 'Dehydration', ['Sprain', 'Nosebleed'], ['shade', 'ors', 'rest'], ['cola', 'run'], 'Dark yellow urine is a common sign that you need more fluids.', '', 'sick']
];
MBG.register('doctor-game', {
  run(el, ctx) {
    const L = ctx.level || 1, count = Math.min(6, 2 + Math.ceil(L / 3)), nTools = Math.min(7, 3 + Math.floor(L / 2)), TIME = L < 4 ? 0 : Math.max(22, 50 - L);
    const pool = L < 4 ? CASES.slice(0, 5 + L * 2) : CASES.concat(ctx.content.clinic || []), list = ctx.fresh(pool, count);
    let idx = 0, lives = 3, score = 0, slips = 0, cured = 0;
    const heart = () => '❤️'.repeat(lives) + '🤍'.repeat(3 - lives);
    function lose(next) {
      lives--; slips++; ctx.sfx('bad'); const h = U.$('#dcL', el); if (h) h.textContent = heart(); if (lives > 0) return true;
      ctx.after(700, () => ctx.revive({ title: 'The clinic is in trouble!', text: 'Watch a short ad for one more chance with this patient.', yes: () => { lives = 1; const x = U.$('#dcL', el); if (x) x.textContent = heart(); next && next(); }, no: () => ctx.end({ score, title: 'Clinic closed for today', stats: [['Patients helped', `${cured}/${count}`]] }) }));
      return false;
    }
    function patient() {
      if (idx >= count) { ctx.win({ stars: slips === 0 ? 3 : slips <= 2 ? 2 : 1, score, stats: [['Patients helped', cured], ['Slips', slips]] }); return; }
      const c = list[idx], [say, spot, tool, find, prob, wrongP, care, wrongC, fact, extra, mood] = c, look = Math.floor(ctx.rng() * MBG.personLooks), t0 = performance.now(); let busy = false;
      ctx.progress(`Patient ${idx + 1}/${count}`);
      el.innerHTML = `<div class="hud-row"><span class="pill hearts" id="dcL">${heart()}</span>${TIME ? '<span class="pill" id="dcT"></span>' : ''}</div>
        <div class="dc"><div class="dc-pt" id="dcP" style="background-image:url(${MBG.art.cover('_bg_clinic')})">${MBG.person({ look, mood, extra })}</div><div class="dc-side"><p class="dc-say">“${U.esc(say)}”</p></div><div class="dc-side dc-low" id="dcB" style="grid-column:1/-1"></div></div>`;
      const box = U.$('#dcB', el), pt = U.$('#dcP', el), [sx, sy] = MBG.personSpots[spot];
      const place = () => { const s = U.$('svg', pt), b = s.getBoundingClientRect(), p = pt.getBoundingClientRect(), k = Math.min(b.width / 200, b.height / 300); return [b.left - p.left + (b.width - 200 * k) / 2 + sx * k, b.top - p.top + (b.height - 300 * k) / 2 + sy * k]; };
      if (TIME) { let left = TIME; const tm = U.$('#dcT', el); ctx.tense(() => [lives / 5]); const id = ctx.every(1000, () => { if (idx >= count || !tm.isConnected) { clearInterval(id); return; } if (MBG.adActive || U.$('.ask', el)) return; left = Math.max(0, left - 1); tm.textContent = `Speed bonus ${left}`; }); tm.textContent = `Speed bonus ${left}`; }
      /* 1. examine */
      const others = U.shuffle(Object.keys(TOOLS).filter(k => k !== tool && !(tool === 'lens' && k === 'light')), ctx.rng).slice(0, nTools - 1), tools = U.shuffle([tool, ...others], ctx.rng);
      box.innerHTML = `<p class="dc-step">1. Which tool will you use here?</p><div class="dc-tools">${tools.map(k => `<button class="dc-tool" data-k="${k}"><i>${TOOLS[k][0]}</i>${TOOLS[k][1]}</button>`).join('')}</div>`;
      const sp = U.h('<span class="dc-spot" aria-hidden="true"></span>'); pt.appendChild(sp); const pos = () => { const [x, y] = place(); sp.style.left = x + 'px'; sp.style.top = y + 'px'; }; pos(); ctx.on(window, 'resize', pos);
      U.$$('.dc-tool', box).forEach(b => b.addEventListener('click', () => {
        if (busy || lives < 1) return;
        if (b.dataset.k !== tool) { b.classList.add('no'); b.disabled = true; ctx.toast(`${TOOLS[b.dataset.k][1]} won’t show the problem here`); lose(); return; }
        busy = true; b.classList.add('used'); sp.classList.add('ok'); ctx.sfx('good'); score += 50; ctx.score(score); ctx.after(500, name);
      }));
      /* 2. name it */
      function name() {
        busy = false; const o = U.shuffle([prob, ...wrongP], ctx.rng);
        box.innerHTML = `<p class="dc-find">${TOOLS[tool][0]} ${U.esc(find)}</p><p class="dc-step">2. What is the problem?</p><div class="dc-opts">${o.map(x => `<button class="opt" data-x="${U.esc(x)}">${U.esc(x)}</button>`).join('')}</div>`;
        U.$$('.opt', box).forEach(b => b.addEventListener('click', () => { if (busy || lives < 1) return; if (b.dataset.x !== prob) { b.classList.add('wrong'); b.disabled = true; lose(); return; } busy = true; b.classList.add('right'); ctx.sfx('good'); score += 50; ctx.score(score); ctx.after(600, treat); }));
      }
      /* 3. care, in order */
      function treat() {
        busy = false; let k = 0; const o = U.shuffle([...care, ...wrongC], ctx.rng);
        box.innerHTML = `<p class="dc-step">3. ${U.esc(prob)}: pick 3 care steps, in order</p><div class="dc-tools">${o.map(x => `<button class="dc-tool" data-k="${x}"><i>${CARE[x][0]}</i>${CARE[x][1]}</button>`).join('')}</div><p class="fine" id="dcH">First step?</p>`;
        U.$$('.dc-tool', box).forEach(b => b.addEventListener('click', () => {
          if (busy || lives < 1 || b.classList.contains('used')) return; const q = b.dataset.k;
          if (q === care[k]) { k++; b.classList.add('used'); b.insertAdjacentHTML('beforeend', `<small>${k}</small>`); ctx.sfx('merge', k); score += 40; ctx.score(score); U.$('#dcH', box).textContent = ['', 'Good. What next?', 'One more step.', ''][k]; if (k === 3) { busy = true; ctx.after(500, done); } return; }
          if (care.includes(q)) { ctx.sfx('pop'); ctx.toast('Useful, but something else comes first'); slips += .5; b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 180); return; }
          b.classList.add('no'); b.disabled = true; ctx.toast(`${CARE[q][1]} would not help here`); lose();
        }));
      }
      function done() {
        const s = (performance.now() - t0) / 1000, bonus = TIME ? Math.max(0, Math.round((TIME - s) * 3)) : 0; score += 60 + bonus; cured++; ctx.score(score); ctx.sfx('level'); ctx.cheer();
        U.$('svg', pt).outerHTML = MBG.person({ look, mood: 'ok', extra: extra === 'cut' ? 'bandage' : '' }); sp.remove(); idx++;
        box.innerHTML = `<div class="fact"><b>${U.esc(prob)}: patient feels better${bonus ? ` · speed bonus +${bonus}` : ''}</b><p>${U.esc(fact)}</p></div><button class="cbtn green big" id="dcN">${idx < count ? 'Next patient ▶' : 'Finish the day ▶'}</button>`;
        const n = U.$('#dcN', box); n.addEventListener('click', patient); n.focus({ preventScroll: true });
      }
      if (MBG.debug) MBG.debug.doctor = { tool, prob, care };
    }
    patient();
  }
});
})();
