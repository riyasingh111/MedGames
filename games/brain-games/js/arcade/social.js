/* Medindia Brain Games: social layer.
   Accounts (sign in after the player is engaged), leaderboard saving, share buttons and scorecard images,
   favorites and bookmarks, ratings and comments, read-next suggestions, daily streaks and exit-intent suggestions.
   Talks to /api/brain-games (Controllers/Api/BrainGamesApiController.cs). */
(function(){
'use strict';
const MBG = window.MBG, U = MBG.util, { $, $$, esc, h } = U;
const ROOT = MBG.root || '/', D = MBG.data, API = ROOT + 'api/brain-games/';
const AVATARS = MBG.FACES;
const SITE = 'https://www.medindia.net';

/* ---------- local state ---------- */
const LKEY = 'mbg-social-v1';
const L = { pending: [], favs: [], bookmarks: [], completed: 0, playSec: 0, prompted: 0, promptAt: 0, recent: [], streak: { last: '', n: 0, best: 0 }, rated: {} };
try { Object.assign(L, JSON.parse(localStorage.getItem(LKEY)) || {}); } catch (e) {}
const saveL = () => { try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) {} };
let user = null; MBG.user = null;
/** Resolves once /me has been checked so game results wait for session restore. */
let sessionReady; const sessionReadyPromise = new Promise(r => { sessionReady = r; });
MBG.whenSignedInReady = () => sessionReadyPromise;
const today = () => new Date().toISOString().slice(0, 10);
const TOKEN_KEY = 'mbg-session-token';
const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } };
const setToken = t => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} };

/** Re-read the Brain Games session (cookie + localStorage token) across all game pages. */
async function refreshSession() {
  try {
    const u = await api('me');
    if (u) { user = MBG.user = u; if (u.token) setToken(u.token); return u; }
  } catch (e) {}
  return user;
}

/* ---------- API ---------- */
async function api(path, opts = {}) {
  if (path === 'me') return null; throw new Error('This part needs the full site.');   // copy without a server
  const headers = opts.body ? { 'Content-Type': 'application/json' } : {};
  const tok = getToken();
  if (tok) headers['X-BrainGames-Token'] = tok;
  // Cloudflare must never serve a stored copy of sign-in or room state.
  headers['Cache-Control'] = 'no-cache'; headers['Pragma'] = 'no-cache';
  let url = API + path;
  if ((opts.method || 'GET') === 'GET') url += (url.includes('?') ? '&' : '?') + '_=' + Date.now();
  const res = await fetch(url, {
    method: opts.method || 'GET', credentials: 'same-origin', cache: 'no-store',
    headers, body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  let json = null; try { json = await res.json(); } catch (e) {}
  if (!res.ok || (json && json.ok === false) || (json && json.success === false)) {
    const msg = (json && (json.message || json.title))
      || (res.status === 429 ? 'Too many tries. Please wait a minute.'
        : res.status === 401 ? 'Please sign in first.'
        : res.status >= 500 ? 'Server error while saving. Please try again in a moment.'
        : 'Something went wrong. Please try again.');
    const err = new Error(msg); err.status = res.status; throw err;
  }
  return json ? json.data : null;
}
MBG.api = api;

/* ---------- modal helper ---------- */
function modal(title, html, bind, cls = '', onClose) {
  const ov = h(`<div class="overlay sheet-ov open bg-modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet"><div class="sheet-head"><h2>${esc(title)}</h2><button class="ibtn" data-x aria-label="Close">${MBG.icon('close')}</button></div><div class="sheet-body">${html}</div></div></div>`);
  document.body.appendChild(ov); document.body.classList.add('locked');
  const close = () => { if (!ov.isConnected) return; ov.remove(); if (!$('.overlay.open')) document.body.classList.remove('locked'); if (onClose) onClose(); };
  ov.querySelector('[data-x]').addEventListener('click', close);
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  if (bind) bind(ov.querySelector('.sheet-body'), close);
  const f = ov.querySelector('input, textarea, button:not([data-x])'); if (f) setTimeout(() => f.focus(), 30);
  return { el: ov, close };
}
MBG.modal = modal;

/* ---------- streak (local, used until signed in) ---------- */
function bumpLocalStreak() {
  const t = today(); if (L.streak.last === t) return;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  L.streak.n = L.streak.last === y ? L.streak.n + 1 : 1; L.streak.last = t; L.streak.best = Math.max(L.streak.best, L.streak.n); saveL();
}
function streakNow() {
  if (user) return user.streak || 0;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  return L.streak.last === today() || L.streak.last === y ? L.streak.n : 0;
}

/* ---------- account UI ---------- */
function paintUser() {
  const btn = $('#acctBtn');
  if (btn) { btn.querySelector('.acct-av').innerHTML = user ? MBG.face(user.avatar) : MBG.icon('user'); btn.querySelector('.acct-name').textContent = user ? user.name : 'Sign in'; btn.classList.toggle('in', !!user); }
  $$('[data-tab-face]').forEach(e => { e.innerHTML = user ? MBG.face(user.avatar) : MBG.icon('user'); }); $$('[data-tab-name]').forEach(e => { e.textContent = user ? 'Me' : 'Sign in'; });
  $$('[data-signed-out]').forEach(e => { e.hidden = !!user; });
  $$('[data-signed-in]').forEach(e => { e.hidden = !user; });
  $$('[data-hdr="streak"]').forEach(e => { e.textContent = streakNow(); });
  paintFavButtons(); paintMyGames();
}
MBG.on('header', () => $$('[data-hdr="streak"]').forEach(e => { e.textContent = streakNow(); }));

function avatarPicker(sel) {
  return `<div class="avatars" role="radiogroup" aria-label="Pick an avatar">${AVATARS.map(a => `<button type="button" role="radio" aria-checked="${a === MBG.faceId(sel)}" data-av="${a}" aria-label="${MBG.faceName[a]}" title="${MBG.faceName[a]}">${MBG.face(a)}</button>`).join('')}</div>`;
}
function bindAvatars(root, onPick) {
  root.querySelectorAll('[data-av]').forEach(b => b.addEventListener('click', () => { root.querySelectorAll('[data-av]').forEach(x => x.setAttribute('aria-checked', x === b)); onPick(b.dataset.av); MBG.sfx('pop'); }));
}

function authModal(reason, then, guest) {
  if (guest) guest(); else if (then) then(); return;
  const lead = {
    save: '<p class="auth-lead">You’re on a roll! <b>Sign in to save your scores</b>, join the leaderboard and keep your streak.</p>',
    demo: '<p class="auth-lead"><b>Nice, first round done!</b> Create a free account to save this score, keep your levels and join the leaderboard.</p>',
    ad: `<div class="unsaved">${MBG.icon('cup')}<div><b>Your ${L.pending.length > 1 ? L.pending.length + ' scores are' : 'score is'} not saved yet</b><span>Sign in free to save ${L.pending.length > 1 ? 'them' : 'it'}, keep your levels and enter the leaderboard. No ad this time when you do.</span></div></div>`,
    rate: '<p class="auth-lead">Sign in to rate this game and leave a comment.</p>',
    fav: '<p class="auth-lead">Sign in to keep your favorites on every device.</p>'
  }[reason] || '<p class="auth-lead">Save your scores, climb the leaderboard and keep your daily streak.</p>';
  let avatar = U.pick(AVATARS), tab = 'register', done = false;
  const m = modal(reason === 'ad' ? 'Save your score?' : 'Sign in to Brain Games', `${lead}
    <div class="seg auth-tabs" role="tablist"><button role="tab" data-tab="register" aria-pressed="true">Create account</button><button role="tab" data-tab="login" aria-pressed="false">Sign in</button></div>
    <form class="auth-form" novalidate>
      <div data-only="register"><label for="auName">Display name</label><input id="auName" maxlength="30" autocomplete="nickname" placeholder="Shown on the leaderboard"></div>
      <label for="auEmail">Email</label><input id="auEmail" type="email" autocomplete="email" placeholder="you@example.com">
      <label for="auPass">Password</label><input id="auPass" type="password" autocomplete="new-password" placeholder="At least 6 characters">
      <div data-only="register"><p class="lvl-label">Pick an avatar</p>${avatarPicker(avatar)}</div>
      <p class="err" data-err aria-live="polite"></p>
      <button class="cbtn red big" type="submit" data-submit>Create account & save</button>
      <p class="fine">We only use your email to sign you in. Your scores, name and avatar appear on the leaderboard.</p>
    </form>${guest ? `<button class="linkbtn auth-guest" data-guest>${reason === 'ad' ? 'Skip, don’t save my score' : 'Keep playing as a guest'}</button>` : ''}${L.pending.length ? `<p class="fine pend">${L.pending.length} score${L.pending.length > 1 ? 's' : ''} from this visit will be saved.</p>` : ''}`, (b, close) => {
    const setTab = t => { tab = t; b.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x.dataset.tab === t)); b.querySelectorAll('[data-only]').forEach(x => { x.hidden = x.dataset.only !== t; });
      b.querySelector('[data-submit]').textContent = t === 'register' ? 'Create account & save' : 'Sign in'; b.querySelector('#auPass').autocomplete = t === 'register' ? 'new-password' : 'current-password'; b.querySelector('[data-err]').textContent = ''; };
    b.querySelectorAll('[data-tab]').forEach(x => x.addEventListener('click', () => setTab(x.dataset.tab)));
    bindAvatars(b, a => { avatar = a; });
    const gb = b.querySelector('[data-guest]'); if (gb) gb.addEventListener('click', () => close());
    b.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const err = b.querySelector('[data-err]'), btn = b.querySelector('[data-submit]');
      const name = b.querySelector('#auName').value.trim(), email = b.querySelector('#auEmail').value.trim(), password = b.querySelector('#auPass').value;
      if (tab === 'register' && name.length < 2) { err.textContent = 'Please enter a display name (2 to 30 characters).'; return; }
      if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Please enter a valid email address.'; return; }
      if (password.length < 6) { err.textContent = 'Your password needs at least 6 characters.'; return; }
      btn.disabled = true; err.textContent = '';
      try {
        const u = tab === 'register' ? await api('auth/register', { method: 'POST', body: { name, email, password, avatar } }) : await api('auth/login', { method: 'POST', body: { email, password } });
        done = true; close(); await afterSignIn(u, tab === 'register'); if (then) then();
      } catch (x) { err.textContent = x.message; if (x.status === 409) setTab('login'); }
      btn.disabled = false;
    });
    setTab(L.completed > 0 && !localStorage.getItem('mbg-had-account') ? 'register' : (localStorage.getItem('mbg-had-account') ? 'login' : 'register'));
  }, 'auth-modal', () => { if (!done && typeof guest === 'function') guest(); });
  return m;
}
MBG.signIn = authModal;

/* ---------- one free round per game, then ask to sign up ----------
   BrainGames:SignUpAfterDemo in appsettings.json: "ask" (default) shows the sign-up box and lets guests carry on,
   "required" needs an account from the second round of each game, "off" never asks. */
L.demo = L.demo || {};
const demoMode = () => (MBG.cfg && MBG.cfg.demo) || 'ask';
const demoDone = id => (L.demo[id] || 0) >= ((MBG.cfg && MBG.cfg.demoRounds) || 1);
MBG.demoGate = (id, retry) => {
  if (demoMode() !== 'required' || user || !demoDone(id)) return true;
  if (!$('.bg-modal')) authModal('demo', retry);
  return false;
};

async function afterSignIn(u, isNew) {
  user = u; MBG.user = u; if (u && u.token) setToken(u.token); try { localStorage.setItem('mbg-had-account', '1'); } catch (e) {}
  let saved = 0;
  if (L.pending.length) {
    try { const r = await api('scores/batch', { method: 'POST', body: { scores: L.pending } }); saved = r.saved; user = MBG.user = r.summary; L.pending = []; saveL(); } catch (e) {}
  }
  for (const [list, kind] of [[L.favs, 'fav'], [L.bookmarks, 'bookmark']]) {
    for (const id of list) if (!(kind === 'fav' ? user.favorites : user.bookmarks).includes(id)) { try { const r = await api('favorites', { method: 'POST', body: { gameId: id, kind, on: true } }); user.favorites = r.favorites; user.bookmarks = r.bookmarks; } catch (e) {} }
  }
  paintUser(); reloadLeaderboards(); reloadReviews();
  MBG.toast(`${isNew ? 'Welcome' : 'Welcome back'}, ${user.name}!${saved ? ` ${saved} score${saved > 1 ? 's' : ''} saved to the leaderboard.` : ''}`, 3500);
  MBG.nuri && MBG.nuri.say(`Yay! Hi ${user.name}! Your scores will go on the leaderboard now.`, 'wow');
  MBG.emit('signin', user);
}

function accountSheet() {
  if (!user) return authModal();
  const gm = id => MBG.meta(id);
  const list = ids => ids.filter(gm).map(id => `<a class="more-chip" href="${MBG.gameUrl(id)}"><span aria-hidden="true">${gm(id).icon}</span>${esc(gm(id).name)}</a>`).join('') || '<p class="fine">Nothing yet.</p>';
  const best = Object.entries(user.best || {}).filter(([id]) => gm(id)).sort((a, b) => b[1] - a[1]);
  modal('My account', `
    <div class="acct-top"><span class="acct-big">${MBG.face(user.avatar)}</span><div><b>${esc(user.name)}</b><p class="fine">Signed in</p></div></div>
    <div class="prog-top"><div><b>${user.streak}</b><span>day streak</span></div><div><b>${user.bestStreak}</b><span>best streak</span></div><div><b>${user.gamesPlayed}</b><span>games played</span></div><div><b>${(user.totalPoints || 0).toLocaleString('en-US')}</b><span>brain points</span></div></div>
    <p class="lvl-label">Favorites</p><div class="more-row">${list(user.favorites || [])}</div>
    <p class="lvl-label">Bookmarks</p><div class="more-row">${list(user.bookmarks || [])}</div>
    <p class="lvl-label">Best scores</p>
    <table class="ptable"><tbody>${best.map(([id, s]) => `<tr><td><a href="${MBG.gameUrl(id)}">${esc(gm(id).name)}</a></td><td>${s.toLocaleString('en-US')}</td></tr>`).join('') || '<tr><td>Play a game to see your best scores.</td></tr>'}</tbody></table>
    <details class="acct-edit"><summary>Edit name and avatar</summary>
      <label for="edName">Display name</label><input id="edName" maxlength="30" value="${esc(user.name)}">${avatarPicker(user.avatar)}
      <p class="err" data-err></p><button class="cbtn blue small" data-save>Save changes</button></details>
    <div class="row"><a class="cbtn white small" href="${ROOT}brain-games/leaderboard.htm">See the leaderboard</a><button class="cbtn white small" data-out>Sign out</button></div>`, (b, close) => {
    let av = user.avatar; bindAvatars(b, a => { av = a; });
    b.querySelector('[data-save]').addEventListener('click', async () => {
      try { user = MBG.user = await api('profile', { method: 'POST', body: { name: b.querySelector('#edName').value.trim(), avatar: av } }); paintUser(); close(); MBG.toast('Profile updated'); reloadLeaderboards(); }
      catch (x) { b.querySelector('[data-err]').textContent = x.message; }
    });
    b.querySelector('[data-out]').addEventListener('click', async () => { try { await api('auth/logout', { method: 'POST' }); } catch (e) {} user = MBG.user = null; setToken(''); close(); paintUser(); reloadLeaderboards(); MBG.toast('Signed out'); });
  });
}

/* ---------- favorites & bookmarks ---------- */
const favList = kind => user ? (kind === 'fav' ? user.favorites : user.bookmarks) || [] : (kind === 'fav' ? L.favs : L.bookmarks);
function isOn(id, kind) { return favList(kind).includes(id); }
async function toggleFav(id, kind) {
  const on = !isOn(id, kind);
  if (user) {
    try { const r = await api('favorites', { method: 'POST', body: { gameId: id, kind, on } }); user.favorites = r.favorites; user.bookmarks = r.bookmarks; }
    catch (x) { MBG.toast(x.message); return; }
  } else {
    const arr = kind === 'fav' ? L.favs : L.bookmarks; const i = arr.indexOf(id); if (on && i < 0) arr.unshift(id); if (!on && i >= 0) arr.splice(i, 1); saveL();
  }
  MBG.sfx(on ? 'coin' : 'click');
  if (kind === 'bookmark' && on) MBG.toast(`Saved to your games. Press ${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'}+D to bookmark this page in your browser too.`, 4200);
  else if (kind === 'fav') MBG.toast(on ? 'Added to favorites' : 'Removed from favorites');
  if (!user && on && L.favs.length + L.bookmarks.length === 2) setTimeout(() => authModal('fav'), 900);
  paintFavButtons(); paintMyGames();
}
function paintFavButtons() {
  $$('[data-act="fav"], [data-act="bookmark"]').forEach(b => {
    const id = b.closest('[data-game-actions]') ? b.closest('[data-game-actions]').dataset.gameActions : b.dataset.game; if (!id) return;
    const kind = b.dataset.act, on = isOn(id, kind === 'fav' ? 'fav' : 'bookmark');
    b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
    const ic = b.querySelector('span'); if (ic && kind === 'fav') ic.innerHTML = MBG.icon(on ? 'heart' : 'love');
    const lbl = b.querySelectorAll('span')[1]; if (lbl) lbl.textContent = kind === 'fav' ? (on ? 'Favorited' : 'Favorite') : (on ? 'Bookmarked' : 'Bookmark');
  });
}
function paintMyGames() {
  const box = $('#myGames'); if (!box) return;
  const ids = [...new Set([...favList('fav'), ...favList('bookmark'), ...L.recent])].filter(id => MBG.meta(id)).slice(0, 10);
  box.hidden = !ids.length; if (!ids.length) return;
  if (!box.querySelector('[data-my-share]')) { const b = h('<button type="button" class="cbtn white small" data-my-share>Share my progress</button>'); b.addEventListener('click', () => MBG.shareProgress()); box.querySelector('h2').after(b); }
  $('#myGamesRow').innerHTML = ids.map(id => { const g = MBG.meta(id); const tag = favList('fav').includes(id) ? '❤️' : favList('bookmark').includes(id) ? '🔖' : '↻';
    return `<a class="mine-card" href="${MBG.gameUrl(id)}" style="--cc:var(--cat-${g.category})"><span class="mine-th">${MBG.art.thumb(id)}</span><span class="mine-tag" aria-hidden="true">${tag}</span><b>${esc(g.name)}</b></a>`; }).join('');
}

/* ---------- sharing ---------- */
const LOCAL = /^(localhost|127\.|\[)/.test(location.hostname), BASE = LOCAL ? SITE + '/' : location.origin + ROOT;
/* The card names the site. Only Medindia's own address is printed, never the address of a test or mirror host. */
const PLACE = /(^|\.)medindia\.net$/.test(location.hostname) ? 'medindia.net/brain-games' : 'Medindia Brain Games';
const INVITE = 'Play games at Medindia';
/** Every link or code that leaves the site carries this message. */
const message = o => `${o.text}\n\n${INVITE}: ${o.url}`;
MBG.shareMessage = (text, url) => message({ text, url });
const ogImage = id => `${BASE}games/brain-games/images/og/${id}.png`;
function shareLinks(o) {
  const e = encodeURIComponent, u = e(o.url), t = e(`${o.text}\n\n${INVITE}:`), all = e(message(o)), img = e(o.image || ogImage('home'));
  return [
    ['whatsapp', 'WhatsApp', `https://wa.me/?text=${all}`, '#1FAF55'],
    ['facebook', 'Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`, '#1877F2'],
    ['instagram', 'Instagram', 'https://www.instagram.com/', '#D62976'],
    ['x', 'X', `https://twitter.com/intent/tweet?text=${t}&url=${u}`, '#111111'],
    ['telegram', 'Telegram', `https://t.me/share/url?url=${u}&text=${e(o.text + '\n' + INVITE)}`, '#2297D4'],
    ['threads', 'Threads', `https://www.threads.net/intent/post?text=${all}`, '#111111'],
    ['linkedin', 'LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, '#0A66C2'],
    ['pinterest', 'Pinterest', `https://pinterest.com/pin/create/button/?url=${u}&media=${img}&description=${t}`, '#D3001F'],
    ['reddit', 'Reddit', `https://www.reddit.com/submit?url=${u}&title=${e(o.text + ' ' + INVITE)}`, '#E03D00'],
    ['sms', 'Message', `sms:?&body=${all}`, '#2F8F46'],
    ['email', 'Email', `mailto:?subject=${e(o.title || 'Medindia Brain Games')}&body=${all}`, '#5B6577']
  ];
}
const sv = (d, line) => `<svg viewBox="0 0 24 24" width="24" height="24" ${line ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : 'fill="currentColor"'}>${d}</svg>`;
const ICONS = {
  whatsapp: sv('<path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 8c-.7.5-.9 1.3-.5 2.3a8 8 0 0 0 5.2 5.2c1 .4 1.8.2 2.3-.5l-1.900-1.500-1 .8a6 6 0 0 1-2.400-2.400l.8-1z" fill="currentColor" stroke-width="1"/>', 1),
  facebook: sv('<path d="M13.7 22v-8.300h2.800l.5-3.500h-3.300V8.100c0-1 .4-1.700 1.800-1.700h1.600V3.300A20 20 0 0 0 14.600 3c-2.700 0-4.500 1.600-4.500 4.600v2.600H7.200v3.500h2.900V22z"/>'),
  instagram: sv('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.9" cy="7.1" r=".7" fill="currentColor"/>', 1),
  x: sv('<path fill-rule="evenodd" d="M3.500 3.500h5.300l4 5.600 4.900-5.600h2.500l-6.300 7.200 6.800 9.800h-5.300l-4.400-6.300-5.500 6.300H3l6.900-7.900zM6.800 5.300l9.600 13.400h1.500L8.300 5.300z"/>'),
  telegram: sv('<path fill-rule="evenodd" d="M21.500 3.600 2.800 10.900c-1 .4-.9 1.300 0 1.600l4.700 1.500 1.800 5.600c.2.700 1 .8 1.500.3l2.600-2.500 4.800 3.500c.7.500 1.400.2 1.600-.7l3-15.200c.2-1-.5-1.700-1.300-1.400zM9.600 14.300l8-7.200-6.400 8.200-.3 2.900z"/>'),
  threads: sv('<path d="M18.700 8.200C17.800 5 15.600 3.500 12.200 3.500 7.400 3.500 5 6.800 5 12s2.400 8.500 7.200 8.500c3.700 0 6.300-2 6.300-4.900 0-3-2.600-4.400-6-4.400-2.200 0-3.700.9-3.700 2.600 0 1.400 1.200 2.300 2.900 2.300 2.300 0 3.600-1.500 3.600-4.300 0-2.500-1.200-3.800-3.200-3.800-1.300 0-2.200.5-2.800 1.400"/>', 1),
  linkedin: sv('<path d="M4 9.300h3.500V20H4zM5.750 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM9.800 9.300h3.300v1.500c.6-1 1.700-1.800 3.300-1.800 3 0 4.100 1.900 4.100 4.900V20H17v-5.500c0-1.500-.4-2.500-1.700-2.500-1.400 0-2 1-2 2.500V20H9.800z"/>'),
  pinterest: sv('<path d="M8.700 21.500 11.500 9.700M7.300 13.200C5.200 9.300 7.500 4 12.500 4c4 0 6.200 2.600 6.200 5.700 0 3.600-2 6.300-4.800 6.300-1.500 0-2.700-.8-3.100-2.200"/>', 1),
  reddit: sv('<ellipse cx="12" cy="14" rx="7.8" ry="5.7"/><path d="M12 8.300l1-4.300 3.500.9M8.800 16.500c1.800 1.300 4.600 1.300 6.400 0"/><circle cx="17.8" cy="5.2" r="1.3"/><circle cx="9.2" cy="13" r=".8" fill="currentColor"/><circle cx="14.8" cy="13" r=".8" fill="currentColor"/>', 1),
  sms: sv('<path d="M4 5h16v11H11l-4.500 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', 1), email: MBG.icon('mail') };
function shareRow(o) {
  const b = (k, label, col, ic) => `<button type="button" class="sh-btn" data-share="${k}" style="--sc:${col}" aria-label="${label}"><span aria-hidden="true">${ic}</span><small>${k === 'copy' ? 'Copy' : 'More'}</small></button>`;
  return `<div class="share-row" role="group" aria-label="Share">${shareLinks(o).map(([k, label, href, col]) =>
    `<a class="sh-btn" href="${esc(href)}" target="_blank" rel="noopener" data-share="${k}" style="--sc:${col}" aria-label="Share on ${label}"><span aria-hidden="true">${ICONS[k]}</span><small>${label}</small></a>`).join('')}${b('copy', 'Copy message and link', '#23408E', MBG.icon('link'))}${navigator.share ? b('native', 'More apps', '#B3202F', MBG.icon('share')) : ''}</div>`;
}
const canFile = f => !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
const quietCopy = text => { try { return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };
function saveCard(o) { if (!o.card) return; const a = document.createElement('a'); a.href = o.card.url; a.download = o.card.file.name; document.body.append(a); a.click(); a.remove(); }
/** Sends the picture and the message to any app on the phone; without a picture, only the message. */
function sendCard(o) { const d = { title: o.title, text: message(o) }; if (o.card && canFile(o.card.file)) d.files = [o.card.file]; return navigator.share(d).catch(() => {}); }
function bindShare(root, o) {
  root.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', e => {
    const k = b.dataset.share;
    if (k === 'copy') { e.preventDefault(); copy(message(o), b); }
    else if (k === 'native') { e.preventDefault(); sendCard(o); }
    else if (k === 'instagram') { // Instagram takes pictures only, so the card goes along and the message is copied for the caption
      e.preventDefault();
      if (o.card && canFile(o.card.file)) { quietCopy(message(o)); sendCard(o); }
      else { saveCard(o); quietCopy(message(o)).then(ok => MBG.toast(o.card ? `Your card is saved.${ok ? ' The message is copied: paste it as your caption.' : ''}` : ok ? 'Message copied. Paste it in your post.' : 'Opening Instagram', 5000)); window.open(b.href, '_blank', 'noopener'); }
    }
    else if (k !== 'email' && k !== 'sms') {
      e.preventDefault();
      if (k === 'facebook' || k === 'linkedin') quietCopy(message(o)).then(ok => ok && MBG.toast('Message copied. Paste it in your post.', 4000)); // these two show the game's picture but drop the text
      window.open(b.href, '_blank', 'width=620,height=560,noopener');
    }
    try { window.gtag && window.gtag('event', 'share', { method: k, content_type: 'game', item_id: o.gameId || '' }); } catch (x) {}
  }));
}
function copy(text, btn) {
  const done = () => { if (btn) { btn.classList.add('ok'); setTimeout(() => btn.classList.remove('ok'), 1500); } MBG.toast('Message and link copied'); };
  quietCopy(text).then(ok => ok ? done() : prompt('Copy this message:', text));
}
/** Picture card (made on the spot) and every social app. */
const shareBlock = o => `<div class="share-card" data-share-card hidden></div>${shareRow(o)}`;
async function fillCard(root, o, r) {
  const slot = root.querySelector('[data-share-card]'); if (!slot || !r) return;
  try {
    const img = await scorecard(r); if (!img) return; o.card = { url: img.url, file: new File([img.blob], `medindia-${r.id || 'games'}-card.png`, { type: 'image/png' }) };
    slot.innerHTML = `<img class="scorecard" src="${img.url}" width="1200" height="630" alt="${esc(o.text)}"><div class="toolbar">${canFile(o.card.file) ? '<button type="button" class="cbtn red small" data-sc="send">Send this card</button>' : ''}<button type="button" class="cbtn white small" data-sc="save">Save picture</button></div>`;
    slot.hidden = false; slot.addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) b.dataset.sc === 'send' ? sendCard(o) : saveCard(o); });
  } catch (e) { console.warn('share card', e); }
}
function shareSheet(o) {
  modal('Share', `${shareBlock(o)}<div class="share-url"><textarea readonly rows="4" aria-label="Message">${esc(message(o))}</textarea><button type="button" class="cbtn white small" data-copy>Copy</button></div>`, b => {
    bindShare(b, o); b.querySelector('[data-copy]').addEventListener('click', e => copy(message(o), e.currentTarget)); fillCard(b, o, o.cardFor || (o.gameId ? { id: o.gameId, kind: 'game' } : null));
  });
}
MBG.share = shareSheet;
/** Progress in one game: levels finished and stars. */
const progressOf = id => { const m = MBG.state.stars[id] || {}, ls = Object.keys(m); return { levels: ls.length, stars: ls.reduce((a, l) => a + m[l], 0) }; };
const many = (n, w) => `${n0(n)} ${w}${n === 1 ? '' : 's'}`;
MBG.shareProgress = id => {
  if (id) { const g = MBG.meta(id), p = progressOf(id); return shareSheet({ title: `${g.name} | Medindia Brain Games`, text: `I finished ${many(p.levels, 'level')} of ${g.name} and won ${many(p.stars, 'star')}. Can you catch up?`, url: location.origin + MBG.gameUrl(id), image: ogImage(id), gameId: id, cardFor: { id, kind: 'progress', levels: p.levels, stars: p.stars } }); }
  const ids = Object.keys(MBG.state.plays || {}).filter(x => MBG.meta(x)), all = ids.map(progressOf), levels = all.reduce((a, p) => a + p.levels, 0), stars = all.reduce((a, p) => a + p.stars, 0), top = L.recent.find(x => MBG.meta(x)) || ids[0] || 'medical-run';
  shareSheet({ title: 'My Medindia Brain Games', text: `I have played ${many(ids.length, 'game')}, finished ${many(levels, 'level')} and won ${many(stars, 'star')}. Play with me!`, url: location.origin + ROOT + 'brain-games/index.htm', image: ogImage('home'), cardFor: { id: top, kind: 'all', games: ids.length, levels, stars } });
};

/* ---------- share card picture ---------- */
function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
const n0 = n => Number(n || 0).toLocaleString('en-US');
async function scorecard(r) {
  const g = MBG.meta(r.id), W = 1200, H = 630, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), F = '"Saira Condensed", Arial, sans-serif';
  const fit = (s, w, size, weight = 900) => { do { x.font = `${weight} ${size}px ${F}`; size -= 2; } while (x.measureText(s).width > w && size > 20); };
  const [thumb, logo] = await Promise.all([loadImg(MBG.art.cover(r.id)), loadImg(ROOT + 'images/medindia-logo.jpg'), document.fonts ? document.fonts.load(`900 60px ${F}`).catch(() => 0) : 0]);
  x.fillStyle = '#0E1015'; x.fillRect(0, 0, W, H); if (thumb) x.drawImage(thumb, 0, 0, 760, 570);
  const g1 = x.createLinearGradient(380, 0, 690, 0); g1.addColorStop(0, 'rgba(14,16,21,0)'); g1.addColorStop(1, '#0E1015'); x.fillStyle = g1; x.fillRect(380, 0, 400, H);
  const g2 = x.createLinearGradient(0, 400, 0, 540); g2.addColorStop(0, 'rgba(14,16,21,0)'); g2.addColorStop(1, '#0E1015'); x.fillStyle = g2; x.fillRect(0, 400, W, 140);
  x.fillStyle = '#fff'; x.fillRect(40, 36, 262, 56); if (logo) x.drawImage(logo, 52, 48, 238, 238 * logo.height / logo.width);
  const X = 690, w = W - X - 44, k = r.kind || 'score', star = (cx, cy, R, on) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * .45 : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fillStyle = on ? '#FFC93C' : 'rgba(255,255,255,.2)'; x.fill(); };
  const line = (s, y, size, col = '#fff', weight = 900) => { fit(s, w, size, weight); x.fillStyle = col; x.fillText(s, X, y); };
  x.fillStyle = '#E3263A'; x.fillRect(X, 60, 64, 8); line((k === 'all' ? 'My brain games' : g.name).toUpperCase(), 138, 72);
  if (k === 'score') {
    line(r.levelWin ? `LEVEL ${r.level} COMPLETE` : r.isBest ? 'NEW BEST SCORE' : r.level ? `LEVEL ${r.level}` : 'MY SCORE', 192, 40, '#FFC93C', 700); line(n0(r.score), 340, 168); line('POINTS', 402, 34, 'rgba(255,255,255,.75)', 700);
    if (r.levelWin) for (let i = 0; i < 3; i++) star(X + 28 + i * 68, 446, 28, i < r.stars);
    const st = streakNow(); if (st > 1) { x.font = `700 34px ${F}`; x.fillStyle = '#FFC93C'; x.fillText(`${st}-day streak`, X + (r.levelWin ? 220 : 0), 458); }
  } else if (k === 'game') {
    x.font = `600 42px ${F}`; x.fillStyle = '#fff'; let y = 208, cur = '', rows = 0;
    for (const q of String(g.tagline || g.intro || '').split(' ')) { if (cur && x.measureText(cur + ' ' + q).width > w) { if (++rows === 4) { cur += '…'; break; } x.fillText(cur, X, y); y += 52; cur = q; } else cur = cur ? cur + ' ' + q : q; }
    x.fillText(cur, X, y); x.fillStyle = '#FFC93C'; x.font = `700 40px ${F}`; x.fillText('FREE TO PLAY', X, 458);
  } else {
    const row = k === 'all' ? [[r.games, 'GAMES'], [r.levels, 'LEVELS'], [r.stars, 'STARS']] : [[r.levels, 'LEVELS DONE'], [r.stars, 'STARS']]; line('MY PROGRESS', 192, 40, '#FFC93C', 700);
    row.forEach(([v, l], i) => { const px = X + i * (w / row.length); fit(n0(v), w / row.length - 20, 130); x.fillStyle = '#fff'; x.fillText(n0(v), px, 340); x.font = `700 32px ${F}`; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(l, px, 388); }); star(X + 28, 446, 28, 1);
  }
  x.fillStyle = '#E3263A'; x.fillRect(0, 530, W, 100); x.fillStyle = '#fff'; x.font = `900 50px ${F}`; x.fillText('PLAY GAMES AT MEDINDIA', 40, 597);
  x.textAlign = 'right'; x.font = `600 34px ${F}`; x.fillText(PLACE, W - 40, 593); x.textAlign = 'left';
  if (k !== 'game') { x.font = `700 38px ${F}`; x.fillText(user ? `${user.name}: can you beat me?` : 'Can you beat me?', 40, 506); }
  return new Promise(res => c.toBlob(b => res(b && { blob: b, url: URL.createObjectURL(b) }), 'image/png'));
}

/* ---------- results: save score, rank, share, rate, read next, keep playing ---------- */
const TYPE = { calc: ['calc', 'Calculator'], article: ['book', 'Article'], quiz: ['quiz', 'Quiz'], news: ['news', 'News'] };
function suggestions(id, n = 3) {
  const g = MBG.meta(id), played = new Set(L.recent);
  const pool = D.games.filter(x => x.id !== id && !x.external);
  const same = U.shuffle(pool.filter(x => x.category === g.category && !played.has(x.id)));
  const other = U.shuffle(pool.filter(x => x.category !== g.category && !played.has(x.id)));
  return [...same, ...other, ...U.shuffle(pool)].filter((x, i, a) => a.indexOf(x) === i).slice(0, n);
}
function miniCards(list) {
  return `<div class="mini-cards">${list.map(x => `<a class="mini-card" href="${MBG.gameUrl(x.id)}" style="--cc:var(--cat-${x.category})"><span class="mini-th">${MBG.art.thumb(x.id)}</span><b>${esc(x.name)}</b></a>`).join('')}</div>`;
}
function readNext(id, n = 4) {
  const recs = (D.recommendations && D.recommendations[id]) || [];
  if (!recs.length) return '';
  return `<div class="rx-block"><p class="rx-title">Read next on Medindia</p><ul class="readnext compact">${recs.slice(0, n).map(r => `<li><a href="${r.url}" data-rec="${r.type}"><span class="rn-ic" aria-hidden="true">${MBG.icon((TYPE[r.type] || TYPE.article)[0])}</span><span><small>${(TYPE[r.type] || TYPE.article)[1]}</small>${esc(r.title)}</span></a></li>`).join('')}</ul></div>`;
}

MBG.on('result', async r => {
  if (r.opts && r.opts.noSocial) return;
  const g = MBG.meta(r.id); if (!g) return;
  // Wait for boot /me so a prior sign-in on another game page is restored before we ask again.
  try { await Promise.race([sessionReadyPromise, new Promise(res => setTimeout(res, 2500))]); } catch (e) {}
  if (!user) await refreshSession();
  L.completed++; L.playSec = (L.playSec || 0) + (r.durationSec || 0); L.recent = [r.id, ...L.recent.filter(x => x !== r.id)].slice(0, 12); bumpLocalStreak(); saveL();
  const scoreReq = { gameId: r.id, score: r.score, level: r.level || 0, mode: r.mode || '', stars: r.stars || 0, durationSec: r.durationSec || 0, playedUtc: new Date().toISOString() };
  const box = r.extra; if (!box) return;
  const pts = n0(r.score), shareO = { title: `${g.name} | Medindia Brain Games`, text: r.levelWin ? `I finished level ${r.level} of ${g.name} with ${r.stars} of 3 stars and ${pts} points! Can you beat me?` : `I scored ${pts} points${r.level ? ` on level ${r.level}` : ''} in ${g.name}! Can you beat me?`, url: r.challengeUrl, image: ogImage(r.id), gameId: r.id };
  const myRating = L.rated[r.id] || 0;
  box.innerHTML = `
    <div class="rx-save" data-rx-save>${user ? '<p class="rx-ok">Saving your score…</p>' : `<p><b>Save this score to the leaderboard</b><br><span class="fine">Sign in free to keep your scores, streak and favorites.</span></p><button class="cbtn red" data-rx-signin>Sign in & save</button>`}</div>
    ${streakNow() ? `<p class="rx-streak">${MBG.icon('flame')} <b>${streakNow()}-day streak</b>. Come back tomorrow to keep it going!</p>` : ''}
    <div class="rx-block rx-share"><p class="rx-title">${r.levelWin ? `Share level ${r.level}` : 'Share your score'}</p>${shareBlock(shareO)}</div>
    <details class="rx-more"><summary>Save or rate this game</summary>
    <div class="rx-block"><div class="toolbar">
      <button class="act ${isOn(r.id, 'fav') ? 'on' : ''}" data-act="fav" data-game="${r.id}" aria-pressed="${isOn(r.id, 'fav')}"><span aria-hidden="true">${isOn(r.id, 'fav') ? MBG.icon('heart') : MBG.icon('love')}</span> <span>${isOn(r.id, 'fav') ? 'Favorited' : 'Favorite'}</span></button>
      <button class="act ${isOn(r.id, 'bookmark') ? 'on' : ''}" data-act="bookmark" data-game="${r.id}" aria-pressed="${isOn(r.id, 'bookmark')}"><span aria-hidden="true">${MBG.icon('mark')}</span> <span>${isOn(r.id, 'bookmark') ? 'Bookmarked' : 'Bookmark'}</span></button></div></div>
    <div class="rx-block rx-rate"><p class="rx-title">Rate ${esc(g.name)}</p><div class="star-input" role="radiogroup" aria-label="Rate this game">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === myRating}" data-qstar="${i}" class="${i <= myRating ? 'on' : ''}" aria-label="${i} star${i > 1 ? 's' : ''}">★</button>`).join('')}</div><span class="fine" data-qmsg></span></div></details>
    <div class="rx-block"><p class="rx-title">Keep playing</p>${miniCards(suggestions(r.id))}</div>
    ${readNext(r.id, 2)}`;
  bindShare(box, shareO);
  fillCard(box, shareO, r);
  box.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => toggleFav(r.id, b.dataset.act)));
  box.querySelectorAll('[data-qstar]').forEach(b => b.addEventListener('click', () => quickRate(r.id, +b.dataset.qstar, box)));
  const si = box.querySelector('[data-rx-signin]'); if (si) si.addEventListener('click', () => authModal('save'));

  if (user) {
    try {
      const s = await api('scores', { method: 'POST', body: scoreReq });
      user = MBG.user = s.summary; paintUser();
      const sv = box.querySelector('[data-rx-save]');
      if (sv) sv.innerHTML = `<p class="rx-ok">Saved to the leaderboard. ${s.gameRank ? `You’re <b>#${s.gameRank}</b> in ${esc(g.name)}` : ''}${s.weekRank ? ` and <b>#${s.weekRank}</b> this week overall.` : '.'}</p><a class="cbtn white small" href="${ROOT}brain-games/leaderboard.htm">See leaderboard</a>`;
      reloadLeaderboards();
    } catch (x) {
      if (x.status === 401) { user = MBG.user = null; paintUser(); L.pending.push(scoreReq); saveL(); }
      const sv = box.querySelector('[data-rx-save]'); if (sv) sv.innerHTML = `<p class="err">Your score couldn’t be saved right now. ${esc(x.message)}</p>`;
    }
  } else {
    L.pending = [...L.pending, scoreReq].slice(-30); saveL();
    L.demo[r.id] = (L.demo[r.id] || 0) + 1; saveL();
    // The sign-in box itself opens when the player presses Next, just before an ad (game-ads.js), so results are never covered.
  }
});

async function quickRate(id, n, box) {
  const msg = box.querySelector('[data-qmsg]');
  const doIt = async () => {
    try { await api(`games/${id}/reviews`, { method: 'POST', body: { rating: n, comment: (await existingComment(id)) || '' } }); L.rated[id] = n; saveL();
      box.querySelectorAll('[data-qstar]').forEach(b => { b.classList.toggle('on', +b.dataset.qstar <= n); b.setAttribute('aria-checked', +b.dataset.qstar === n); });
      msg.textContent = 'Thanks for rating!'; MBG.sfx('coin'); reloadReviews(); }
    catch (x) { msg.textContent = x.message; }
  };
  if (!user) authModal('rate', doIt); else doIt();
}
async function existingComment(id) { try { const d = await api(`games/${id}/reviews?take=1`); return d.mine ? d.mine.comment : ''; } catch (e) { return ''; } }

/* ---------- leaderboards ---------- */
const lbCards = [];
function medal(n) { return n === 1 ? '🥇' : n === 2 ? '🥈' : n === 3 ? '🥉' : n; }
async function loadLb(st) {
  const list = st.card.querySelector('[data-lb-list]'); const meBox = st.card.querySelector('[data-lb-me]');
  try {
    const d = await api(`leaderboard?game=${encodeURIComponent(st.game)}&period=${st.period}&limit=${st.limit}`);
    const unit = st.game === 'all' ? 'pts' : 'pts';
    list.innerHTML = d.entries.length ? d.entries.map(e => `<li class="${e.isMe ? 'me' : ''}"><span class="lb-rank">${medal(e.rank)}</span><span class="lb-av" aria-hidden="true">${MBG.face(e.avatar)}</span><span class="lb-name">${esc(e.name)}${e.isMe ? ' <em>(you)</em>' : ''}</span><span class="lb-score">${e.score.toLocaleString('en-US')} <small>${unit}</small></span></li>`).join('')
      : `<li class="lb-empty">No scores ${st.period === 'all' ? 'yet' : st.period === 'today' ? 'today' : 'this ' + st.period} . Be the first! <a href="${st.game === 'all' ? ROOT + 'brain-games/index.htm#games' : MBG.gameUrl(st.game) + '?play=1'}">Play now</a></li>`.replace(' .', '.');
    if (d.me && !d.entries.some(e => e.isMe)) list.insertAdjacentHTML('beforeend', `<li class="me sep"><span class="lb-rank">${d.me.rank}</span><span class="lb-av" aria-hidden="true">${MBG.face(d.me.avatar)}</span><span class="lb-name">${esc(d.me.name)} <em>(you)</em></span><span class="lb-score">${d.me.score.toLocaleString('en-US')} <small>pts</small></span></li>`);
    if (meBox) { meBox.hidden = !d.me; if (d.me) meBox.innerHTML = `Your rank: <b>#${d.me.rank}</b> with ${d.me.score.toLocaleString('en-US')} points from ${d.me.games} game${d.me.games > 1 ? 's' : ''}.`; }
  } catch (x) { list.innerHTML = `<li class="lb-empty">The leaderboard couldn’t load. ${esc(x.message)}</li>`; }
}
function initLeaderboards() {
  $$('.lb-card[data-lb]').forEach(card => {
    const st = { card, game: card.dataset.lb, period: 'week', limit: +(card.dataset.limit || 10) };
    const scope = card.closest('section.lb-home') || card;
    const seg = scope.querySelector('.seg');
    if (seg && !seg._bound) { seg._bound = true; seg.querySelectorAll('[data-period]').forEach(b => b.addEventListener('click', () => {
      seg.querySelectorAll('[data-period]').forEach(x => x.setAttribute('aria-pressed', x === b));
      lbCards.filter(s => (s.card.closest('section.lb-home') || s.card) === scope).forEach(s => { s.period = b.dataset.period; loadLb(s); }); })); }
    const pick = card.querySelector('.lb-pick');
    if (pick) {
      const hashId = location.hash.slice(1); if (hashId && MBG.meta(hashId) && pick.querySelector(`option[value="${hashId}"]`)) st.game = hashId;
      if (st.game !== 'all' || pick.querySelector('option[value="all"]')) pick.value = st.game; else st.game = pick.value;
      pick.addEventListener('change', () => { st.game = pick.value; loadLb(st); });
    }
    const pressed = seg && seg.querySelector('[aria-pressed="true"]'); if (pressed) st.period = pressed.dataset.period;
    lbCards.push(st);
  });
}
function reloadLeaderboards() { lbCards.forEach(loadLb); }

/* ---------- ratings & comments (game page) ---------- */
let rev = null;
function starsHtml(n) { return `<span class="stars-static" style="--r:${n}" aria-label="${n} out of 5 stars">★★★★★</span>`; }
async function loadReviews(more) {
  if (!rev) return;
  try {
    const d = await api(`games/${rev.id}/reviews?skip=${more ? rev.skip : 0}&take=10`);
    if (!more) { rev.skip = 0; rev.list.innerHTML = ''; }
    const s = d.summary; rev.sec.querySelector('[data-rev-avg]').textContent = s.count ? s.average.toFixed(1) : '–';
    rev.sec.querySelector('[data-rev-stars]').style.setProperty('--r', s.average);
    rev.sec.querySelector('[data-rev-count]').textContent = `${s.count} rating${s.count === 1 ? '' : 's'}`;
    const bars = rev.sec.querySelector('[data-rev-bars]');
    if (bars) bars.innerHTML = [5, 4, 3, 2, 1].map(i => { const n = s.breakdown[i - 1] || 0; return `<div class="rev-bar"><span>${i} ★</span><i><em style="width:${s.count ? n * 100 / s.count : 0}%"></em></i><span>${n}</span></div>`; }).join('');
    $$('[data-rating-summary]').forEach(a => { a.querySelector('.stars-static').style.setProperty('--r', s.average); const t = a.querySelectorAll('span')[1]; if (t) t.innerHTML = s.count ? `<b>${s.average.toFixed(1)}</b> (${s.count} rating${s.count === 1 ? '' : 's'})` : 'Be the first to rate'; });
    if (d.mine && !more) { rev.rating = d.mine.rating; rev.text.value = d.mine.comment || ''; paintStars(); rev.form.querySelector('[type=submit]').textContent = 'Update'; }
    d.items.forEach(c => rev.list.insertAdjacentHTML('beforeend', `<li class="${c.mine ? 'mine' : ''}"><span class="rev-av" aria-hidden="true">${MBG.face(c.avatar)}</span><div><p class="rev-who"><b>${esc(c.name)}</b> ${starsHtml(c.rating)} <time datetime="${c.date}">${new Date(c.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time></p><p>${esc(c.comment)}</p></div></li>`));
    rev.skip += d.items.length; rev.more.hidden = d.items.length < 10;
    if (!rev.list.children.length) rev.list.innerHTML = '<li class="rev-empty">No comments yet. Tell other players what you think!</li>';
  } catch (x) { rev.list.innerHTML = `<li class="rev-empty">Comments couldn’t load. ${esc(x.message)}</li>`; }
}
function paintStars() { rev.form.querySelectorAll('[data-star]').forEach(b => { const on = +b.dataset.star <= rev.rating; b.classList.toggle('on', on); b.setAttribute('aria-checked', +b.dataset.star === rev.rating); }); }
function initReviews() {
  const sec = $('[data-reviews]'); if (!sec) return;
  rev = { sec, id: sec.dataset.reviews, form: sec.querySelector('[data-rev-form]'), list: sec.querySelector('[data-rev-list]'), more: sec.querySelector('[data-rev-more]'), text: sec.querySelector('textarea'), msg: sec.querySelector('[data-rev-msg]'), rating: 0, skip: 0 };
  rev.form.querySelectorAll('[data-star]').forEach(b => b.addEventListener('click', () => { rev.rating = +b.dataset.star; paintStars(); MBG.sfx('pop'); }));
  rev.form.addEventListener('submit', e => {
    e.preventDefault();
    if (!rev.rating) { rev.msg.textContent = 'Please pick 1 to 5 stars.'; return; }
    const post = async () => {
      rev.msg.textContent = '';
      try { const r = await api(`games/${rev.id}/reviews`, { method: 'POST', body: { rating: rev.rating, comment: rev.text.value.trim() } });
        L.rated[rev.id] = rev.rating; saveL(); rev.msg.textContent = r.held ? 'Thanks! Your comment will appear after a quick check.' : 'Thanks! Your review is posted.'; rev.msg.classList.add('ok'); MBG.sfx('coin'); loadReviews(); }
      catch (x) { rev.msg.textContent = x.message; }
    };
    if (!user) authModal('rate', post); else post();
  });
  rev.more.addEventListener('click', () => loadReviews(true));
  loadReviews();
}
function reloadReviews() { if (rev) loadReviews(); }

/* ---------- game page action bar ---------- */
function initActions() {
  $$('[data-game-actions]').forEach(bar => {
    const id = bar.dataset.gameActions, g = MBG.meta(id);
    bar.querySelectorAll('[data-act="fav"],[data-act="bookmark"]').forEach(b => b.addEventListener('click', () => toggleFav(id, b.dataset.act)));
    const sh = bar.querySelector('[data-act="share"]');
    if (sh) sh.addEventListener('click', () => shareSheet({ title: g.seoTitle || g.name, text: `Let’s play ${g.name}! It is free, with nothing to install.`, url: location.origin + MBG.gameUrl(id), image: ogImage(id), gameId: id }));
  });
}

/* ---------- exit intent: suggest games before the visitor leaves ---------- */
function initExitIntent() {
  if (sessionStorage.getItem('mbg-exit')) return;
  const page = document.body.dataset.bgPage; if (page !== 'game' && page !== 'hub') return;
  const t0 = Date.now(); let shown = false, lastY = scrollY, lastT = Date.now();
  const show = () => {
    if (shown || Date.now() - t0 < 12000 || $('.overlay.open') || document.body.classList.contains('in-game')) return;
    shown = true; try { sessionStorage.setItem('mbg-exit', '1'); } catch (e) {}
    const cur = document.body.dataset.game;
    const picks = cur ? suggestions(cur, 3) : U.shuffle(D.games.filter(g => !g.external && !L.recent.includes(g.id))).slice(0, 3);
    modal('Before you go…', `<p>Here are three games we think you’ll like. ${user ? 'Your scores are saved.' : 'Your progress is saved on this device.'}</p>${miniCards(picks)}
      ${cur ? readNext(cur, 2) : ''}<div class="toolbar"><button class="cbtn red" data-stay>Keep playing</button>${user ? '' : '<button class="cbtn white" data-si>Sign in to save scores</button>'}</div>`, (b, close) => {
      b.querySelector('[data-stay]').addEventListener('click', close);
      const si = b.querySelector('[data-si]'); if (si) si.addEventListener('click', () => { close(); authModal('save'); });
    }, 'exit-modal');
    try { window.gtag && window.gtag('event', 'exit_intent_shown', { page_type: page }); } catch (x) {}
  };
  document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 0) show(); });
  // Phones: a fast scroll back up toward the address bar usually means "leaving".
  addEventListener('scroll', () => { const now = Date.now(), dy = scrollY - lastY, dt = now - lastT; if (dy < -600 && dt < 400 && scrollY < 400) show(); lastY = scrollY; lastT = now; }, { passive: true });
}

/* ---------- boot (called by core.js) ---------- */
MBG.socialInit = async function () {
  $$('[data-open="account"]').forEach(b => b.addEventListener('click', () => user ? accountSheet() : authModal()));
  initActions(); initLeaderboards(); initReviews(); initExitIntent();
  paintUser();
  try {
    const u = await api('me');
    if (u) {
      user = MBG.user = u;
      if (u.token) setToken(u.token);
      if (L.pending.length) await afterSignIn(u, false);
    }
  } catch (e) {}
  finally { try { sessionReady(); } catch (e) {} }
  paintUser(); reloadLeaderboards();
};
})();
