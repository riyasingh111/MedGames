/* Color Vision Check (just for fun): dot plates drawn on the fly. Not a medical test. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('color-vision', `
.cv-plate{width:min(340px,80vw,calc(100dvh - 330px));min-width:220px;aspect-ratio:1;border-radius:50%;background:var(--card);box-shadow:0 6px 0 var(--edge);display:block}
.cv-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(440px,100%)}
`);
// Each plate type: [inside colors, outside colors]. Inside and outside have similar brightness on purpose.
const TYPES = {
  control: [['#E07A2E', '#D86A28', '#E8873A'], ['#9A9A9A', '#A8A8A8', '#8C8C8C', '#B4B4B4']],
  rg: [['#D9634A', '#E07A55', '#CF5D3F', '#E2865E'], ['#8FA65A', '#9DAF63', '#7E9A4E', '#A9B86E']],
  rg2: [['#C8A04A', '#BE9343', '#D2AA55'], ['#B58A63', '#C0956B', '#A97E58']],
  by: [['#6E7FD1', '#7A8BDB', '#6474C4'], ['#5FA88A', '#6BB394', '#56A080']]
};
function drawPlate(cv, num, type, rng) {
  const S = 340, d = Math.min(2, window.devicePixelRatio || 1); cv.width = S * d; cv.height = S * d; const c = cv.getContext('2d'); c.scale(d, d);
  const m = document.createElement('canvas'); m.width = S; m.height = S; const mc = m.getContext('2d');
  mc.fillStyle = '#000'; mc.font = `700 ${num > 9 ? 150 : 190}px Arial, Helvetica, sans-serif`; mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.fillText(String(num), S / 2, S / 2 + 8);
  const mask = mc.getImageData(0, 0, S, S).data; const inside = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < S && y < S && mask[(y * S + x) * 4 + 3] > 128; };
  const R = S / 2 - 6, dots = [], cell = 24, grid = new Map(); const key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  c.fillStyle = '#F7F3EA'; c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); c.fill();
  for (let t = 0; t < 9000 && dots.length < 900; t++) {
    const r = 3 + rng() * 8, a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * (R - r), x = S / 2 + Math.cos(a) * rr, y = S / 2 + Math.sin(a) * rr;
    let ok = true; const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) { const arr = grid.get(`${gx + i},${gy + j}`); if (arr) for (const q of arr) if (Math.hypot(q.x - x, q.y - y) < q.r + r + 1.2) { ok = false; break; } }
    if (!ok) continue; const dot = { x, y, r }; dots.push(dot); const k = key(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(dot);
  }
  const [inC, outC] = TYPES[type];
  dots.forEach(p => { const isIn = inside(p.x, p.y) || inside(p.x + p.r * .5, p.y) || inside(p.x - p.r * .5, p.y); c.fillStyle = (isIn ? inC : outC)[Math.floor(rng() * (isIn ? inC : outC).length)]; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); });
}
MBG.register('color-vision', {
  run(el, ctx) {
    const plan = ['control', 'rg', 'rg', 'rg2', 'rg', 'by', 'rg2', 'rg', 'by', 'rg'];
    let i = 0, score = 0; const res = { control: 0, rg: 0, by: 0 }, tot = { control: 0, rg: 0, by: 0 };
    function show() {
      const type = plan[i], group = type.startsWith('rg') ? 'rg' : type; tot[group]++;
      let num = U.int(2, 9, ctx.rng); if (ctx.rng() < .5) num = U.int(12, 98, ctx.rng); if (num % 10 === 0) num++;
      const decoys = new Set(); while (decoys.size < 2) { const x = num > 9 ? U.int(12, 98, ctx.rng) : U.int(2, 9, ctx.rng); if (x !== num) decoys.add(x); }
      const opts = U.shuffle([num, ...decoys], ctx.rng).map(String).concat(['I don’t see a number']);
      ctx.progress(`Plate ${i + 1}/${plan.length}`);
      el.innerHTML = `<p class="tip">What number do you see?</p><canvas class="cv-plate" id="cvP" role="img" aria-label="Dot plate ${i + 1}"></canvas><div class="cv-opts">${opts.map(o => `<button class="opt" data-v="${o}">${o}</button>`).join('')}</div><p class="fine">Just for fun, not a medical test.</p>`;
      drawPlate(U.$('#cvP', el), num, type, ctx.rng);
      el.querySelector('.cv-opts').addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b) return; const ok = b.dataset.v === String(num);
        U.$$('.opt', el).forEach(x => x.disabled = true); b.classList.add(ok ? 'right' : 'picked');
        if (ok) { res[group]++; score += 100; ctx.score(score); }
        ctx.sfx('pop'); i++; ctx.after(500, () => { if (i < plan.length) show(); else finish(); });
      }, { once: true });
    }
    function finish() {
      const total = res.control + res.rg + res.by; let msg;
      if (total >= 9) msg = 'Great spotting! Your eyes and your screen make a good team.';
      else if (res.rg <= tot.rg - 2) msg = 'Some of the red-green plates were tricky for you. Screens and lighting vary a lot. If colors often look alike to you, an eye doctor can check properly.';
      else if (res.by <= tot.by - 1) msg = 'The blue plates were tricky. Screen settings like night mode can make these harder.';
      else msg = 'Nice job! A few plates were tricky, which is common on screens.';
      ctx.end({ score, title: `You spotted ${total} of ${plan.length}`, stats: [['Warm-up plate', `${res.control}/${tot.control}`], ['Red-green plates', `${res.rg}/${tot.rg}`], ['Blue plates', `${res.by}/${tot.by}`]], fact: msg + ' About 1 in 12 men and 1 in 200 women see some colors differently.' });
    }
    show();
  }
});
})();
