/* Picture Swap Jigsaw: tap two pieces to swap them until the picture is whole. Scenes are original SVG art. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('picture-swap', `
.ps-board{display:grid;gap:3px;background:#1B2547;border-radius:16px;padding:6px;box-shadow:0 6px 0 #0D1433;position:relative}
.ps-piece{border:0;padding:0;border-radius:6px;background-repeat:no-repeat;position:relative;transition:transform .12s;min-width:0}
.ps-piece.sel{transform:scale(.9);box-shadow:0 0 0 4px #FFC93C}
.ps-piece.ok::after{content:"✓";position:absolute;right:3px;bottom:2px;font-size:.7rem;color:#fff;background:rgba(34,184,101,.85);border-radius:50%;width:16px;height:16px;display:grid;place-items:center;font-weight:700}
.ps-piece .num{position:absolute;left:3px;top:2px;font:700 .7rem var(--font-display);color:#fff;text-shadow:0 1px 2px #000}
.ps-peek{position:absolute;inset:6px;border-radius:12px;background-size:cover;z-index:3}
`);
const nuriMini = () => MBG.art.nuri({ mood: 'happy', static: true }).replace('<svg class="nuri-svg"', '<svg x="110" y="150" width="90" height="90"');
const SCENES = [
  () => `<rect width="300" height="300" fill="#8ED8FF"/><circle cx="240" cy="60" r="34" fill="#FFD23F"/><g fill="#fff"><ellipse cx="70" cy="60" rx="34" ry="14"/><ellipse cx="95" cy="52" rx="24" ry="14"/></g><path d="M0 200 Q80 150 150 190 T300 175 V300 H0z" fill="#5BCB6A"/><path d="M0 240 Q90 210 170 245 T300 235 V300 H0z" fill="#2E9E4F"/><rect x="40" y="140" width="18" height="60" fill="#8B5A2B"/><circle cx="49" cy="128" r="30" fill="#2BA84A"/><circle cx="34" cy="140" r="18" fill="#3BBF5A"/>${nuriMini()}<g fill="#FF5C93"><circle cx="230" cy="250" r="6"/><circle cx="255" cy="262" r="6"/><circle cx="210" cy="268" r="6"/></g>`,
  () => `<rect width="300" height="300" fill="#FFE7A8"/><rect width="300" height="150" fill="#7FD3F7"/><circle cx="60" cy="50" r="28" fill="#FFB938"/><path d="M0 150 Q40 140 80 150 T160 150 T240 150 T320 150 V190 H0z" fill="#2E8BD8"/><path d="M0 170 Q40 160 80 170 T160 170 T240 170 T320 170 V195 H0z" fill="#56B6F0"/><path d="M190 110 L270 110 L230 70z" fill="#FF4D5E"/><rect x="228" y="110" width="4" height="120" fill="#8B5A2B"/><circle cx="90" cy="240" r="24" fill="#fff"/><path d="M66 240 a24 24 0 0 1 48 0z" fill="#FF4D5E"/><path d="M90 216 a24 24 0 0 1 0 48" fill="#3D8BFF" opacity=".7"/><text x="200" y="275" font-size="40">🐚</text>`,
  () => `<rect width="300" height="300" fill="#1B2A5A"/>${U.range(40).map(i => `<circle cx="${(i * 73) % 300}" cy="${(i * 37) % 170}" r="${i % 3 + 1}" fill="#fff" opacity=".8"/>`).join('')}<circle cx="230" cy="70" r="36" fill="#FFF3C4"/><circle cx="246" cy="60" r="32" fill="#1B2A5A"/><path d="M0 230 Q150 200 300 230 V300 H0z" fill="#22335F"/><rect x="70" y="170" width="110" height="80" fill="#E8B36A"/><path d="M60 175 L125 120 L190 175z" fill="#C0392B"/><rect x="90" y="190" width="24" height="24" fill="#FFE07A"/><rect x="136" y="190" width="24" height="24" fill="#FFE07A"/><rect x="113" y="220" width="24" height="30" fill="#8B5A2B"/>`,
  () => `<rect width="300" height="300" fill="#CFF5D7"/><rect y="200" width="300" height="100" fill="#7BCB5B"/>${U.range(6).map(i => `<rect x="${10 + i * 50}" y="150" width="14" height="80" fill="#fff"/><path d="M${10 + i * 50} 150 l7 -12 l7 12z" fill="#fff"/>`).join('')}<rect x="0" y="170" width="300" height="10" fill="#fff"/>${[['#FF4D5E', 40, 230], ['#FFC93C', 100, 250], ['#9B5CF6', 160, 228], ['#FF5CA8', 220, 252], ['#3D8BFF', 270, 232]].map(f => `<line x1="${f[1]}" y1="${f[2]}" x2="${f[1]}" y2="${f[2] + 40}" stroke="#2E9E4F" stroke-width="4"/><g fill="${f[0]}">${U.range(5).map(k => `<circle cx="${f[1] + 10 * Math.cos(k * 1.256)}" cy="${f[2] + 10 * Math.sin(k * 1.256)}" r="8"/>`).join('')}</g><circle cx="${f[1]}" cy="${f[2]}" r="6" fill="#FFE07A"/>`).join('')}<text x="190" y="90" font-size="46">🐝</text><circle cx="60" cy="60" r="30" fill="#FFD23F"/>`,
  () => `<rect width="300" height="300" fill="#FFF3E0"/><ellipse cx="150" cy="235" rx="120" ry="30" fill="#E8B36A"/><path d="M30 220 Q150 330 270 220z" fill="#D9934A"/><circle cx="110" cy="190" r="36" fill="#FF4D5E"/><rect x="108" y="146" width="5" height="16" fill="#6B4226"/><ellipse cx="124" cy="150" rx="12" ry="6" fill="#2BC46B"/><circle cx="185" cy="185" r="38" fill="#FF8A1F"/><path d="M140 200 Q190 140 240 190" stroke="#FFC93C" stroke-width="22" fill="none" stroke-linecap="round"/>${U.range(7).map(i => `<circle cx="${80 + (i % 4) * 14}" cy="${150 + Math.floor(i / 4) * 14}" r="8" fill="#7B4BC4"/>`).join('')}<text x="20" y="60" font-family="'Saira Condensed',sans-serif" font-weight="700" font-size="28" fill="#D9581A">Eat the rainbow!</text>`,
  () => `<rect width="300" height="300" fill="#BDE6FF"/><path d="M0 230 L70 130 L130 210 L190 110 L300 240 V300 H0z" fill="#7A8FB8"/><path d="M190 110 L170 140 L200 135 L215 150 L230 140z" fill="#fff"/><path d="M0 260 Q150 230 300 260 V300 H0z" fill="#5BCB6A"/>${[['#FF4D5E', 80, 70], ['#FFC93C', 160, 50], ['#9B5CF6', 240, 90]].map(b => `<ellipse cx="${b[1]}" cy="${b[2]}" rx="26" ry="32" fill="${b[0]}"/><path d="M${b[1] - 10} ${b[2] + 28} L${b[1] - 6} ${b[2] + 46} M${b[1] + 10} ${b[2] + 28} L${b[1] + 6} ${b[2] + 46}" stroke="#6B4226" stroke-width="2"/><rect x="${b[1] - 8}" y="${b[2] + 46}" width="16" height="12" fill="#A0673A"/>`).join('')}`
];
MBG.register('picture-swap', {
  run(el, ctx) {
    const L = ctx.level, n = L <= 3 ? 3 : L <= 10 ? 4 : L <= 20 ? 5 : 6, N = n * n;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">${SCENES[(L - 1) % SCENES.length]()}</svg>`;
    const url = `url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/'/g, '%27')}')`;
    let perm; do { perm = U.shuffle(U.range(N), ctx.rng); } while (perm.filter((v, i) => v === i).length > Math.floor(N / 4));
    const cycles = (() => { const seen = new Array(N).fill(false); let c = 0; for (let i = 0; i < N; i++) { if (seen[i]) continue; c++; let j = i; while (!seen[j]) { seen[j] = true; j = perm[j]; } } return c; })();
    const minSwaps = N - cycles; let swaps = 0, sel = null, showNums = false;
    el.innerHTML = `<div class="hud-row"><span class="pill" id="psSwaps">Swaps 0</span><span class="pill">Best: ${minSwaps}</span></div>
      <div class="board-sq ps-board" id="psBoard" style="grid-template-columns:repeat(${n},1fr);width:min(100%,460px,calc(100dvh - 290px))"></div>
      <div class="toolbar"><button class="cbtn blue small" id="psPeek">👁 Peek</button><button class="cbtn white small" id="psNums">#️⃣ Numbers</button></div>`;
    const board = U.$('#psBoard', el);
    function render() {
      board.innerHTML = perm.map((v, i) => `<button class="ps-piece ${sel === i ? 'sel' : ''} ${v === i ? 'ok' : ''}" data-i="${i}" style="background-image:${url};background-size:${n * 100}% ${n * 100}%;background-position:${(v % n) / (n - 1) * 100}% ${Math.floor(v / n) / (n - 1) * 100}%" aria-label="Piece ${v + 1}${v === i ? ', in place' : ''}">${showNums ? `<span class="num">${v + 1}</span>` : ''}</button>`).join('');
      U.$('#psSwaps', el).textContent = 'Swaps ' + swaps; ctx.progress(`${perm.filter((v, i) => v === i).length}/${N} in place`);
    }
    board.addEventListener('click', e => {
      const b = e.target.closest('.ps-piece'); if (!b) return; const i = +b.dataset.i;
      if (sel === null) { sel = i; ctx.sfx('pop'); }
      else if (sel === i) sel = null;
      else { [perm[sel], perm[i]] = [perm[i], perm[sel]]; swaps++; ctx.sfx(perm[i] === i || perm[sel] === sel ? 'good' : 'click'); sel = null; }
      render();
      if (perm.every((v, k) => v === k)) { ctx.sfx('level'); const stars = swaps <= minSwaps ? 3 : swaps <= minSwaps + 3 ? 2 : 1; ctx.after(500, () => ctx.win({ stars, score: N * 12 + Math.max(0, 150 - (swaps - minSwaps) * 15), stats: [['Swaps', swaps], ['Best possible', minSwaps]] })); }
    });
    const peek = U.$('#psPeek', el); let pk = null;
    peek.addEventListener('click', () => { if (pk) { pk.remove(); pk = null; peek.textContent = '👁 Peek'; return; } pk = U.h(`<div class="ps-peek" style="background-image:${url}"></div>`); board.appendChild(pk); peek.textContent = '🙈 Hide'; ctx.after(2500, () => { if (pk) { pk.remove(); pk = null; peek.textContent = '👁 Peek'; } }); });
    U.$('#psNums', el).addEventListener('click', () => { showNums = !showNums; render(); });
    render();
  }
});
})();
