/* Medindia Brain Games: Play together (live rooms).
   Create or join a room with a 6-letter code, the host picks a game, everyone gets the same puzzle (same seed),
   live scores update about once a second, then a podium. API: /api/brain-games/rooms (BrainGamesRoomService). */
(function(){
'use strict';
const MBG = window.MBG, U = MBG.util, { $, $$, esc, h } = U, ROOT = MBG.root || '/';
const app = $('#roomApp'); if (!app) return;
const AV = MBG.FACES;
const SKEY = 'mbg-room';
let me = null;          // { code, playerId, token }
let roundT0 = 0, startTimer = null, flushed = 0; const moveSubs = new Set();
let lastScore = 0, room = null, polling = null, openedRound = 0, lastScoreSent = 0, scoreTimer = null, finishedRound = 0, seenReactions = new Set();
let pick = { gameId: new URLSearchParams(location.search).get('game') || '', mode: 'quick', level: 1 };
let avatar = (MBG.user && MBG.user.avatar) || U.pick(AV); try { avatar = localStorage.getItem('mbg-face') || avatar; } catch (e) {} avatar = MBG.faceId(avatar);
let tag = 'all', lobbyKey = '';
const games = MBG.data.games.filter(g => g.multiplayer && !g.external);
if (!games.some(g => g.id === pick.gameId)) pick.gameId = games[0].id;

const view = v => $$('[data-view]', app).forEach(s => { s.hidden = s.dataset.view !== v; });
const err = t => { $('#roomErr').textContent = t || ''; };
const name = () => { try { return localStorage.getItem('mbg-nick') || (MBG.user && MBG.user.name) || ''; } catch (e) { return ''; } };
const saveName = n => { try { localStorage.setItem('mbg-nick', n); } catch (e) {} };
const auth = () => ({ playerId: me.playerId, token: me.token });

/* ---------- start screen ---------- */
$('#createName').value = name(); $('#joinName').value = name();
const ap = $('[data-avatar-pick]', app);
ap.innerHTML = AV.map(a => `<button type="button" role="radio" aria-checked="${a === avatar}" data-av="${a}" aria-label="${MBG.faceName[a]}" title="${MBG.faceName[a]}">${MBG.face(a)}</button>`).join('');
ap.setAttribute('role', 'radiogroup'); ap.setAttribute('aria-label', 'Pick an avatar');
ap.addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; avatar = b.dataset.av; try { localStorage.setItem('mbg-face', avatar); } catch (x) {} ap.querySelectorAll('[data-av]').forEach(x => x.setAttribute('aria-checked', x === b)); MBG.sfx('pop'); });

const rtab = t => { $$('[data-rtab]', app).forEach(b => b.setAttribute('aria-pressed', b.dataset.rtab === t)); $('#createForm').hidden = t !== 'create'; $('#joinForm').hidden = t !== 'join'; const from = t === 'join' ? '#createName' : '#joinName', to = t === 'join' ? '#joinName' : '#createName'; if ($(from).value && !$(to).value) $(to).value = $(from).value; err(); };
$$('[data-rtab]', app).forEach(b => b.addEventListener('click', () => { rtab(b.dataset.rtab); MBG.sfx('click'); }));
if (app.dataset.joinCode) rtab('join');
$('#createForm').addEventListener('submit', async e => {
  e.preventDefault(); err(); const n = $('#createName').value.trim(); if (!n) { err('Please enter a nickname.'); $('#createName').focus(); return; }
  try { const d = await MBG.api('rooms', { method: 'POST', body: { name: n, avatar } }); saveName(n); enter(d); MBG.sfx('level'); }
  catch (x) { err(x.message); }
});
$('#joinForm').addEventListener('submit', async e => {
  e.preventDefault(); err(); const code = $('#joinCode').value.trim().toUpperCase(), n = $('#joinName').value.trim();
  if (code.length !== 6) { err('Room codes have 6 letters and numbers.'); $('#joinCode').focus(); return; }
  if (!n) { err('Please enter a nickname.'); $('#joinName').focus(); return; }
  try { const d = await MBG.api(`rooms/${code}/join`, { method: 'POST', body: { name: n, avatar } }); saveName(n); enter(d); MBG.sfx('level'); }
  catch (x) { err(x.message); }
});
$('#joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });

function enter(d) {
  me = { code: d.room.code, playerId: d.playerId, token: d.token };
  try { sessionStorage.setItem(SKEY, JSON.stringify(me)); } catch (e) {}
  talkReset(); room = d.room; talkIn(room); openedRound = room.status === 'playing' || room.status === 'countdown' ? room.round : 0; // late joiners watch the current round
  view('room'); render(); startPolling();
  try { history.replaceState(null, '', location.pathname + '?code=' + me.code); } catch (e) {}
}

/* ---------- polling ---------- */
function startPolling() { stopPolling(); polling = setInterval(poll, 1000); poll(); }
function stopPolling() { if (polling) clearInterval(polling); polling = null; }
function setRoom(r) {
  // Answers can arrive out of order: never replace a newer move log with an older one.
  if (room && r.round === room.round && (r.moves || []).length < (room.moves || []).length) r.moves = room.moves;
  room = MBG.roomState = r; talkIn(r); moveSubs.forEach(f => f(room));
}
async function poll() {
  if (!me) return;
  try { setRoom(await MBG.api(`rooms/${me.code}?playerId=${me.playerId}&token=${me.token}&chat=${chatSeen}&signal=${sigSeen}`)); render(); }
  catch (x) { if (x.status === 404 || x.status === 403) { leaveLocal(); err(x.message); } }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) poll(); });

/* ---------- rendering ---------- */
function inviteText() { const g = room && MBG.meta(room.gameId); return `Join my game room${g ? ' for ' + g.name : ''}! Room code: ${me.code}`; }
function shareUrl() { return location.origin + ROOT + 'brain-games/play-together.htm?code=' + me.code; }
function render() {
  if (!room || !me) return;
  const mine = room.players.find(p => p.me) || {}; const host = !!mine.host;
  $('#roomCode').textContent = room.code;
  $('#playerCount').textContent = `(${room.players.length}/8)`;
  const slots = room.status === 'lobby' && room.players.length < 4 ? 4 - room.players.length : 0, ol = $('#roomPlayers'); ol.classList.toggle('many', room.players.length > 2 || slots > 0);
  const list = room.players.map((p, i) => `<li class="${p.me ? 'me' : ''}" data-pid="${p.id}"><span class="rp-av" aria-hidden="true">${MBG.face(p.avatar)}<i class="rp-rank">${room.status === 'lobby' ? '' : p.place || i + 1}</i></span>
    <span class="rp-name">${esc(p.name)}${p.host ? ' <span title="Host">' + MBG.icon('crown') + '</span>' : ''}${p.me ? ' <em>(you)</em>' : ''}${p.voice ? `<i class="vo v${p.voice}" data-vo="${p.id}">${ti(p.voice > 1 ? 'mic' : 'mic-off')}</i>` : ''}<small>${esc((p.progress || '').replace(/ @.*/, '') || (p.wins ? `${p.wins} win${p.wins > 1 ? 's' : ''}` : ''))}</small></span>
    <span class="rp-score">${room.status === 'lobby' ? '' : p.score.toLocaleString('en-US')}${p.done && room.status !== 'lobby' ? ' ' + MBG.icon('check') : ''}</span></li>`).join('') + (host || slots ? `<li class="slot" data-invite><span class="rp-av">${MBG.icon('plus')}</span><span class="rp-name">Invite<small>Send the code</small></span></li>` : '');
  if (ol._h !== list) { ol._h = list; ol.innerHTML = list; }
  showReactions();
  $$('[data-room-panel]').forEach(pn => { pn.hidden = pn.dataset.roomPanel !== room.status; });
  if (room.status === 'lobby') renderLobby(host);
  if (room.status === 'countdown') {
    $('#cdGame').textContent = `${MBG.meta(room.gameId).name} starts in`;
    $('#countdown').textContent = Math.max(1, Math.ceil(room.startInMs / 1000));
    // Everyone sets the same start moment as soon as they see the countdown, so the host has no head start.
    if (openedRound < room.round && !startTimer) startTimer = setTimeout(() => { startTimer = null; openRound(); }, Math.max(0, room.startInMs));
  }
  if (room.status === 'playing') {
    if (openedRound < room.round && (!mine.done || room.seats) && !startTimer) openRound();
    if (room.ending && flushed !== room.round && finishedRound !== room.round && !mine.done) { // the host ended the round: send the final score now
      flushed = finishedRound = room.round; clearTimeout(scoreTimer);
      sendScore(true, 'Finished');
    }
    $('#playingNote').textContent = mine.done ? (finishedRound === room.round ? 'You finished! Waiting for the others…' : 'You’ll join the next round. Watch the live scores!') : 'Your game is open. Live scores update as everyone plays.';
    $('#endRound').hidden = !host; $('#endRound').disabled = !!room.ending;
    updateLiveBar();
  }
  if (room.status === 'results') {
    if (MBG.closeOverlay && document.querySelector('.game-ov.open')) MBG.closeOverlay();
    renderResults(host);
  }
}
function renderLobby(host) {
  $('#lobbyTitle').textContent = host ? 'Pick a game' : 'Waiting for the host';
  $('#lobbyHint').textContent = host ? 'Everyone starts at the same moment. The highest score wins, and if scores are equal the faster player wins.' : 'The host is choosing a game. Share the code to bring more friends!';
  const gw = $('#roomGames'); gw.hidden = !host; $('#roomTools').hidden = !host; $('#roomModes').hidden = !host; $('#startRound').hidden = !host;
  const shown = MBG.meta(host ? pick.gameId : room.pickId), key = [host, shown && shown.id, room.players.length].join(); const rp = $('#roomPick'); rp.hidden = !shown;
  if (shown && rp.dataset.k !== shown.id) { rp.dataset.k = shown.id; rp.innerHTML = `<span class="rg-th">${MBG.art.thumb(shown.id)}</span><div><b>${esc(shown.name)}</b><p>${esc(shown.howTo[0] || shown.intro)}</p></div>`; }
  paintWish(shown);
  if (!host) { if (shown) { $('#lobbyTitle').textContent = 'Next up'; } return; }
  if (room.pickId !== pick.gameId && lobbyKey !== pick.gameId) { lobbyKey = pick.gameId; prefer({ gameId: pick.gameId }); }
  if (!$('#roomTools').children.length) {
    const TAGS = [['all', 'All'], ['new', 'New'], ['action', 'Action'], ['camera', 'Camera'], ['board', 'Board'], ['brain', 'Brain']];
    const fits = (g, t) => t === 'all' || (t === 'new' ? g.isNew : t === 'board' ? !!g.seats && g.category !== 'action' || g.id === 'medical-bingo' : t === 'brain' ? !['action', 'camera'].includes(g.category) && !g.seats : g.category === t);
    $('#roomTools').innerHTML = TAGS.filter(([t]) => games.some(g => fits(g, t))).map(([t, n]) => `<button type="button" data-t="${t}" aria-pressed="${t === tag}">${n}</button>`).join('');
    $('#roomTools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; tag = b.dataset.t; $$('[data-t]', $('#roomTools')).forEach(x => x.setAttribute('aria-pressed', x === b)); gw.querySelectorAll('[data-g]').forEach(x => { x.hidden = !fits(MBG.meta(x.dataset.g), tag); }); gw.scrollTop = 0; MBG.sfx('click'); });
  }
  if (!gw.children.length) {
    gw.innerHTML = games.map(g => `<button class="rg" data-g="${g.id}" aria-pressed="${g.id === pick.gameId}" style="--cc:var(--cat-${g.category})"><span class="rg-th">${MBG.art.thumb(g.id)}</span><b>${esc(g.name)}</b></button>`).join('');
    gw.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; pick.gameId = b.dataset.g; pick.level = 1; gw.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderLobby(true); MBG.sfx('pop'); });
    const sel = gw.querySelector('[aria-pressed="true"]'); if (sel) setTimeout(() => { gw.scrollTop = Math.max(0, sel.offsetTop - gw.offsetTop - 40); }, 50);
  }
  renderModes();
  $('#startRound').disabled = room.players.length < (MBG.meta(pick.gameId).seats ? 2 : 1);
  const sg = MBG.meta(pick.gameId); $('#lobbyHint').textContent = sg.id === 'word-imposter' ? `Word Imposter: 2 to 8 players, best with 4 or more. One of you will not know the word.${room.players.length < 2 ? ' Share the code: you need at least 2 players.' : ''}` : sg.id === 'hidden-virus' ? `Hidden Virus: 2 to 8 players, best with 4 or more. Bots fill the free places.${room.players.length < 2 ? ' Share the code: you need at least 2 players.' : ''}` : sg.seats ? `${sg.name}: up to ${sg.seats} players take turns, everyone else can watch.${room.players.length < 2 ? ' Share the code: you need at least 2 players.' : ''}` : $('#lobbyHint').textContent;
}
const prefer = body => MBG.api(`rooms/${me.code}/prefer`, { method: 'POST', body: { ...auth(), ...body } }).then(r => { setRoom(r); render(); }).catch(() => {});
/** Ludo: everyone may ask for a color. If two people want the same one, the first seat drawn gets it. */
function paintWish(g) {
  const w = $('#ludoWish'), mine = room.players.find(p => p.me) || {}; w.hidden = !g || g.id !== 'medical-ludo'; if (w.hidden) return;
  const taken = {}; room.players.forEach(p => { if (p.wish && !p.me) taken[p.wish] = p.name; });
  const html = `<p class="lvl-label">Your ludo color</p><div class="wish-row">${[['red', '#E3263A'], ['green', '#1FA35F'], ['yellow', '#F2B01E'], ['blue', '#2E6BE0']].map(([c, h]) => `<button type="button" data-w="${c}" aria-pressed="${mine.wish === c}" style="--w:${h}" aria-label="${c}${taken[c] ? ', also wanted by ' + esc(taken[c]) : ''}">${taken[c] ? esc(taken[c].slice(0, 1).toUpperCase()) : ''}</button>`).join('')}</div>`;
  if (w._h !== html) { w._h = html; w.innerHTML = html; }
}
$('#ludoWish').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b || !me) return; const mine = room.players.find(p => p.me) || {}; MBG.sfx('pop'); prefer({ wish: mine.wish === b.dataset.w ? '' : b.dataset.w }); });
$('#roomPlayers').addEventListener('click', e => { if (e.target.closest('[data-invite]') && me) $('#shareRoom').click(); });
function renderModes() {
  const g = MBG.meta(pick.gameId), box = $('#roomModes'), k = [g.id, pick.mode].join(); if (box.dataset.k === k && box.children.length) return; box.dataset.k = k;
  if (g.levels && !g.seats) box.innerHTML = `<label for="rmLevel" class="lvl-label">Level</label><select id="rmLevel" class="lb-pick">${U.range(20).map(i => `<option value="${i + 1}" ${i + 1 === pick.level ? 'selected' : ''}>Level ${i + 1}</option>`).join('')}</select>`;
  else if (g.seats && !g.modes) box.innerHTML = '';
  else if (g.modes) box.innerHTML = `<div class="seg" role="group" aria-label="Mode">${['quick', 'classic'].map(k => `<button data-mode="${k}" aria-pressed="${pick.mode === k}">${k === 'quick' ? 'Quick' : 'Classic'} · ${esc(g.modes[k])}</button>`).join('')}</div>`;
  else box.innerHTML = '';
  const lv = $('#rmLevel'); if (lv) lv.addEventListener('change', () => { pick.level = +lv.value; });
  box.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { pick.mode = b.dataset.mode; box.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
}
function renderResults(host) {
  // The server ranks by score, then by time. Equal score and time share the place, whoever hosts.
  const ps = room.players.filter(p => !room.seats || p.seat >= 0).sort((a, b) => a.place - b.place || b.score - a.score);
  const pod = [ps[1], ps[0], ps[2]], MEDAL = { 1: MBG.icon('gold'), 2: MBG.icon('silver'), 3: MBG.icon('bronze') };
  const secs = p => p.elapsedMs && !room.seats ? ` · ${(p.elapsedMs / 1000).toFixed(1)}s` : '';
  $('#podium').innerHTML = `<div class="pod-row">${pod.map((p, i) => p ? `<div class="pod pod-${p.place || [2, 1, 3][i]}"><span class="pod-av">${MBG.face(p.avatar)}</span><b>${esc(p.name)}</b><span>${p.score.toLocaleString('en-US')}${secs(p)}</span><i>${MEDAL[p.place] || ''}</i></div>` : '<div class="pod pod-empty"></div>').join('')}</div>
    ${ps.filter(p => p.place === 1 && p.score > 0).length > 1 ? '<p class="tie">It’s a tie! Both share first place.</p>' : ''}
    <p class="fine">${esc(MBG.meta(room.gameId).name)} · round ${room.round} · same score? The faster player wins.</p><button type="button" class="cbtn white small" data-pod-share>Share this result</button>`;
  { const mine = ps.find(p => p.me), g = MBG.meta(room.gameId), b = $('[data-pod-share]'), n = ps.length - 1; b.hidden = !mine; b.addEventListener('click', () => MBG.share({ title: g.name + ' with friends', text: `I came ${['', 'first', 'second', 'third'][mine.place] || 'number ' + mine.place} in ${g.name} with ${mine.score.toLocaleString('en-US')} points${n > 0 ? `, playing with ${n} friend${n === 1 ? '' : 's'}` : ''}! Join us next time.`, url: location.origin + MBG.gameUrl(g.id), gameId: g.id, cardFor: { id: g.id, score: mine.score } })); }
  if (finishedRound !== -room.round) { finishedRound = -room.round; const won = ps.some(p => p.me && p.place === 1 && p.score > 0); if (won) { MBG.confetti(); MBG.sfx('win'); MBG.nuri && MBG.nuri.say('You won the round!', 'wow'); } else MBG.sfx('level'); }
  $('#rematch').hidden = !host; $('#newGame').hidden = !host; $('#waitHost').hidden = host;
}
function updateLiveBar() {
  const bar = $('.room-livebar'); if (!bar) return;
  bar.firstChild.innerHTML = room.players.slice(0, 5).map((p, i) => `<span class="${p.me ? 'me' : ''}">${MBG.face(p.avatar)}${p.voice > 1 ? `<i class="vo v2" data-vo="${p.id}">${ti('mic')}</i>` : ''}${esc(p.name.length > 9 ? p.name.slice(0, 8) + '…' : p.name)} <b>${p.score.toLocaleString('en-US')}</b>${p.done ? ' ' + MBG.icon('check') : ''}</span>`).join('');
}
function showReactions() {
  (room.reactions || []).forEach(r => {
    const key = r.playerId + r.at; if (seenReactions.has(key)) return; seenReactions.add(key);
    const li = $(`#roomPlayers [data-pid="${r.playerId}"]`); if (!li) return;
    const card = li.closest('.room-card'); let fx = card.querySelector('.react-fx'); if (!fx) { fx = h('<div class="react-fx" aria-hidden="true"></div>'); card.appendChild(fx); }
    const f = h(`<span class="react-float">${MBG.emo(r.emoji)}</span>`); f.style.top = (li.offsetTop - 4) + 'px'; fx.appendChild(f); setTimeout(() => f.remove(), 1800);
    const bar = $('.room-livebar'); if (bar) { const g = h(`<span class="react-float in-bar" aria-hidden="true">${MBG.emo(r.emoji)}</span>`); bar.appendChild(g); setTimeout(() => g.remove(), 1800); }
  });
}

/* ---------- playing a round ---------- */
function openRound() {
  if (openedRound >= room.round) return;
  openedRound = room.round; lastScore = 0; roundT0 = MBG.roomT0 = performance.now();
  MBG.openGame(room.gameId, { room: true, seed: room.seed, mode: room.mode, level: room.level, link: room.seats ? boardLink() : null });
  setTimeout(() => {
    const box = $('.game-ov .ov-box .shell'); if (box && !$('.room-livebar', box)) box.insertBefore(h('<div class="room-livebar" aria-live="off"><div class="rl-ps"></div></div>'), box.children[1]); talkInGame(box);
    updateLiveBar();
  }, 60);
}
/** Shared move log for board games (ludo, chess). Every browser replays the same moves in the same order. */
function boardLink() {
  const mine = room.players.find(p => p.me) || {}, round = room.round;
  return {
    seat: mine.seat == null ? -1 : mine.seat, names: room.seatNames.slice(), wishes: (room.seatWishes || []).slice(), seats: room.seats,
    get moves() { return room && room.round === round ? room.moves : []; },
    async send(seq, move) { if (!me || !room || room.round !== round) return; try { setRoom(await MBG.api(`rooms/${me.code}/move`, { method: 'POST', body: { ...auth(), seq, move } })); } catch (e) {} },
    subscribe(f) { moveSubs.add(f); return () => moveSubs.delete(f); }
  };
}
const elapsed = () => Math.max(0, Math.round(performance.now() - roundT0));
function sendScore(done, progress, score) {
  if (!me) return Promise.resolve();
  return MBG.api(`rooms/${me.code}/score`, { method: 'POST', body: { ...auth(), score: score == null ? lastScore : score, done, progress, elapsedMs: done ? elapsed() : 0 } }).then(r => { setRoom(r); render(); });
}
MBG.on('score', d => {
  if (!me || !room || !d.session.opts.room || room.status !== 'playing') return;
  clearTimeout(scoreTimer); lastScore = d.score;
  const send = () => { if (!me) return; lastScoreSent = Date.now(); MBG.api(`rooms/${me.code}/score`, { method: 'POST', body: { ...auth(), score: d.score, done: false, progress: d.progress } }).then(r => { setRoom(r); updateLiveBar(); }).catch(() => {}); };
  if (Date.now() - lastScoreSent > 700) send(); else scoreTimer = setTimeout(send, 700);
});
MBG.on('result', async d => {
  if (!me || !d.opts || !d.opts.room) return;
  clearTimeout(scoreTimer); finishedRound = room.round;
  if (flushed !== room.round) { const el = d.elapsedMs; for (let k = 0; k < 3; k++) { try { setRoom(await MBG.api(`rooms/${me.code}/score`, { method: 'POST', body: { ...auth(), score: d.score, done: true, progress: 'Finished', elapsedMs: el } })); break; } catch (e) { await new Promise(r => setTimeout(r, 500)); } } }
  if (d.extra) d.extra.innerHTML = '<p class="rx-ok">Score sent to the room! Back to the room in a moment…</p>';
  setTimeout(() => { if (document.querySelector('.game-ov.open')) MBG.closeOverlay(); render(); }, 2200);
});
MBG.on('close', () => {
  // Closing the game early counts as finishing with the current score.
  if (me && room && room.status === 'playing' && finishedRound !== room.round) {
    finishedRound = room.round;
    sendScore(true, 'Left the game').catch(() => {});
  }
});

/* ---------- host controls ---------- */
const start = async (gameId) => {
  try { room = await MBG.api(`rooms/${me.code}/start`, { method: 'POST', body: { ...auth(), gameId: gameId || pick.gameId, mode: pick.mode, level: pick.level } }); render(); }
  catch (x) { MBG.toast(x.message); }
};
$('#startRound').addEventListener('click', () => start());
$('#rematch').addEventListener('click', () => { if (MBG.meta(room.gameId).levels) pick.level = (room.level || 1); start(room.gameId); });
$('#newGame').addEventListener('click', async () => { try { room = await MBG.api(`rooms/${me.code}/lobby`, { method: 'POST', body: auth() }); render(); } catch (x) { MBG.toast(x.message); } });
$('#endRound').addEventListener('click', async () => { try { room = await MBG.api(`rooms/${me.code}/end`, { method: 'POST', body: auth() }); render(); } catch (x) { MBG.toast(x.message); } });

/* ---------- share, reactions, leave ---------- */
$('#roomShare').innerHTML = `<button class="cbtn red small" id="shareRoom">Invite friends</button><button class="cbtn white small" id="copyRoom">Copy link</button>`;
$('#shareRoom').addEventListener('click', () => MBG.share({ title: 'Play Brain Games with me', text: inviteText(), url: shareUrl() }));
$('#copyRoom').addEventListener('click', e => { const b = e.currentTarget; try { navigator.clipboard.writeText(MBG.shareMessage(inviteText(), shareUrl())).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1500); }); } catch (x) { prompt('Copy this link:', shareUrl()); } });
$('#reacts').innerHTML = [['👏', 'clap'], ['😂', 'laugh'], ['🔥', 'fire'], ['😮', 'wow'], ['🎉', 'party'], ['💪', 'strong']].map(([e, n]) => `<button data-r="${e}" aria-label="Send ${n}">${MBG.emo(e)}</button>`).join('');
$('#reacts').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b || !me) return; MBG.sfx('pop'); MBG.api(`rooms/${me.code}/react`, { method: 'POST', body: { ...auth(), emoji: b.dataset.r } }).then(r => { setRoom(r); render(); }).catch(() => {}); });
function leaveLocal() { voiceOff(true); talkReset(); stopPolling(); clearTimeout(startTimer); startTimer = null; me = null; room = null; try { sessionStorage.removeItem(SKEY); } catch (e) {} view('start'); try { history.replaceState(null, '', location.pathname); } catch (e) {} }
$('#leaveRoom').addEventListener('click', async () => { if (me) { try { await MBG.api(`rooms/${me.code}/leave`, { method: 'POST', body: auth() }); } catch (e) {} } leaveLocal(); });

/* ---------- chat and voice talk ----------
   Chat goes through the room API. Voice goes straight from browser to browser (WebRTC): the server only passes on the connection details. */
const TI = { mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/>', 'mic-off': '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M4 3l16 18"/>', chat: '<path d="M4 5h16v11H11l-4.500 4v-4H4z" fill="currentColor"/>', send: '<path d="M4 4l17 8-17 8 3-8z" fill="currentColor"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>' };
function ti(n) { return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TI[n]}</svg>`; }
let chatSeen = 0, sigSeen = 0, lines = [], unread = 0, voice = null; const quiet = new Set(), QUICK = ['Hi all!', 'Good game', 'Wait for me', 'One more?', 'Help!', 'Well played'];
const LOG = () => $$('.tk-log'), lineHtml = c => { const p = room && room.players.find(q => q.id === c.playerId), mine = me && c.playerId === me.playerId; return `<li class="${mine ? 'me' : ''}"><span class="face-s">${p ? MBG.face(p.avatar) : ''}</span><p><b>${esc(mine ? 'You' : c.name)}</b>${esc(c.text)}</p></li>`; };
const talkHtml = () => `<div class="tk-h"><b>Chat</b><div class="tk-v"></div></div><ol class="tk-log" aria-live="polite" aria-label="Chat messages"></ol><div class="tk-q">${QUICK.map(q => `<button type="button" data-q="${q}">${q}</button>`).join('')}</div><form class="tk-f"><input maxlength="160" autocomplete="off" enterkeyhint="send" placeholder="Write a message" aria-label="Write a message"><button type="submit" aria-label="Send">${ti('send')}</button></form>`;
function talkReset() { chatSeen = sigSeen = unread = 0; lines = []; quiet.clear(); LOG().forEach(l => { l.innerHTML = ''; }); }
function paintLog() { const html = lines.length ? lines.filter(c => !quiet.has(c.playerId)).map(lineHtml).join('') : '<li class="none">Say hello to your friends.</li>'; LOG().forEach(l => { if (l._h === html) return; l._h = html; l.innerHTML = html; l.scrollTop = l.scrollHeight; }); }
function paintVoice() {
  const n = room ? room.players.filter(p => p.voice).length : 0, html = voice ? `<button type="button" data-v="mute" class="${voice.on ? 'on' : ''}" ${voice.mic ? '' : 'disabled'}>${ti(voice.on ? 'mic' : 'mic-off')}${voice.on ? 'Mic on' : voice.mic ? 'Muted' : 'Listening'}</button><button type="button" data-v="off">Leave talk</button>` : `<button type="button" data-v="join" class="go">${ti('mic')}Talk${n ? ` (${n})` : ''}</button>`;
  $$('.tk-v').forEach(e => { if (e._h !== html) { e._h = html; e.innerHTML = html; } });
  const m = $('.rl-t [data-v]'); if (m) { const k = voice ? (voice.on ? 'on' : 'mute') : 'off'; if (m.dataset.k !== k) { m.dataset.k = k; m.dataset.v = voice ? 'mute' : 'join'; m.innerHTML = ti(voice && voice.on ? 'mic' : 'mic-off'); m.setAttribute('aria-label', voice ? (voice.on ? 'Mute my microphone' : 'Turn my microphone on') : 'Talk with your friends'); } }
}
function talkIn(r) {
  (r.chat || []).forEach(c => { if (c.id <= chatSeen) return; chatSeen = c.id; lines.push(c); if (lines.length > 60) lines.shift(); const mine = me && c.playerId === me.playerId; if (mine || quiet.has(c.playerId)) return; MBG.sfx('pop'); const g = $('.tk-game'); if (g && g.hidden) { unread++; const f = $('.tk-feed'); if (f) { const e = h(`<p><b>${esc(c.name)}</b> ${esc(c.text)}</p>`); f.append(e); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => e.remove(), 6000); } } });
  const u = $('.rl-t .n'); if (u) { u.textContent = unread; u.hidden = !unread; } paintLog(); paintVoice(); voiceSync(r);
}
const sayIt = t => { t = t.trim(); if (!t || !me) return Promise.resolve(false); return MBG.api(`rooms/${me.code}/chat`, { method: 'POST', body: { ...auth(), text: t } }).then(r => { setRoom(r); return true; }).catch(x => { MBG.toast(x.message); return false; }); };
function wireTalk(e) {
  e.innerHTML = talkHtml(); const i = e.querySelector('input'); i.disabled = false;
  e.querySelector('form').addEventListener('submit', async x => { x.preventDefault(); const t = i.value; i.value = ''; if (!await sayIt(t) && t.trim()) i.value = t; });
  e.addEventListener('click', x => { const q = x.target.closest('[data-q]'); if (q) sayIt(q.dataset.q); });
  ['keydown', 'keyup', 'keypress'].forEach(k => e.addEventListener(k, x => { x.stopPropagation(); if (k === 'keydown' && x.key === 'Escape' && e.classList.contains('tk-game')) openTalk(false); })); LOG().forEach(l => { l._h = null; }); $$('.tk-v').forEach(v => { v._h = null; });
}
wireTalk($('#roomTalk'));
const openTalk = on => { const g = $('.tk-game'); if (!g) return; g.hidden = !on; if (on) { unread = 0; if (document.pointerLockElement) document.exitPointerLock(); const f = $('.tk-feed'); if (f) f.innerHTML = ''; LOG().forEach(l => { l.scrollTop = l.scrollHeight; }); if (matchMedia('(hover:hover)').matches) g.querySelector('input').focus(); } const u = $('.rl-t .n'); if (u) u.hidden = true; };
/** The same chat inside a running game: two buttons in the score bar, a panel, and new messages as short lines. */
function talkInGame(box) {
  const bar = $('.room-livebar', box); bar.append(h(`<div class="rl-t"><button type="button" data-v="join"></button><button type="button" data-chat aria-label="Open the chat">${ti('chat')}<b class="n" hidden></b></button></div>`)); box.append(h('<div class="tk-feed" aria-hidden="true"></div>')); const g = h('<div class="talk tk-game" hidden></div>'); box.append(g); wireTalk(g); g.querySelector('.tk-h').append(h(`<button type="button" class="tk-x" aria-label="Close the chat">${ti('close')}</button>`)); g.querySelector('.tk-x').addEventListener('click', () => openTalk(false)); bar.querySelector('[data-chat]').addEventListener('click', () => openTalk(g.hidden)); paintLog(); paintVoice();
}
/* while the mouse is locked in a 3D game: Enter opens the chat, V turns the microphone on or off */
document.addEventListener('keydown', e => { if (!document.pointerLockElement || !me || !$('.tk-game')) return; if (e.key === 'Enter') { e.preventDefault(); openTalk(true); } if (e.code === 'KeyV' && voice && voice.mic && !e.repeat) voiceMute(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || !me || !b.closest('.tk-v,.rl-t')) return; ({ join: voiceOn, mute: voiceMute, off: () => voiceOff() })[b.dataset.v](); });
const tellVoice = (state, join) => MBG.api(`rooms/${me.code}/voice`, { method: 'POST', body: { ...auth(), state, join: !!join } }).then(setRoom).catch(() => {});
async function voiceOn() {
  if (voice || voiceOn.busy) return; if (!window.RTCPeerConnection) { MBG.toast('This browser cannot do voice talk.'); return; } if (!window.isSecureContext) { MBG.toast('Voice talk needs a secure page (https).', 4000); return; }
  voiceOn.busy = true; let mic = null; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (x) { MBG.toast('No microphone, so you can only listen. You can allow it in the browser settings of this page.', 4500); } voiceOn.busy = false; if (!me) { if (mic) mic.getTracks().forEach(t => t.stop()); return; }
  const AC = window.AudioContext || window.webkitAudioContext; voice = { mic, on: !!mic, peers: new Map(), ac: AC ? new AC() : null, me: me.playerId }; if (voice.ac && voice.ac.resume) voice.ac.resume(); if (mic) voice.level = meter(mic); voice.timer = setInterval(showLevels, 160); sigSeen = 0; await tellVoice(mic ? 2 : 1, true); paintVoice(); MBG.sfx('level');
}
function voiceMute() { if (!voice || !voice.mic) return; voice.on = !voice.on; voice.mic.getAudioTracks().forEach(t => { t.enabled = voice.on; }); tellVoice(voice.on ? 2 : 1); paintVoice(); MBG.sfx('click'); }
function voiceOff(silent) { if (!voice) return; const v = voice; voice = null; clearInterval(v.timer); v.peers.forEach(p => p.close()); if (v.mic) v.mic.getTracks().forEach(t => t.stop()); if (v.ac) v.ac.close().catch(() => {}); if (!silent && me) tellVoice(0); $$('.talking').forEach(e => e.classList.remove('talking')); paintVoice(); }
function meter(stream) { const ac = voice && voice.ac; if (!ac) return () => 0; const a = ac.createAnalyser(); a.fftSize = 256; ac.createMediaStreamSource(stream).connect(a); const d = new Uint8Array(a.fftSize); return () => { a.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128)); return m / 128; }; }
function showLevels() { if (!voice || !room) return; room.players.forEach(p => { const q = voice.peers.get(p.id), on = p.me ? voice.on && voice.level && voice.level() > .05 : q && q.level && q.level() > .035; $$(`[data-vo="${p.id}"]`).forEach(e => e.classList.toggle('talking', !!on)); }); }
const ICE = (() => { try { return JSON.parse(app.dataset.ice || '[]'); } catch (e) { return []; } })();
/** One connection to one friend. All network addresses are collected first, so a connection needs only two messages. */
function peer(p) {
  const pc = new RTCPeerConnection({ iceServers: ICE }), au = new Audio(), o = { id: p.id, join: p.voiceJoin, pc, au, t: Date.now(), close() { try { pc.close(); } catch (e) {} au.srcObject = null; if (voice) voice.peers.delete(p.id); } }; au.autoplay = true; au.muted = quiet.has(p.id); voice.peers.set(p.id, o);
  pc.ontrack = e => { au.srcObject = e.streams[0] || new MediaStream([e.track]); au.play().catch(() => {}); o.level = meter(au.srcObject); }; pc.onconnectionstatechange = () => { o.state = pc.connectionState; if (['failed', 'closed'].includes(o.state)) o.close(); };
  if (voice.mic) voice.mic.getTracks().forEach(t => pc.addTrack(t, voice.mic)); else pc.addTransceiver('audio', { direction: 'recvonly' }); return o;
}
const gathered = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
const post = (to, d) => me && MBG.api(`rooms/${me.code}/signal`, { method: 'POST', body: { ...auth(), to, data: JSON.stringify(d) } }).catch(() => {});
async function offer(p) { const o = peer(p); try { await o.pc.setLocalDescription(await o.pc.createOffer()); await gathered(o.pc); post(p.id, { k: 'offer', sdp: o.pc.localDescription.sdp }); } catch (e) { o.close(); } }
async function onSignal(from, d) {
  const p = room.players.find(q => q.id === from); if (!p || !voice) return;
  if (d.k === 'offer') { const old = voice.peers.get(from); if (old) old.close(); const o = peer(p); try { await o.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); await o.pc.setLocalDescription(await o.pc.createAnswer()); await gathered(o.pc); post(from, { k: 'answer', sdp: o.pc.localDescription.sdp }); } catch (e) { o.close(); } }
  else if (d.k === 'answer') { const o = voice.peers.get(from); if (o && o.pc.signalingState === 'have-local-offer') o.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(() => o.close()); }
}
function voiceSync(r) {
  if (!voice || !me) return; const mine = r.players.find(p => p.me); if (!mine || !mine.voice) return;
  (r.signals || []).forEach(x => { if (x.id <= sigSeen) return; sigSeen = x.id; try { onSignal(x.from, JSON.parse(x.data)); } catch (e) {} });
  voice.peers.forEach(o => { const p = r.players.find(q => q.id === o.id); if (!p || !p.voice || p.voiceJoin !== o.join || (o.state !== 'connected' && Date.now() - o.t > 15000)) o.close(); });
  /* of two players, the one whose id comes first calls the other */
  r.players.forEach(p => { if (!p.me && p.voice && !voice.peers.has(p.id) && me.playerId < p.id) offer(p); });
}
/* tap a friend in the list to stop hearing and reading them */
$('#roomPlayers').addEventListener('click', e => { const li = e.target.closest('[data-pid]'); if (!li || li.classList.contains('me') || !room) return; const id = li.dataset.pid, p = room.players.find(q => q.id === id); if (!p) return; if (quiet.has(id)) quiet.delete(id); else quiet.add(id); const o = voice && voice.peers.get(id); if (o) o.au.muted = quiet.has(id); MBG.toast(quiet.has(id) ? `${p.name} is muted for you. Tap again to undo.` : `You hear and read ${p.name} again.`); paintLog(); });
window.addEventListener('pagehide', () => voiceOff(true));
if (MBG.debug) MBG.debug.voice = () => voice && { on: voice.on, mic: !!voice.mic, peers: [...voice.peers.values()].map(o => ({ s: o.pc.connectionState, lv: o.level ? o.level() : null })) };

/* ---------- resume or auto-join ---------- */
(async () => {
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem(SKEY)); } catch (e) {}
  const code = (app.dataset.joinCode || '').toUpperCase();
  if (saved && (!code || code === saved.code)) {
    me = saved;
    try { room = await MBG.api(`rooms/${me.code}?playerId=${me.playerId}&token=${me.token}`); talkIn(room); openedRound = room.round; view('room'); render(); startPolling(); return; }
    catch (e) { me = null; try { sessionStorage.removeItem(SKEY); } catch (x) {} }
  }
  if (code) { rtab('join'); $('#joinCode').value = code; if (name()) $('#joinName').value = name(); $('#joinName').focus(); MBG.toast(`You're invited to room ${code}. Enter a nickname to join!`, 3500); }
})();
})();
