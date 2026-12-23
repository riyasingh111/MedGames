/* Water Sort Lab: pour colored liquids between flasks until every flask holds one liquid.
   From level 8 some layers are hidden, from level 15 flasks hold five layers. Every level is checked to be solvable. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('chem-sort', `
.ch-wrap{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(10px,3vw,22px) clamp(8px,2.6vw,20px);width:100%;max-width:640px;padding-top:26px}
.ch-t{--w:clamp(40px,11vw,56px);--u:clamp(25px,6.4vw,34px);position:relative;border:0;background:none;padding:0;width:var(--w);height:calc(var(--u)*var(--cap) + 26px);transition:transform .18s}
.ch-t.sel{transform:translateY(-14px)}
.ch-g{position:absolute;inset:8px 0 0;border:3px solid var(--glass);border-top:0;border-radius:6px 6px 22px 22px;overflow:hidden;display:flex;flex-direction:column-reverse;background:var(--glass-bg)}
.ch-t{--glass:#8FA6C8;--glass-bg:rgba(255,255,255,.5)}
html[data-theme="dark"] .ch-t{--glass:#7187AE;--glass-bg:rgba(255,255,255,.06)}
.ch-t::before{content:"";position:absolute;left:-4px;right:-4px;top:3px;height:8px;border-radius:5px;background:var(--glass)}
.ch-t.sel{--glass:var(--mi-red)}.ch-t.done{--glass:var(--green)}
.ch-l{height:var(--u);flex:none;background:var(--c);display:grid;place-items:center;font:700 .74rem/1 var(--font-display);color:rgba(255,255,255,.95);text-shadow:0 0 3px rgba(0,0,0,.95),0 0 2px rgba(0,0,0,.9),0 1px 2px rgba(0,0,0,.8);position:relative}
.ch-l.top::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:rgba(255,255,255,.45)}
.ch-l.hid{--c:#4A5672}
.ch-l.in{animation:chin .28s ease-out both;transform-origin:bottom}
@keyframes chin{from{height:0}to{height:var(--u)}}
.ch-t.done::after{content:"✓";position:absolute;top:-22px;left:0;right:0;text-align:center;color:var(--good);font:700 1rem var(--font-display)}
.ch-legend{min-height:1.4em;color:var(--ink-2);font-weight:700}
@media (prefers-reduced-motion:reduce){.ch-t{transition:none}.ch-l.in{animation:none}}
`);
const LIQ = [['Cu', 'Copper sulfate', '#2F7BE8'], ['Fe', 'Iron solution', '#E8842B'], ['I', 'Iodine', '#7A2E1F'], ['Cl', 'Chlorophyll', '#2FA84F'], ['K', 'Permanganate', '#A02BC4'], ['S', 'Sulfur mix', '#E9C21D'], ['B', 'Beet juice', '#DB2E63'], ['Ni', 'Nickel sulfate', '#14A58F'], ['Co', 'Cobalt solution', '#FF86B4'], ['M', 'Methylene blue', '#1B3A9C'], ['Li', 'Lime water', '#A9D94A'], ['Ag', 'Silver mix', '#8794AC']];
MBG.register('chem-sort', {
  run(el, ctx) {
    const L = ctx.level || 1, CAP = L >= 15 && L % 3 === 0 ? 5 : 4, n = Math.min(12, L === 1 ? 2 : 2 + Math.ceil(L / 3)), mystery = L >= 8 && L % 2 === 0;
    let tubes = MBG.sortLevel(n, CAP, 2, ctx.rng); const pick = U.shuffle(LIQ, ctx.rng).slice(0, n);
    let hid = tubes.map(t => t.map((_, k) => mystery && k < t.length - 1)); const start = JSON.stringify([tubes, hid]);
    let sel = null, moves = 0, undos = 0, extra = 0, hist = [], fresh = null, over = false;
    el.innerHTML = `<div class="hud-row"><span class="pill" id="chM"></span><span class="pill">${n} liquids</span>${mystery ? '<span class="pill">Hidden layers</span>' : ''}</div><div class="ch-wrap" id="chW"></div><p class="ch-legend" id="chN" aria-live="polite"></p>
      <div class="toolbar"><button class="cbtn white small" id="chU">↶ Undo</button><button class="cbtn white small" id="chR">↻ Restart</button><button class="cbtn yellow small" id="chX">+ Extra flask</button></div>`;
    const wrap = U.$('#chW', el), full = t => t.length === CAP && t.every(b => b === t[0]);
    const doneT = i => full(tubes[i]) && !hid[i].some(Boolean);
    function render() {
      wrap.innerHTML = tubes.map((t, i) => `<button class="ch-t ${sel === i ? 'sel' : ''} ${doneT(i) ? 'done' : ''}" style="--cap:${CAP}" data-i="${i}" aria-label="Flask ${i + 1}: ${t.length ? t.map((b, k) => hid[i][k] ? 'hidden' : pick[b][1]).reverse().join(', ') : 'empty'}${sel === i ? ', selected' : ''}"><span class="ch-g">${t.map((b, k) => `<span class="ch-l ${hid[i][k] ? 'hid' : ''} ${k === t.length - 1 ? 'top' : ''} ${fresh && fresh[0] === i && k >= fresh[1] ? 'in' : ''}" style="${hid[i][k] ? '' : `--c:${pick[b][2]}`}">${hid[i][k] ? '?' : MBG.state.settings.shapes ? pick[b][0] : ''}</span>`).join('')}</span></button>`).join('');
      fresh = null; U.$('#chM', el).textContent = 'Pours ' + moves; ctx.progress(`${tubes.filter((_, i) => doneT(i)).length}/${n} flasks`); U.$('#chU', el).disabled = !hist.length;
    }
    const snap = () => JSON.stringify([tubes, hid]);
    wrap.addEventListener('click', e => {
      const b = e.target.closest('.ch-t'); if (!b || over) return; const i = +b.dataset.i;
      if (sel === null) { if (tubes[i].length && !doneT(i)) { sel = i; const c = tubes[i][tubes[i].length - 1]; U.$('#chN', el).textContent = pick[c][1]; ctx.sfx('pop'); } }
      else if (sel === i) sel = null;
      else {
        const f = tubes[sel], to = tubes[i], c = f[f.length - 1];
        if (to.length < CAP && (!to.length || (to[to.length - 1] === c && !hid[i][to.length - 1]))) {
          hist.push(snap()); const at = to.length; while (f.length && f[f.length - 1] === c && !hid[sel][f.length - 1] && to.length < CAP) { to.push(f.pop()); hid[i].push(hid[sel].pop()); }
          if (f.length) hid[sel][f.length - 1] = false; fresh = [i, at]; moves++; ctx.sfx('merge', to.length); if (doneT(i)) { ctx.sfx('good'); ctx.cheer(); U.$('#chN', el).textContent = pick[c][1] + ' is pure!'; } sel = null;
        } else { ctx.sfx('bad'); sel = tubes[i].length && !doneT(i) ? i : null; }
      }
      render();
      if (tubes.every((t, i) => !t.length || doneT(i))) { over = true; const score = n * 70 + Math.max(0, n * 45 - moves * 5) + (mystery ? 60 : 0); ctx.after(600, () => ctx.win({ stars: extra ? 1 : undos > 3 || moves > n * 5 ? 2 : 3, score, stats: [['Pours', moves], ['Liquids', n]] })); }
    });
    U.$('#chU', el).addEventListener('click', () => { if (!hist.length || over) return; [tubes, hid] = JSON.parse(hist.pop()); undos++; sel = null; ctx.sfx('swoosh'); render(); });
    U.$('#chR', el).addEventListener('click', () => { if (over) return; [tubes, hid] = JSON.parse(start); if (extra) { tubes.push([]); hid.push([]); } hist = []; moves = 0; sel = null; render(); });
    U.$('#chX', el).addEventListener('click', () => { if (extra || over) return; const btn = U.$('#chX', el); ctx.bonus({ name: 'extra_flask', title: 'Extra flask', text: 'Watch a short ad to add one empty flask to this level.', button: '▶ Watch ad, get a flask', give: () => { extra = 1; hist = []; tubes.push([]); hid.push([]); btn.disabled = true; ctx.toast('Extra flask added'); render(); } }); });
    render();
    if (MBG.debug) MBG.debug.sort = { get tubes() { return tubes; }, CAP };
  }
});
})();
