/* Ball Sort Puzzle: tap a tube to lift its top ball, tap another to drop it. One color per tube to win. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('ball-sort', `
.bs-wrap{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,2.4vw,18px);width:100%;max-width:640px;padding-top:34px}
.bs-tube{--bw:clamp(34px,9vw,48px);width:calc(var(--bw) + 12px);height:calc(var(--bw) * var(--cap,4) + 30px);border:0;padding:6px;border-radius:0 0 30px 30px;
  background:linear-gradient(90deg,rgba(255,255,255,.55),rgba(255,255,255,.25) 40%,rgba(255,255,255,.6));box-shadow:inset 0 0 0 3px rgba(61,123,255,.35),0 5px 0 rgba(27,37,71,.12);
  display:flex;flex-direction:column-reverse;align-items:center;gap:2px;position:relative;transition:transform .15s}
.bs-tube::before{content:"";position:absolute;top:-6px;left:-4px;right:-4px;height:10px;border-radius:6px;background:rgba(61,123,255,.35)}
.bs-tube.sel{transform:translateY(-4px);box-shadow:inset 0 0 0 3px var(--orange),0 5px 0 rgba(27,37,71,.12)}
.bs-tube.done{box-shadow:inset 0 0 0 3px var(--good),0 5px 0 rgba(27,37,71,.12)}
.bs-ball{width:var(--bw);height:var(--bw);border-radius:50%;flex:none;position:relative;display:grid;place-items:center;color:rgba(255,255,255,.9);font-size:calc(var(--bw)*.38);font-weight:700;
  background:radial-gradient(circle at 34% 30%,#fff 0 8%,var(--c) 30%,color-mix(in srgb,var(--c) 70%,#000) 100%);box-shadow:inset 0 -3px 6px rgba(0,0,0,.18);transition:transform .18s ease-out}
.bs-ball.hid{--c:#5A6788}
.bs-ball.up{transform:translateY(calc(var(--lift) * -1))}
body.shapes-off .bs-ball{font-size:0}
@media (prefers-reduced-motion:reduce){.bs-ball,.bs-tube{transition:none}}
`);
MBG.register('ball-sort', {
  run(el, ctx) {
    const L = ctx.level || 1, n = Math.min(12, 2 + Math.ceil(L / 3));
    const kind = L >= 10 && L % 5 === 0 ? 'mystery' : L >= 14 && L % 4 === 2 ? 'tall' : L >= 6 && L % 6 === 0 ? 'tight' : '';
    const CAP = kind === 'tall' ? 5 : 4, LABEL = { mystery: 'Mystery balls', tall: 'Tall tubes', tight: 'Only one empty tube' };
    const cols = MBG.art.ballColors, shapes = MBG.art.ballShapes;
    let tubes = MBG.sortLevel(kind === 'tight' ? Math.min(n, 5) : n, CAP, kind === 'tight' ? 1 : 2, ctx.rng), hid = tubes.map(t => t.map((_, k) => kind === 'mystery' && k < t.length - 1));
    const nc = tubes.filter(t => t.length).length;
    const start = tubes.map(t => t.slice()), startHid = hid.map(t => t.slice());
    let sel = null, moves = 0, undos = 0, extra = 0; const hist = [];
    el.innerHTML = `<div class="hud-row"><span class="pill" id="bsMoves">Moves 0</span><span class="pill">${nc} colors</span>${kind ? `<span class="pill">${LABEL[kind]}</span>` : ""}</div>
      <div class="bs-wrap" id="bsWrap"></div>
      <div class="toolbar"><button class="cbtn white small" id="bsUndo">↶ Undo</button><button class="cbtn white small" id="bsRestart">↻ Restart</button><button class="cbtn yellow small" id="bsExtra">+ Extra tube</button></div>`;
    const wrap = U.$('#bsWrap', el);
    const solved = t => t.length === 0 || (t.length === CAP && t.every(b => b === t[0]));
    function render() {
      wrap.innerHTML = tubes.map((t, i) => `<button class="bs-tube ${sel === i ? 'sel' : ''} ${t.length === CAP && solved(t) ? 'done' : ''}" data-i="${i}" style="--cap:${CAP}" aria-label="Tube ${i + 1}: ${t.length ? t.length + ' balls' : 'empty'}${sel === i ? ', selected' : ''}">${t.map((b, k) => `<span class="bs-ball ${hid[i][k] ? 'hid' : ''} ${sel === i && k === t.length - 1 ? 'up' : ''}" style="${hid[i][k] ? "" : `--c:${cols[b]};`}--lift:${(CAP - t.length) * 1 + 1}0px">${hid[i][k] ? "?" : shapes[b]}</span>`).join('')}</button>`).join('');
      U.$('#bsMoves', el).textContent = 'Moves ' + moves;
      ctx.progress(`${tubes.filter(t => t.length === CAP && solved(t)).length}/${nc} tubes sorted`);
    }
    wrap.addEventListener('click', e => {
      const b = e.target.closest('.bs-tube'); if (!b) return; const i = +b.dataset.i;
      if (sel === null) { if (tubes[i].length) { sel = i; ctx.sfx('pop'); } }
      else if (sel === i) sel = null;
      else {
        const from = tubes[sel], to = tubes[i], ball = from[from.length - 1];
        if (to.length < CAP && (!to.length || to[to.length - 1] === ball)) {
          hist.push([tubes.map(t => t.slice()), hid.map(t => t.slice())]); to.push(from.pop()); hid[i].push(false); hid[sel].pop(); if (hid[sel].length) hid[sel][hid[sel].length - 1] = false; moves++; ctx.sfx('click');
          if (to.length === CAP && solved(to)) { ctx.sfx('good'); ctx.cheer(); }
          sel = null;
        } else { ctx.sfx('bad'); sel = tubes[i].length ? i : null; }
      }
      render();
      if (tubes.every(solved)) {
        const stars = extra ? 1 : undos > 2 ? 2 : 3;
        ctx.after(450, () => ctx.win({ stars, score: nc * 60 + (kind ? 80 : 0) + Math.max(0, 400 - moves * 3), stats: [['Moves', moves], ['Colors', nc]] }));
      }
    });
    U.$('#bsUndo', el).addEventListener('click', () => { if (!hist.length) return; [tubes, hid] = hist.pop(); undos++; sel = null; ctx.sfx('swoosh'); render(); });
    U.$('#bsRestart', el).addEventListener('click', () => { tubes = start.map(t => t.slice()); hid = startHid.map(t => t.slice()); hist.length = 0; moves = 0; sel = null; render(); });
    U.$('#bsExtra', el).addEventListener('click', e => { if (extra) return; const btn = e.currentTarget; ctx.bonus({ name: 'extra_tube', title: 'Extra tube', text: 'Watch a short ad to add one empty tube to this level.', button: '▶ Watch ad, get a tube', give: () => { if (extra) return; extra = 1; hist.length = 0; tubes.push([]); start.push([]); hid.push([]); startHid.push([]); btn.disabled = true; ctx.toast('Extra tube added (max 1 star this level)'); render(); } }); });
    render();
  }
});
})();
