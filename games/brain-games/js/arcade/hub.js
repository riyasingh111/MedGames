/* Medindia Brain Games: hub page (brain map, filters, game cards, Brain Spin wheel, Daily Workout). */
(function(){
'use strict';
const MBG = window.MBG;
MBG.hubInit = function () {
  const { $, $$, esc, U } = Object.assign({ U: MBG.util }, MBG.util);
  const D = MBG.data, S = MBG.state;
  if (!$('#games')) return;

  /* thumbnails + badges */
  function paintCards() {
    $$('.gcard').forEach(c => {
      const id = c.dataset.id, m = MBG.meta(id), b = $('.gbadge', c); if (!b) return;
      if (m.levels) { const l = MBG.unlocked(id); b.textContent = l > 1 ? 'Level ' + l : 'Levels'; }
      else b.textContent = S.best[id] ? 'Best ' + S.best[id].toLocaleString('en-US') : m.minutes + ' min';
    });
    paintMap();
  }
  MBG.onClose = paintCards;

  /* cards are plain links to each game's own page (own SEO, reviews, leaderboard) */

  /* filters + brain map */
  let cat = 'all', q = '';
  function filter(c, announce) {
    cat = c;
    $$('.fchip').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === c));
    const words = q.toLowerCase().split(/\s+/).filter(Boolean); let hits = 0;
    $$('#games .gcard').forEach(card => { const f = card.dataset.find || ''; card.hidden = (c !== 'all' && card.dataset.cat !== c) || !words.every(w => f.includes(w)); if (!card.hidden) hits++; });
    const nh = $('#noHits'); if (nh) nh.hidden = hits > 0;
    $$('#games .mi-ad').forEach(a => { a.style.display = c === 'all' && !q ? '' : 'none'; });
    $('#games').classList.toggle('flat', c !== 'all' || !!q); paintMap();
    if (announce && c !== 'all') { const k = D.categories[c]; MBG.nuri.say(`${k.name} games! ${k.fact}`, 'wow'); }
  }
  function paintMap() {
    const br = $('#brain'); if (!br) return;
    br.classList.toggle('has-sel', cat !== 'all');
    $$('.region', br).forEach(r => {
      const c = r.dataset.cat, n = D.games.filter(g => g.category === c).length;
      r.classList.toggle('on', c === cat);
      r.setAttribute('aria-label', `${D.categories[c].name}: ${n} games`);
      const t = $('#n-' + c); if (t) t.textContent = n + ' games';
    });
  }
  $$('.fchip').forEach(b => b.addEventListener('click', () => { MBG.sfx('click'); filter(b.dataset.cat, true); }));
  const sb = $('#gameSearch');
  if (sb) sb.addEventListener('input', () => { q = sb.value.trim(); filter(q ? 'all' : cat); const f = $('.gstage'); if (f) f.hidden = !!q; });
  const brain = $('#brain');
  if (brain) {
    const go = r => { MBG.sfx('pop'); filter(r.dataset.cat, true); const g = $('#filters'); if (g) g.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' }); };
    brain.addEventListener('click', e => { const r = e.target.closest('.region'); if (r) go(r); });
    brain.addEventListener('keydown', e => { const r = e.target.closest('.region'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(r); } });
  }

  /* the big stage: one game at a time, changes by itself until you touch it */
  const slides = $$('.gs-slide'), rail = $$('.gs-rail button'); let at = 0, auto = 0;
  const show = i => { at = (i + slides.length) % slides.length; slides.forEach((x, k) => { const on = k === at; if (on || k === (at + 1) % slides.length) { const m = $('img', x); if (!m.getAttribute('src')) m.src = m.dataset.src; } x.classList.toggle('on', on); x.inert = !on; }); rail.forEach((b, k) => b.setAttribute('aria-pressed', k === at)); };
  if (slides.length > 1) {
    const stop = () => { clearInterval(auto); auto = 0; }, st = $('.gstage'); rail.forEach((b, k) => b.addEventListener('click', () => { stop(); MBG.sfx('click'); show(k); })); if (!U.reduced()) auto = setInterval(() => { if (!document.hidden) show(at + 1); }, 6500); setTimeout(() => show(0), 1500);
    let x0 = null; st.addEventListener('pointerdown', e => { x0 = e.clientX; }); st.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 45) { stop(); show(at + (e.clientX < x0 ? 1 : -1)); } x0 = null; }); st.addEventListener('pointercancel', () => { x0 = null; });
  }

  /* Daily Workout: three games picked by date */
  const dayN = Math.floor(Date.now() / 864e5);
  const r = U.rng(dayN);
  const playable = D.games.filter(g => !g.external);
  const poolA = playable.filter(g => ['memory', 'focus', 'speed'].includes(g.category));
  const poolB = playable.filter(g => ['words', 'vision'].includes(g.category));
  const poolC = playable.filter(g => ['logic', 'math'].includes(g.category) && !g.levels);
  const daily = [U.pick(poolA, r), U.pick(poolB, r), U.pick(poolC, r)].map(g => g.id);
  const dg = $('#dailyGames');
  if (dg) dg.innerHTML = daily.map(id => `<span title="${esc(MBG.meta(id).name)}">${MBG.art.thumb(id)}</span>`).join('');
  const startDaily = () => MBG.openGame(daily[0], { mode: 'quick', chain: { list: daily, idx: 0, total: 0 } });
  $$('[data-open="daily"]').forEach(b => b.addEventListener('click', startDaily));

  /* Brain Spin wheel */
  const cv = $('#wheel');
  if (cv) {
    const items = U.shuffle(D.games.filter(g => g.id !== 'talking-nuri' && !g.external)).slice(0, 10);
    const ctx = cv.getContext('2d'), TAU = Math.PI * 2, seg = TAU / items.length;
    const W = { a: -Math.PI / 2 - seg / 2, v: 0, spinning: false, last: -1, drag: null };
    const catCol = c => getComputedStyle(document.documentElement).getPropertyValue('--cat-' + c).trim() || '#3D8BFF';
    function size() { const d = window.devicePixelRatio || 1, s = cv.clientWidth; if (!s) return; cv.width = Math.round(s * d); cv.height = Math.round(s * d); draw(); }
    function draw() {
      const s = cv.width, c = s / 2, R = c * .95, d = window.devicePixelRatio || 1; ctx.clearRect(0, 0, s, s);
      ctx.beginPath(); ctx.arc(c, c, R + 6 * d, 0, TAU); ctx.fillStyle = '#0B0D12'; ctx.fill();
      items.forEach((g, i) => {
        const a0 = W.a + i * seg;
        ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, R, a0, a0 + seg); ctx.closePath();
        ctx.fillStyle = catCol(g.category); ctx.fill(); ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.06)'; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * d; ctx.stroke();
        ctx.save(); ctx.translate(c, c); ctx.rotate(a0 + seg / 2);
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.round(s * .036)}px "Saira Condensed", sans-serif`;
        let name = g.name.replace(' Puzzles', '').replace(' Puzzle', '').replace('Find the ', ''); if (name.length > 14) name = name.slice(0, 13) + '…';
        ctx.fillText(name, R - 12 * d, 0);
        ctx.restore();
      });
      for (let i = 0; i < items.length; i++) { const a = W.a + i * seg; ctx.beginPath(); ctx.arc(c + Math.cos(a) * (R + 1 * d), c + Math.sin(a) * (R + 1 * d), 4 * d, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
      ctx.beginPath(); ctx.arc(c, c, R * .17, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 5 * d; ctx.strokeStyle = '#E3263A'; ctx.stroke();
      ctx.fillStyle = '#0B0D12'; ctx.font = `900 ${Math.round(s * .05)}px "Saira Condensed", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SPIN', c, c + 1);
    }
    const idxAt = () => { const rel = (((-Math.PI / 2 - W.a) % TAU) + TAU) % TAU; return Math.floor(rel / seg) % items.length; };
    function spin(v) {
      if (W.spinning) return; $('#spinResult').textContent = ''; MBG.nuri.line('spin', 'wow');
      if (U.reduced()) { const k = Math.floor(Math.random() * items.length); W.a = -Math.PI / 2 - (k + .5) * seg; draw(); landed(); return; }
      W.spinning = true; W.v = v; let last = performance.now();
      (function f(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; W.a += W.v * dt;
        const dv = (.5 * Math.abs(W.v) + .9) * dt; if (Math.abs(W.v) <= dv) W.v = 0; else W.v -= Math.sign(W.v) * dv;
        const k = idxAt(); if (k !== W.last) { W.last = k; MBG.sfx('tick'); const p = $('#wheelPtr'); p.classList.remove('tick'); void p.offsetWidth; p.classList.add('tick'); }
        draw(); if (W.v !== 0) requestAnimationFrame(f); else { W.spinning = false; landed(); } })(last);
    }
    function landed() { const g = items[idxAt()]; $('#spinResult').textContent = `It's ${g.name}! Opening…`; MBG.sfx('win'); MBG.nuri.say(`The wheel picked ${g.name}! Let's play!`, 'wow'); setTimeout(() => { location.href = MBG.gameUrl(g.id) + '?play=1'; }, 1200); }
    $$('[data-open="spin"]').forEach(b => b.addEventListener('click', () => { const sec = $('#spin'); if (sec && b.closest('#spin') == null) sec.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => spin(12 + Math.random() * 7), b.closest('#spin') ? 0 : 450); }));
    const ang = e => { const b = cv.getBoundingClientRect(); return Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)); };
    cv.addEventListener('pointerdown', e => { if (W.spinning) return; cv.setPointerCapture(e.pointerId); W.drag = { a: ang(e), t: performance.now(), v: 0, moved: 0 }; });
    cv.addEventListener('pointermove', e => { if (!W.drag) return; const a = ang(e), now = performance.now(); let da = a - W.drag.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
      W.a += da; W.drag.moved += Math.abs(da); const dt = Math.max(.001, (now - W.drag.t) / 1000); W.drag.v = .6 * W.drag.v + .4 * (da / dt); W.drag.a = a; W.drag.t = now; draw(); });
    cv.addEventListener('pointerup', () => { if (!W.drag) return; const d = W.drag; W.drag = null; if (Math.abs(d.v) > 2) spin(Math.sign(d.v) * Math.min(22, Math.max(9, Math.abs(d.v)))); else if (d.moved < .05) spin(12 + Math.random() * 7); });
    cv.addEventListener('pointercancel', () => { W.drag = null; });
    if (window.ResizeObserver) new ResizeObserver(size).observe(cv); else size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    size();
  }

  paintCards();
  const go = c => { filter(c, false); $$('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === (c === 'camera' ? 'camera' : 'games'))); const f = $('#filters'); if (f) f.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' }); };
  const want = new URLSearchParams(location.search).get('cat'); if (want && D.categories[want]) setTimeout(() => go(want), 60);
  $$('[data-zone]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); MBG.sfx('click'); go(a.dataset.zone); }));
  $$('.tabbar [data-tab]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (a.dataset.tab === 'camera') go('camera'); else { filter('all'); $$('.tabbar a').forEach(x => x.classList.toggle('on', x === a)); scrollTo({ top: 0, behavior: U.reduced() ? 'auto' : 'smooth' }); } }));
  filter(want && D.categories[want] ? want : 'all');
  /* sent here from a word game to sign up, then back to the game */
  const qs = new URLSearchParams(location.search), next = qs.get('next') || '';
  if (qs.get('signin') === '1' && MBG.signIn && !MBG.user) { const back = () => { if (/^\/[\w./-]*brain-games\/[\w.-]+\.htm$/.test(next) && !next.startsWith('//')) location.href = next; }; MBG.whenSignedInReady().then(() => MBG.user ? back() : MBG.signIn('demo', back, back)); }
  const hash = location.hash.slice(1); if (hash && MBG.meta(hash) && !MBG.meta(hash).external) location.replace(MBG.gameUrl(hash));
};
})();
