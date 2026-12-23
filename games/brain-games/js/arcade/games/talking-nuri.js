/* Talking Nuri: a friendly talking pet. Nuri repeats what you say in a squeaky voice, giggles, eats brain food, dances and naps.
   Recordings stay on the device and are never uploaded. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('talking-nuri', `
body.tn-on .nuri-dock{display:none}
.tn-room{position:relative;width:min(560px,100%);border-radius:26px;overflow:hidden;background:linear-gradient(#FFE6F0 0,#FFD1E3 62%,#E8A9C4 62%,#D995B3 100%);box-shadow:0 6px 0 #C47A9B;padding:12px 12px 18px;transition:filter .6s}
.tn-room.dark{filter:brightness(.55) saturate(.8)}
.tn-bars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tn-bar{background:rgba(255,255,255,.9);color:#2A1B33;border-radius:12px;padding:4px 8px;font-size:.75rem;font-weight:700;text-align:left}
.tn-bar i{display:block;height:8px;border-radius:4px;background:#EADCE3;margin-top:3px;overflow:hidden}.tn-bar em{display:block;height:100%;border-radius:4px;background:var(--c);transition:width .4s}
.tn-pet{width:min(300px,62vw,calc(100dvh - 430px));min-width:170px;aspect-ratio:1;margin:6px auto 0;border:0;background:none;padding:0;display:block;cursor:pointer;touch-action:manipulation}
.tn-pet svg{width:100%;height:100%;overflow:visible}
.tn-say{position:absolute;left:50%;top:58px;transform:translateX(-50%);background:var(--card);border-radius:18px;padding:8px 14px;font-family:var(--font-display);font-weight:600;box-shadow:0 4px 0 rgba(0,0,0,.1);max-width:80%;z-index:2}
.tn-say[hidden]{display:none}
@media (prefers-reduced-motion:no-preference){
 .tn-pet.wiggle svg{animation:tnw .5s ease-in-out 2}.tn-pet.dance svg{animation:tnd .45s ease-in-out infinite}.tn-pet.eat svg{animation:tne .3s ease-in-out 3}}
@keyframes tnw{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
@keyframes tnd{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-16px) rotate(6deg)}}
@keyframes tne{50%{transform:scale(1.08,.94)}}
.tn-acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:min(560px,100%)}
.tn-acts .cbtn{min-height:52px;padding:8px}
.tn-talk{display:flex;gap:8px;width:min(560px,100%);flex-wrap:wrap}
.tn-talk input{flex:1 1 180px;min-width:0;border:2px solid var(--line);border-radius:999px;padding:10px 16px;font:inherit}
.tn-mic{touch-action:none}
.tn-mic.rec{--b:#E5323C;--bd:#A3171F;animation:pulse 1s infinite}
@keyframes pulse{50%{transform:scale(1.05)}}
.tn-foods{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.tn-foods button{width:56px;height:56px;border-radius:16px;border:0;background:var(--card);font-size:1.8rem;box-shadow:0 4px 0 var(--edge)}
`);
MBG.register('talking-nuri', {
  cleanup() { document.body.classList.remove('tn-on'); },
  run(el, ctx) {
    document.body.classList.add('tn-on');
    const st = { happy: 60, energy: 70, brain: 40 }; let score = 0, napping = false, talkT = null;
    el.innerHTML = `<div class="tn-room" id="tnRoom">
        <div class="tn-bars">${[['happy', 'Happy', '#FF5C93'], ['energy', 'Energy', '#22B865'], ['brain', 'Brain power', '#5B5BF0']].map(b => `<div class="tn-bar" style="--c:${b[2]}">${b[1]}<i><em id="tn-${b[0]}"></em></i></div>`).join('')}</div>
        <p class="tn-say" id="tnSay" hidden></p>
        <button class="tn-pet" id="tnPet" aria-label="Nuri. Tap to tickle.">${MBG.art.nuri({ mood: 'happy' })}</button>
      </div>
      <div class="tn-talk"><label class="sr" for="tnText">Type something for Nuri to repeat</label><input id="tnText" placeholder="Type something for Nuri to say…" maxlength="120" autocomplete="off"><button class="cbtn blue" id="tnSayBtn">💬 Say it</button><button class="cbtn pink tn-mic" id="tnMic">🎤 Hold to talk</button></div>
      <div class="tn-acts"><button class="cbtn yellow" data-a="feed">🥣 Feed</button><button class="cbtn green" data-a="dance">💃 Dance</button><button class="cbtn blue" data-a="nap">😴 Nap</button><button class="cbtn orange" data-a="fact">💡 Fact</button><button class="cbtn pink" data-a="tickle">😂 Tickle</button><button class="cbtn white" data-a="done">✓ Done</button></div>
      <div class="tn-foods" id="tnFoods" hidden>${ctx.content.foods.map(f => `<button data-f="${f.id}" aria-label="${U.esc(f.name)}">${f.icon}</button>`).join('')}</div>
      <p class="fine">Your voice is played back only on this device. Nothing is recorded or uploaded.</p>`;
    const pet = U.$('#tnPet', el), svg = () => pet.querySelector('svg'), say = U.$('#tnSay', el);
    const mood = m => { svg().dataset.mood = m; };
    function bars() { Object.keys(st).forEach(k => { st[k] = U.clamp(st[k], 0, 100); U.$('#tn-' + k, el).style.width = st[k] + '%'; }); ctx.score(score); }
    function talk(text, o = {}) {
      say.textContent = text; say.hidden = false; svg().classList.add('talking'); clearTimeout(talkT);
      const ok = MBG.voice.speak(text, { pitch: o.pitch || 1.75, rate: o.rate || 1.08 });
      talkT = setTimeout(() => { svg().classList.remove('talking'); }, Math.max(1200, text.length * (ok ? 75 : 40)));
      ctx.after(Math.max(2500, text.length * 90), () => { say.hidden = true; });
    }
    function anim(cls, ms) { pet.classList.remove('wiggle', 'dance', 'eat'); void pet.offsetWidth; pet.classList.add(cls); ctx.after(ms, () => pet.classList.remove(cls)); }
    function wake() { if (!napping) return; napping = false; U.$('#tnRoom', el).classList.remove('dark'); mood('wow'); talk('Good morning! I feel great!'); }
    pet.addEventListener('click', () => { if (napping) return wake(); st.happy += 8; score += 5; mood('happy'); anim('wiggle', 1000); ctx.sfx('pop'); talk(U.pick(ctx.content.nuri.tickle)); bars(); });
    U.$('#tnSayBtn', el).addEventListener('click', () => { const t = U.$('#tnText', el).value.trim(); if (!t) { U.$('#tnText', el).focus(); return; } wake(); st.happy += 5; score += 5; mood('wow'); talk(t); U.$('#tnText', el).value = ''; bars(); });
    U.$('#tnText', el).addEventListener('keydown', e => { if (e.key === 'Enter') U.$('#tnSayBtn', el).click(); });
    U.$('.tn-acts', el).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (a !== 'nap') wake();
      if (a === 'feed') { const f = U.$('#tnFoods', el); f.hidden = !f.hidden; if (!f.hidden) talk('Yum! What brain food do you have?'); }
      else if (a === 'dance') { st.happy += 12; st.energy -= 10; score += 10; mood('wow'); anim('dance', 3600); const notes = [0, 2, 4, 2, 1, 3, 5, 3]; notes.forEach((n, i) => ctx.after(i * 420, () => ctx.sfx('note', n))); talk('Let’s dance! Moving is great for your brain!'); bars(); }
      else if (a === 'nap') { if (napping) return wake(); napping = true; mood('sleep'); U.$('#tnRoom', el).classList.add('dark'); talk('Yawn… nap time. Sleep helps brains save memories. Tap me to wake me up.', { pitch: 1.4, rate: .9 }); const t = ctx.every(500, () => { if (!napping) { clearInterval(t); return; } st.energy += 4; bars(); }); score += 5; }
      else if (a === 'fact') { st.brain += 10; score += 10; mood('wow'); talk(U.pick(ctx.content.facts)); bars(); }
      else if (a === 'tickle') pet.click();
      else if (a === 'done') ctx.end({ score: score + st.happy + st.brain, title: 'Nuri had a great time!', stats: [['Happy', st.happy + '%'], ['Brain power', st.brain + '%']], fact: 'Laughing and playing are great for your mood.' });
    });
    U.$('#tnFoods', el).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const f = ctx.content.foods.find(x => x.id === b.dataset.f);
      st.energy += 15; st.brain += 8; st.happy += 4; score += 10; mood('wow'); anim('eat', 900); ctx.sfx('coin');
      ctx.after(900, () => { mood('happy'); talk(`Mmm, ${f.name.toLowerCase()}! ${f.fact}`); }); bars();
    });
    // Hold-to-talk: record on the device, play back faster for a squeaky voice
    const mic = U.$('#tnMic', el); let rec = null, chunks = [], stream = null, stopT = null;
    const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    if (!canRec) { mic.textContent = '🎤 Not available'; mic.disabled = true; }
    async function startRec(e) {
      e.preventDefault(); if (rec) return; wake();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = []; rec = new MediaRecorder(stream); rec.ondataavailable = ev => chunks.push(ev.data);
        rec.onstop = playBack; rec.start(); mic.classList.add('rec'); mic.textContent = '🔴 Listening… let go'; mood('think');
        stopT = setTimeout(stopRec, 6000);
      } catch (err) { ctx.toast('Microphone is blocked. You can type a message instead.'); rec = null; }
    }
    function stopRec() { clearTimeout(stopT); if (rec && rec.state === 'recording') rec.stop(); mic.classList.remove('rec'); mic.textContent = '🎤 Hold to talk'; }
    async function playBack() {
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); rec = null; if (stream) stream.getTracks().forEach(t => t.stop());
      try {
        const ac = MBG.sound.ensure(); const buf = await ac.decodeAudioData(await blob.arrayBuffer());
        const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = 1.55; src.connect(ac.destination);
        mood('wow'); svg().classList.add('talking'); say.textContent = '🎵 …'; say.hidden = false; src.start();
        src.onended = () => { svg().classList.remove('talking'); say.hidden = true; mood('happy'); };
        st.happy += 10; score += 10; bars();
      } catch (err) { ctx.toast('Couldn’t play that back. Try again or type a message.'); }
    }
    mic.addEventListener('pointerdown', startRec);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => mic.addEventListener(t, () => { if (rec) stopRec(); }));
    ctx.on(window, 'pagehide', () => { if (stream) stream.getTracks().forEach(t => t.stop()); });
    ctx.progress('Say hi to Nuri!'); bars();
    ctx.after(500, () => talk("Hi! I'm Nuri! Type something, or hold the mic and talk to me!"));
  }
});
})();
