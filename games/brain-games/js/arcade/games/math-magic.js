/* Math Magic Tricks: five step-by-step number tricks, each with a reveal and an explanation. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('math-magic', `
.mm2-card{background:linear-gradient(160deg,#3B2A7A,#1E1446);color:#fff;border-radius:24px;padding:22px clamp(14px,4vw,30px);width:min(560px,100%);display:grid;gap:14px;box-shadow:0 6px 0 #120B2E;text-align:center}
.mm2-step{font-family:var(--font-display);font-size:clamp(1.25rem,1rem + 1.5vw,1.7rem);font-weight:600;min-height:3.2em;display:grid;place-items:center}
.mm2-dots{display:flex;gap:6px;justify-content:center}.mm2-dots i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.3)}.mm2-dots i.on{background:#FFC93C}
.mm2-big{font-family:var(--font-display);font-size:clamp(2.6rem,12vw,4.4rem);font-weight:700;color:#FFC93C;line-height:1}
.mm2-card .fact{color:var(--ink)}
.mm2-in{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.mm2-in input{width:150px;border:0;border-radius:14px;padding:12px;font-family:var(--font-display);font-size:1.5rem;text-align:center}
.mm2-calc{font-family:var(--font-display);font-size:1.15rem;display:grid;gap:4px;font-variant-numeric:tabular-nums}
.mm2-hands{display:flex;gap:18px;justify-content:center}
.mm2-hand{display:flex;gap:5px;align-items:flex-end}
.mm2-f{width:20px;border-radius:10px 10px 4px 4px;background:#FFD7B5;box-shadow:inset 0 -4px 0 rgba(0,0,0,.08);height:58px;border:0}
.mm2-f:nth-child(1){height:40px}.mm2-f:nth-child(5){height:46px}
.mm2-hand.right .mm2-f:nth-child(1){height:46px}.mm2-hand.right .mm2-f:nth-child(5){height:40px}
.mm2-f.down{height:16px;background:#FF5C93}
.mm2-pick{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.mm2-pick button{width:42px;height:42px;border-radius:50%;border:0;font-family:var(--font-display);font-weight:700;background:var(--card);color:#3B2A7A}
.mm2-pick button.on{background:#FFC93C}
`);
const TRICKS = [
  { name: 'The Magic 5', steps: ['Think of any whole number. Keep it secret!', 'Double it.', 'Add 10.', 'Divide by 2.', 'Now take away the number you first thought of.'], reveal: () => '5', revealText: 'Your answer is 5!',
    how: 'Doubling and then halving cancel out. So you are left with your number plus 5. Taking away your number leaves exactly 5, whatever number you picked.' },
  { name: 'The 1089 Trick', input: 'Type a 3-digit number where the first and last digits differ by 2 or more (like 732).', valid: v => /^\d{3}$/.test(v) && Math.abs(+v[0] - +v[2]) >= 2,
    calc: v => { const n = +v, r = +v.split('').reverse().join(''); const big = Math.max(n, r), small = Math.min(n, r); const d = String(big - small).padStart(3, '0'); const dr = +d.split('').reverse().join('');
      return [`Reverse it: ${r}`, `Big minus small: ${big} − ${small} = ${d}`, `Reverse that: ${dr}`, `Add them: ${d} + ${String(dr).padStart(3, '0')} = ${+d + dr}`]; }, reveal: () => '1089', revealText: 'It always lands on 1089!',
    how: 'After the subtraction, the middle digit is always 9 and the outer digits add up to 9. That pattern always adds up to 1089. Try it with another number!' },
  { name: 'Grey Elephant in Denmark', steps: ['Think of a number from 1 to 9.', 'Multiply it by 9.', 'If you get two digits, add them together.', 'Subtract 5.', 'Turn the number into a letter: 1 = A, 2 = B, 3 = C, 4 = D…', 'Think of a country that starts with that letter.', 'Take the second letter of that country. Think of an animal that starts with it.', 'Think of the color of that animal.'],
    reveal: () => '🐘🇩🇰', revealText: 'Are you thinking of a grey elephant in Denmark?',
    how: 'Any number times 9 has digits that add up to 9. Minus 5 is 4, which is D. Most people think of Denmark, then E for elephant, and elephants are grey!' },
  { name: 'The Magic 37', input: 'Type one digit three times, like 444.', valid: v => /^(\d)\1\1$/.test(v) && v !== '000',
    calc: v => { const d = +v[0], s = d * 3; return [`Add its digits: ${d} + ${d} + ${d} = ${s}`, `Divide: ${v} ÷ ${s} = ${+v / s}`]; }, reveal: () => '37', revealText: 'It’s always 37!',
    how: 'A number like 444 is 4 × 111, and the digits add to 4 × 3. So you get 111 ÷ 3, which is always 37.' },
  { name: 'Nine Times Fingers', fingers: true, reveal: () => '', revealText: 'Your hands know the 9 times table!',
    how: 'Fold down finger number n. Fingers on the left of it are the tens, fingers on the right are the ones. 9 × 7: 6 fingers on the left, 3 on the right = 63.' }
];
MBG.register('math-magic', {
  run(el, ctx) {
    let t = 0, score = 0;
    function trick() {
      const T = TRICKS[t]; let s = 0;
      ctx.progress(`Trick ${t + 1}/${TRICKS.length}`);
      const nextBtn = () => `<div class="toolbar"><button class="cbtn yellow" id="mmHow">How does it work?</button><button class="cbtn orange" id="mmNext">${t + 1 < TRICKS.length ? 'Next trick ▶' : 'Finish'}</button></div>`;
      const reveal = () => {
        score += 100; ctx.score(score); ctx.sfx('win'); ctx.confetti(); ctx.say(T.revealText, 'wow');
        U.$('#mmBody', el).innerHTML = `<div class="mm2-big">${T.reveal()}</div><p class="mm2-step">${U.esc(T.revealText)}</p><div id="mmHowBox"></div>${nextBtn()}`;
        U.$('#mmHow', el).addEventListener('click', e => { U.$('#mmHowBox', el).innerHTML = `<div class="fact"><b>The secret</b><p>${U.esc(T.how)}</p></div>`; e.currentTarget.disabled = true; score += 20; ctx.score(score); });
        U.$('#mmNext', el).addEventListener('click', () => { t++; if (t < TRICKS.length) trick(); else ctx.end({ score, stats: [['Tricks', TRICKS.length]], fact: 'Understanding why a trick works turns math into a puzzle you can solve.' }); });
      };
      el.innerHTML = `<div class="mm2-card"><p class="lvl-label" style="color:#FFC93C">Trick ${t + 1} of ${TRICKS.length}</p><h3 style="font-size:1.6rem">✨ ${U.esc(T.name)}</h3><div id="mmBody"></div></div>`;
      const body = U.$('#mmBody', el);
      if (T.steps) {
        const paint = () => {
          body.innerHTML = `<div class="mm2-dots">${T.steps.map((_, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div><p class="mm2-step">${U.esc(T.steps[s])}</p><button class="cbtn yellow big" id="mmGo">${s + 1 < T.steps.length ? 'Done ▶' : 'Reveal! ✨'}</button>`;
          ctx.say(T.steps[s], 'think');
          U.$('#mmGo', el).addEventListener('click', () => { s++; ctx.sfx('click'); if (s < T.steps.length) paint(); else reveal(); });
        };
        paint();
      } else if (T.input) {
        body.innerHTML = `<p class="mm2-step">${U.esc(T.input)}</p><form class="mm2-in" id="mmForm"><label class="sr" for="mmIn">Your number</label><input id="mmIn" inputmode="numeric" maxlength="3" autocomplete="off"><button class="cbtn yellow" type="submit">Go</button></form><p class="err" id="mmErr" style="color:#FFB3B3"></p>`;
        ctx.say(T.input, 'think');
        U.$('#mmForm', el).addEventListener('submit', e => {
          e.preventDefault(); const v = U.$('#mmIn', el).value.trim();
          if (!T.valid(v)) { U.$('#mmErr', el).textContent = 'That number won’t work for this trick. Check the rule above.'; ctx.sfx('bad'); return; }
          const lines = T.calc(v); let k = 0;
          body.innerHTML = `<p class="mm2-step">Your number: ${U.esc(v)}</p><div class="mm2-calc" id="mmCalc"></div>`;
          const tick = () => { if (k < lines.length) { U.$('#mmCalc', el).insertAdjacentHTML('beforeend', `<div class="pop-in">${U.esc(lines[k])}</div>`); ctx.sfx('pop'); k++; ctx.after(900, tick); } else ctx.after(500, reveal); };
          tick();
        });
      } else if (T.fingers) {
        let n = 7;
        const paint = () => {
          const hand = (side, from) => `<div class="mm2-hand ${side}">${[0, 1, 2, 3, 4].map(i => `<span class="mm2-f ${from + i === n ? 'down' : ''}"></span>`).join('')}</div>`;
          body.innerHTML = `<p class="mm2-step">Pick a number to multiply by 9</p><div class="mm2-pick">${U.range(10).map(i => `<button class="${i + 1 === n ? 'on' : ''}" data-n="${i + 1}">${i + 1}</button>`).join('')}</div>
            <div class="mm2-hands">${hand('left', 1)}${hand('right', 6)}</div>
            <p class="mm2-step">Finger ${n} is down. Left: ${n - 1} · Right: ${10 - n}<br>9 × ${n} = <span style="color:#FFC93C">${9 * n}</span></p><button class="cbtn yellow" id="mmGo">I get it! ✨</button>`;
          U.$$('.mm2-pick button', body).forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; ctx.sfx('pop'); paint(); }));
          U.$('#mmGo', el).addEventListener('click', reveal);
        };
        paint();
      }
    }
    trick();
  }
});
})();
