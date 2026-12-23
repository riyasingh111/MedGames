/*!
 * Medindia Brain Games - ads helper (AdSense display units + H5 Games Ads / Ad Placement API)
 *
 * Settings come from appsettings.json "BrainGames:Ads" (see Views/BrainGames/_AdsHead.cshtml). Nothing to edit here.
 *
 *  - Between rounds            MiGameAds.levelComplete(level, done)   after the player presses Next / Play again
 *  - Extra life, extra hint    MiGameAds.offerReward({...})           only when the player says yes
 *  - Display units             <ins class="mi-ad"> from _AdSlot.cshtml, loaded when they scroll near the screen
 *  - Word games                pages without the arcade engine mark their "next level" buttons in NEXT_BUTTONS below
 *  - Never blocks a game: if ads are blocked, slow or empty, the game simply continues.
 *  - Never shows during play or inside a live room.
 *  - Sends the GA4 event "game_ad" so you can see which placement earns.
 */
(function (w, d) {
  'use strict';
  var C = Object.assign({ enabled: false, client: '', test: false, everyNLevels: 1, startAfterLevels: 2, minGapSeconds: 60, askEveryAds: 3, frequencyHint: '60s', childDirected: false }, w.MBG_ADS || {});
  var body = d.body || {}, data = body.dataset || {};
  var game = data.game || location.pathname.split('/').pop().replace(/\.htm.*$/, '') || 'game';
  var NEXT_BUTTONS = '#btn-hc-next-level, #btn-next-level, #ws-btn-next, #ws-btn-again, #levelCompleteScreen .btn-primary, .lc-actions .btn-primary, [data-ad-next]';

  function track(placement, status) {
    try {
      var p = { game_name: game, placement: placement, status: status };
      if (typeof w.gtag === 'function') w.gtag('event', 'game_ad', p); else (w.dataLayer = w.dataLayer || []).push(Object.assign({ event: 'game_ad' }, p));
    } catch (e) {}
  }
  function once(fn) { var done = false; return function () { if (done) return; done = true; if (typeof fn === 'function') fn.apply(null, arguments); }; }
  function inRoom() { return data.bgPage === 'together' || !!w.MBG_IN_ROOM; }

  /* ---------- load Google's script late, so it never slows the first screen ---------- */
  var loading = false, failed = false;
  w.adsbygoogle = w.adsbygoogle || [];
  w.adBreak = w.adBreak || function (o) { w.adsbygoogle.push(o); };
  w.adConfig = w.adConfig || function (o) { w.adsbygoogle.push(o); };
  function load() {
    if (loading || !C.enabled || !C.client) return; loading = true;
    var s = d.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(C.client);
    s.setAttribute('data-ad-frequency-hint', C.frequencyHint);
    if (C.test) s.setAttribute('data-adbreak-test', 'on');
    if (C.childDirected) s.setAttribute('data-tag-for-child-directed-treatment', '1');
    s.onerror = function () { failed = true; d.documentElement.classList.add('ads-off'); };
    d.head.appendChild(s);
    if (!inRoom()) w.adConfig({ preloadAdBreaks: 'on', sound: w.MBG && w.MBG.state && !w.MBG.state.settings.sound ? 'off' : 'on' });
  }
  function ready() { return !inRoom() && C.enabled && !failed && w.adsbygoogle && w.adsbygoogle.loaded === true; }

  /* ---------- display units ---------- */
  function fill(ins) {
    if (ins.dataset.asked) return;
    // A unit in a hidden or zero-width area would fail in AdSense, so it waits until it is visible.
    if (!ins.offsetWidth) return;
    ins.dataset.asked = '1'; load();
    try { w.adsbygoogle.push({}); } catch (e) { track('display', 'error'); }
  }
  function slots() {
    var all = [].slice.call(d.querySelectorAll('ins.adsbygoogle')); if (!C.enabled || !all.length) return;
    if (!('IntersectionObserver' in w)) { all.forEach(fill); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); } }); }, { rootMargin: '300px 0px' });
    all.forEach(function (i) { io.observe(i); });
  }

  /* ---------- full-screen ads between rounds ---------- */
  function pause() { if (w.MBG_LITE) w.MBG_LITE.adActive = true; if (w.MBG) { w.MBG.adActive = true; try { w.MBG.voice.stop(); } catch (e) {} } }
  function resume() { if (w.MBG_LITE) w.MBG_LITE.adActive = false; if (w.MBG) w.MBG.adActive = false; }
  function breakAd(type, name, done) {
    var finish = once(done);
    if (!ready()) { track(name, 'not_ready'); finish(); return; }
    // The timer only covers waiting for an answer. Once an ad is on screen the game waits until it closes.
    var timer = setTimeout(function () { track(name, 'timeout'); finish(); }, 4000);
    w.adBreak({
      type: type, name: game + '_' + name,
      beforeAd: function () { clearTimeout(timer); pause(); },
      afterAd: resume,
      adBreakDone: function (info) { clearTimeout(timer); track(name, (info && info.breakStatus) || 'done'); finish(); }
    });
  }

  /* ---------- rewarded ads: the player chooses, the game works without them ---------- */
  function ask(o, yes, no) {
    var m = d.createElement('div'); m.className = 'mi-reward'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="mi-reward__box"><h3></h3><p></p><button type="button" class="mi-reward__yes"></button><button type="button" class="mi-reward__no">No thanks</button></div>';
    m.querySelector('h3').textContent = o.title || 'Want a bonus?'; m.querySelector('p').textContent = o.text || 'Watch a short ad to get it.';
    m.querySelector('.mi-reward__yes').textContent = o.button || 'Watch ad'; m.setAttribute('aria-label', o.title || 'Bonus');
    m.querySelector('.mi-reward__yes').onclick = function () { m.remove(); yes(); };
    m.querySelector('.mi-reward__no').onclick = function () { m.remove(); no(); };
    d.body.appendChild(m); m.querySelector('.mi-reward__yes').focus({ preventScroll: true });
  }
  function offerReward(o) {
    o = o || {}; var name = o.name || 'reward', settled = false, offered = false;
    function settle(fn, status) { if (settled) return; settled = true; clearTimeout(timer); track(name, status); if (typeof fn === 'function') fn(); }
    var timer = setTimeout(function () { if (!offered) settle(o.onNoAd, 'timeout'); }, 2500);
    if (!ready()) { settle(o.onNoAd, 'not_ready'); return; }
    w.adBreak({
      type: 'reward', name: game + '_' + name, beforeAd: pause, afterAd: resume,
      beforeReward: function (showAd) { if (settled) return; offered = true; clearTimeout(timer); ask(o, showAd, function () { settle(o.onDecline, 'declined'); }); },
      adViewed: function () { settle(o.onReward, 'rewarded'); },
      adDismissed: function () { settle(o.onDecline, 'dismissed'); },
      adBreakDone: function (info) { var st = (info && info.breakStatus) || 'no_ad'; if (!offered) settle(o.onNoAd, st); else if (st !== 'viewed') settle(o.onDecline, st); }
    });
  }

  /* ---------- the flow between levels ----------
     Levels 1 to StartAfterLevels-1: no ad, no pop-up. From then on, after a level and at most once per MinGapSeconds:
     1. not signed in? the "Save your score?" box (before the first ad, then before every AskEveryAds-th ad; a short note in between)
     2. the ad   3. the next level. Signing in skips that ad. Counts are kept for the whole visit, across games and pages. */
  function num(k, v) { try { if (v == null) return +sessionStorage.getItem(k) || 0; sessionStorage.setItem(k, v); } catch (e) {} return v || 0; }
  function signedIn() { if (w.MBG && w.MBG.signIn) return !!w.MBG.user; try { return !!localStorage.getItem('mbg-session-token'); } catch (e) { return false; } }
  function signupUrl() { var root = data.root || '/'; return root + 'brain-games/index.htm?signin=1&next=' + encodeURIComponent(location.pathname); }
  function note(text) {
    if (w.MBG && w.MBG.toast) { w.MBG.toast(text, 3200); return; }
    var n = d.createElement('div'); n.className = 'mi-note'; n.setAttribute('role', 'status'); n.textContent = text; d.body.appendChild(n); setTimeout(function () { n.remove(); }, 3200);
  }
  function saveAsk(cont) { // cont(signedInNow)
    var skip = once(function () { note('Score not saved. Sign in any time to keep your scores.'); setTimeout(function () { cont(false); }, 900); });
    if (w.MBG && w.MBG.signIn) { w.MBG.signIn('ad', function () { cont(true); }, skip); return; }
    var m = d.createElement('div'); m.className = 'mi-reward'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Save your score');
    m.innerHTML = '<div class="mi-reward__box"><h3>Save your score?</h3><p>Your score is not saved yet. Sign in free to save it, keep your levels and join the leaderboard.</p><a class="mi-reward__yes" href="' + signupUrl() + '">Sign in and save</a><button type="button" class="mi-reward__no">Skip, don\u2019t save my score</button></div>';
    d.body.appendChild(m); m.querySelector('.mi-reward__no').onclick = function () { m.remove(); skip(); };
  }
  function levelComplete(level, done) {
    var n = num('mbg-ad-levels') + 1; num('mbg-ad-levels', n);
    var from = Math.max(1, C.startAfterLevels), due = n >= from && (n - from) % Math.max(1, C.everyNLevels) === 0 && Date.now() - num('mbg-ad-last') >= C.minGapSeconds * 1000;
    if (!due || inRoom()) { if (done) done(); return; }
    var shown = num('mbg-ad-shown'); num('mbg-ad-shown', shown + 1); num('mbg-ad-last', Date.now());
    var ad = function () { breakAd('next', 'between_levels', function () { num('mbg-ad-last', Date.now()); if (done) done(); }); };
    var mode = (w.MBG_CFG && w.MBG_CFG.demo) || 'ask';
    if (signedIn() || mode === 'off') { ad(); return; }
    if (shown % Math.max(1, C.askEveryAds) === 0) saveAsk(function (now) { if (now) { if (done) done(); } else ad(); });
    else { note('You are not signed in, so this score is not saved.'); setTimeout(ad, 700); }
  }

  /* ---------- pages without the arcade engine (word puzzle, crossword, daily, word search) ---------- */
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest(NEXT_BUTTONS); if (!b) return;
    if (b._adPass) { b._adPass = false; return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (b._adBusy) return; b._adBusy = true;
    levelComplete(0, function () { setTimeout(function () { b._adBusy = false; if (!b.isConnected) return; b._adPass = true; b.click(); }, 0); }); // later, because a click inside a click is ignored
  }, true);

  w.MiGameAds = {
    load: load, ready: ready, levelComplete: levelComplete, offerReward: offerReward,
    playAgain: function (done) { levelComplete(0, done); },
    pause: function (done) { breakAd('pause', 'pause', done); }
  };

  function boot() {
    slots();
    // Get full-screen ads ready once the player shows interest (first tap or key), or after a quiet moment on game pages.
    if (!C.enabled || inRoom()) return;
    var go = function () { ['pointerdown', 'keydown'].forEach(function (t) { d.removeEventListener(t, go, true); }); load(); };
    ['pointerdown', 'keydown'].forEach(function (t) { d.addEventListener(t, go, { capture: true, passive: true }); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
