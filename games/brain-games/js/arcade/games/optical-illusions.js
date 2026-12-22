/* Optical Illusions: ten pictures, two-way images and trick questions, plus an afterimage. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('optical-illusions', `
.oi-fig{width:min(400px,100%,calc((100dvh - 330px) * 1.45));min-width:240px;background:var(--card);border-radius:20px;padding:10px;box-shadow:0 6px 0 var(--edge)}
.oi-fig svg{width:100%;height:auto;display:block;border-radius:12px}
.oi-after{display:grid;gap:12px;justify-items:center;width:min(540px,100%)}
.oi-count{font-family:var(--font-display);font-size:3rem;font-weight:700;color:var(--cc)}
`);
const TAU = Math.PI * 2;
const lp = [[100, 15], [112, 30], [112, 60], [122, 72], [140, 88], [126, 98], [122, 104], [132, 112], [124, 120], [131, 128], [124, 138], [118, 150], [108, 170], [102, 190], [95, 205]];
const vase = 'M' + lp.map(p => p.join(' ')).join(' L') + ' L' + lp.slice().reverse().map(p => (300 - p[0]) + ' ' + p[1]).join(' L') + ' Z';
const cafe = () => { let s = '<rect width="300" height="200" fill="#fff"/>'; const shifts = [0, 10, 20, 10, 0, 10, 20]; for (let r = 0; r < 7; r++) { for (let c = -1; c < 6; c++) { const x = c * 60 + shifts[r]; s += `<rect x="${x}" y="${r * 28 + 2}" width="30" height="26" fill="#111"/>`; } s += `<rect x="0" y="${r * 28}" width="300" height="2" fill="#8A8A8A"/>`; } return s; };
const SEE = [
  { id: 'vase', q: 'What do you see first?', o: ['A vase', 'Two faces'], kind: 'ambig',
    svg: `<svg viewBox="0 0 300 220" role="img" aria-label="Picture that can look like a vase or two faces"><rect width="300" height="220" fill="#1B2547"/><path fill="#FFC93C" d="${vase}"/></svg>`,
    after: 'Both are there! This is the Rubin vase. Your brain picks one shape as the object and the rest as background, and it can flip between them.' },
  { id: 'duck', q: 'Duck or rabbit?', o: ['A duck', 'A rabbit'], kind: 'ambig',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Drawing that can look like a duck or a rabbit"><rect width="300" height="200" fill="#FFF8E5"/><path fill="#fff" stroke="#1B2547" stroke-width="4" stroke-linejoin="round" d="M145 72 C110 55 60 50 35 62 C55 75 110 82 140 92 C105 92 60 100 40 112 C70 122 115 118 142 112 C140 140 160 165 200 168 C240 170 262 145 262 118 L252 112 L262 106 C262 70 220 45 185 48 C165 50 150 60 145 72 Z"/><circle cx="172" cy="84" r="7" fill="#1B2547"/></svg>`,
    after: 'It’s both! In one study, more people saw a rabbit around Easter and more saw a duck in October.' },
  { id: 'lines', q: 'Which line is longer?', o: ['Top', 'Bottom', 'They’re the same'], a: 2, kind: 'trick',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Two lines with arrow ends"><rect width="300" height="200" fill="#fff"/><g stroke="#1B2547" stroke-width="5" stroke-linecap="round" fill="none"><path d="M80 60 H220 M80 60 L102 42 M80 60 L102 78 M220 60 L198 42 M220 60 L198 78"/><path d="M80 140 H220 M80 140 L58 122 M80 140 L58 158 M220 140 L242 122 M220 140 L242 158"/></g></svg>`,
    after: 'Exactly the same length! The arrow ends trick your sense of size. This is the Müller-Lyer illusion.' },
  { id: 'circles', q: 'Which orange circle is bigger?', o: ['Left', 'Right', 'They’re the same'], a: 2, kind: 'trick',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Two orange circles with different surroundings"><rect width="300" height="200" fill="#fff"/>${U.range(6).map(k => `<circle cx="${(95 + 55 * Math.cos(k * TAU / 6)).toFixed(1)}" cy="${(100 + 55 * Math.sin(k * TAU / 6)).toFixed(1)}" r="26" fill="#8A94AE"/>`).join('')}<circle cx="95" cy="100" r="17" fill="#FF7A2F"/>${U.range(8).map(k => `<circle cx="${(228 + 31 * Math.cos(k * TAU / 8)).toFixed(1)}" cy="${(100 + 31 * Math.sin(k * TAU / 8)).toFixed(1)}" r="8" fill="#8A94AE"/>`).join('')}<circle cx="228" cy="100" r="17" fill="#FF7A2F"/></svg>`,
    after: 'Same size! Your brain judges size by comparing with the neighbors. This is the Ebbinghaus illusion.' },
  { id: 'grid', q: 'Do you see faint gray dots where the white lines cross?', o: ['Yes', 'No', 'Sort of'], kind: 'any',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Grid of black squares with white lines"><rect width="300" height="200" fill="#fff"/>${U.range(24).map(k => `<rect x="${13 + (k % 6) * 47}" y="${10 + Math.floor(k / 6) * 47}" width="38" height="38" fill="#111"/>`).join('')}</svg>`,
    after: 'Most people do, but there are no dots! This is the Hermann grid. It comes from how your visual system compares light and dark nearby.' },
  { id: 'cafe', q: 'Are the long gray lines straight and parallel?', o: ['Yes, parallel', 'No, they slope'], a: 0, kind: 'trick',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Rows of black and white tiles">${cafe()}</svg>`,
    after: 'They are perfectly straight and parallel! The shifted tiles make them look tilted. This is the café wall illusion.' },
  { id: 'ponzo', q: 'Which yellow bar is longer?', o: ['Top', 'Bottom', 'They’re the same'], a: 2, kind: 'trick',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Two yellow bars on train tracks"><rect width="300" height="200" fill="#EAF6FF"/><path d="M60 200 L140 10 M240 200 L160 10" stroke="#5B4636" stroke-width="5"/>${U.range(9).map(k => { const y = 190 - k * 21, w = 178 - k * 18; return `<rect x="${150 - w / 2}" y="${y}" width="${w}" height="5" fill="#A0673A"/>`; }).join('')}<rect x="110" y="50" width="80" height="12" rx="3" fill="#FFC93C" stroke="#B98A00" stroke-width="2"/><rect x="110" y="150" width="80" height="12" rx="3" fill="#FFC93C" stroke="#B98A00" stroke-width="2"/></svg>`,
    after: 'They’re the same! The tracks make the top bar look farther away, so your brain thinks it must be bigger. This is the Ponzo illusion.' },
  { id: 'shade', q: 'Are the two small squares the same gray?', o: ['Yes, the same', 'No, the left is darker', 'No, the right is darker'], a: 0, kind: 'trick',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Two gray squares on a dark-to-light background"><defs><linearGradient id="oiG" x1="0" x2="1"><stop offset="0" stop-color="#111"/><stop offset="1" stop-color="#F4F4F4"/></linearGradient></defs><rect width="300" height="200" fill="url(#oiG)"/><rect x="40" y="70" width="60" height="60" fill="#808080"/><rect x="200" y="70" width="60" height="60" fill="#808080"/></svg>`,
    after: 'Exactly the same gray! Your brain judges brightness against the background, so the left one looks lighter.' },
  { id: 'hidden', q: 'Look closely, or squint. What word is hiding here?', o: ['BRAIN', 'TRAIN', 'GRAIN', 'DRAIN'], a: 0, kind: 'trick',
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Striped pattern with a hidden word"><defs><pattern id="oiV" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="8" fill="#1B2547"/></pattern><pattern id="oiH" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="4" fill="#1B2547"/></pattern></defs><rect width="300" height="200" fill="#fff"/><rect width="300" height="200" fill="url(#oiV)"/><text x="150" y="128" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="78" fill="#fff">BRAIN</text><text x="150" y="128" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="78" fill="url(#oiH)">BRAIN</text></svg>`,
    after: 'BRAIN! Changing the stripe direction is enough for your brain to find the edges of the letters.' },
  { id: 'after', q: 'Stare at the dot in the middle until the timer ends. Don’t look away!', kind: 'afterimage', o: ['Red or pink', 'Green', 'Blue', 'I didn’t see anything'],
    svg: `<svg viewBox="0 0 300 200" role="img" aria-label="Cyan heart on a black background"><rect width="300" height="200" fill="#000"/><path d="M150 168 C70 120 60 70 100 50 C125 38 145 55 150 70 C155 55 175 38 200 50 C240 70 230 120 150 168Z" fill="#00E5E5"/><circle cx="150" cy="95" r="4" fill="#fff"/></svg>`,
    blank: `<svg viewBox="0 0 300 200" role="img" aria-label="Plain white space"><rect width="300" height="200" fill="#fff"/><circle cx="150" cy="95" r="4" fill="#888"/></svg>`,
    after: 'Most people see a red or pink heart! Tired color cells in your eyes create an afterimage in the opposite color.' }
];
const PERSONAS = {
  'A vase|A duck': ['Detail Detective', 'You spot objects and small details first.'],
  'A vase|A rabbit': ['Big-Picture Builder', 'You see the whole shape before the pieces.'],
  'Two faces|A duck': ['Friendly Observer', 'Faces jump out at you. People-watching is your thing.'],
  'Two faces|A rabbit': ['Daydream Artist', 'Your brain loves a playful second look.']
};
MBG.register('optical-illusions', {
  run(el, ctx) {
    let i = 0, score = 0, right = 0; const picks = {};
    function show() {
      const it = SEE[i]; ctx.progress(`Picture ${i + 1}/${SEE.length}`);
      el.innerHTML = `<p class="big-q">${U.esc(it.q)}</p><div class="oi-fig" id="oiFig">${it.svg}</div><div id="oiAns" style="width:100%;display:grid;justify-items:center;gap:12px"></div><div class="oi-after" id="oiAfter" hidden></div>`;
      const ans = U.$('#oiAns', el);
      const opts = () => { ans.innerHTML = `<div class="opts">${it.o.map((o, k) => `<button class="opt" data-k="${k}">${U.esc(o)}</button>`).join('')}</div>`; };
      if (it.kind === 'afterimage') {
        let n = 15; ans.innerHTML = `<div class="oi-count" id="oiCount">${n}</div>`;
        const t = ctx.every(1000, () => { n--; const c = U.$('#oiCount', el); if (c) c.textContent = n; if (n <= 0) { clearInterval(t); U.$('#oiFig', el).innerHTML = it.blank; ctx.sfx('pop'); ctx.after(400, () => { U.$('#oiAns', el).insertAdjacentHTML('afterbegin', '<p class="tip">Keep looking at the dot. What color is the heart now?</p>'); opts(); bind(); U.$('#oiCount', el).remove(); }); } });
      } else { opts(); bind(); }
      function bind() {
        ans.querySelector('.opts').addEventListener('click', e => {
          const b = e.target.closest('.opt'); if (!b || b.disabled) return; const k = +b.dataset.k;
          U.$$('.opt', ans).forEach(x => x.disabled = true);
          if (it.kind === 'ambig') { picks[it.id] = it.o[k]; b.classList.add('picked'); score += 100; ctx.sfx('pop'); }
          else if (it.kind === 'trick') { if (k === it.a) { right++; score += 150; b.classList.add('right'); ctx.sfx('good'); } else { score += 50; b.classList.add('wrong'); U.$$('.opt', ans)[it.a].classList.add('right'); ctx.sfx('pop'); } }
          else { b.classList.add('picked'); score += 100; ctx.sfx('pop'); }
          ctx.score(score); i++;
          const a = U.$('#oiAfter', el); a.hidden = false;
          a.innerHTML = `<div class="fact"><b>What’s going on</b><p>${U.esc(it.after)}</p></div><button class="cbtn orange" id="oiNext">${i < SEE.length ? 'Next picture ▶' : 'See my result'}</button>`;
          ctx.say(it.after.split('!')[0] + '!', 'wow');
          const nb = U.$('#oiNext', el); nb.focus(); nb.addEventListener('click', () => { if (i < SEE.length) show(); else end(); });
        });
      }
    }
    function end() {
      const p = PERSONAS[`${picks.vase}|${picks.duck}`] || PERSONAS['A vase|A rabbit'];
      const tricks = SEE.filter(s => s.kind === 'trick').length;
      ctx.end({ score, persona: p[0], personaText: p[1], stats: [['Tricks you saw through', `${right}/${tricks}`], ['First saw', `${picks.vase || '–'}, ${(picks.duck || '–').toLowerCase()}`]], fact: 'Your brain is always making its best guess about what your eyes see. Illusions show those guesses in action.' });
    }
    show();
  }
});
})();
