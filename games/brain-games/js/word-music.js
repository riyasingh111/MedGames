/* Music for the word and health pages. It starts with the first tap, plays a fanfare when a level is finished,
   and uses the same sound settings as the other games. Pages without the games' shared code get a small music button. */
(function () {
'use strict';
var KEY = 'mbg-v2', full = window.MBG, id = (location.pathname.match(/([\w-]+)\.htm/) || [])[1] || 'medical-word-game', on = false, won = false, L = null;
var DONE = '#btn-hc-next-level, #btn-next-level, #ws-btn-next, #ws-btn-again, #levelCompleteScreen .btn-primary, .lc-actions .btn-primary';
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
if (!full) {
  var ctx = null, st = { settings: Object.assign({ sound: true, music: 'on' }, read().settings) };
  L = window.MBG_LITE = { state: st, adActive: false,
    util: { rng: function (a) { a = a >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } },
    sound: { ensure: function () { var A = window.AudioContext || window.webkitAudioContext; if (!ctx && A) ctx = new A(); if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; } } };
}
function music() { return (full || L).music; }
function wanted() { var s = (full || L).state.settings; return s.sound && s.music !== 'off'; }
function start() { on = true; if (full) full.band.start(id, { level: 1 }); else if (wanted() && music()) music().start(id, { level: 1 }); }
function done() { return Array.prototype.some.call(document.querySelectorAll(DONE), function (b) { return b.offsetParent !== null && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden'; }); }
function first() { if (on) return; if (L) L.sound.ensure(); start(); }
document.addEventListener('pointerup', first); document.addEventListener('keydown', first);
setInterval(function () { if (!on || document.hidden) return; var d = done(); if (d && !won) { won = true; if (full) full.band.finish(true, 3); else if (music()) music().finish(true, 3); } else if (!d && won) { won = false; start(); } }, 500);
document.addEventListener('hc:incorrect_word', function () { if (music()) music().cue('bad'); });
document.addEventListener('scoreUpdated', function () { if (music()) music().cue('good'); });
function button() {
  var bar = document.querySelector('.mg-backbar'); if (full || !bar) return; var b = document.createElement('button'), side = bar.querySelector('.mg-backbar-right'), home = bar.querySelector('.mg-backbar-home');
  b.type = 'button'; b.className = 'mg-music';
  function paint() { var y = wanted(); b.setAttribute('aria-pressed', String(!!y)); b.setAttribute('aria-label', y ? 'Turn music off' : 'Turn music on'); b.title = y ? 'Music is on' : 'Music is off'; b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>' + (y ? '' : '<path d="M3 3l18 18"/>') + '</svg>'; }
  b.addEventListener('pointerup', function (e) { e.stopPropagation(); });
  b.addEventListener('click', function () { var s = L.state.settings, y = !wanted(), all = read(); if (y) { s.sound = true; s.music = 'on'; } else s.music = 'off'; all.settings = Object.assign({}, all.settings, { music: s.music }, y ? { sound: true } : {}); try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} paint(); if (y) { L.sound.ensure(); start(); } else if (music()) music().stop(); });
  if (side) side.insertBefore(b, side.firstChild); else { side = document.createElement('div'); side.className = 'mg-backbar-right'; bar.insertBefore(side, home); side.appendChild(b); if (home) side.appendChild(home); } paint();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', button); else button();
})();
