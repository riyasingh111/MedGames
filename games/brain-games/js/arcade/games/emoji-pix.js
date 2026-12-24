/* Emoji Word Puzzle: four emojis, one word. Reuses the word builder from Word Scramble. */
(function(){
const MBG = window.MBG, U = MBG.util;
MBG.css('emoji-pix', `
.ep-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(300px,72vw)}
.ep-grid span{aspect-ratio:1;background:var(--card);border-radius:20px;display:grid;place-items:center;font-size:clamp(2.6rem,13vw,4rem);box-shadow:0 5px 0 var(--edge)}
@media (max-width:480px){.ep-grid{width:min(268px,68vw);gap:8px}}
`);
MBG.css('emoji-pix-small', `@media (max-width:480px) and (max-height:670px){.ep-grid{width:min(244px,64vw)}}`);
const EXTRA = 'ABCDEFGHIKLMNOPRSTUW';
function start(el, ctx) {
  const P = ctx.content.emojiPix[(ctx.level - 1) % ctx.content.emojiPix.length];
  const total = Math.max(P.w.length + 4, Math.min(14, P.w.length + 6));
  const letters = U.shuffle(P.w.split('').concat(U.range(total - P.w.length).map(() => EXTRA[Math.floor(ctx.rng() * EXTRA.length)])), ctx.rng);
  ctx.progress(`${P.w.length} letters`);
  el.innerHTML = `<div class="ep-grid" aria-label="Four pictures">${P.e.map(x => `<span>${x}</span>`).join('')}</div><p class="tip">What word links all four?</p><div id="epHost" style="display:grid;gap:16px;justify-items:center;width:100%"></div>`;
  MBG.wordBuilder(U.$('#epHost', el), ctx, { target: P.w, letters, onSolved: h => {
    ctx.cheer(); const stars = h === 0 ? 3 : h === 1 ? 2 : 1;
    ctx.win({ stars, score: 100 + P.w.length * 15 - h * 20, stats: [['Word', P.w], ['Hints', h]] });
  } });
}
MBG.register('emoji-pix', {
  run(el, ctx) {
    el.dataset.noicon = ''; ctx.onStop(() => { delete el.dataset.noicon; });
    if (MBG.wordBuilder) return start(el, ctx);
    el.innerHTML = '<div class="loading">Loading…</div>';
    MBG.loadGame('mix-words').then(() => { if (ctx.alive()) start(el, ctx); }); // shares the letter-tile builder
  }
});
})();
