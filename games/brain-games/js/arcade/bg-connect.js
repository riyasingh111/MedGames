/* Medindia Brain Games connector for games that live outside the arcade
   (Medical Word Game, Healthy Body Challenge, or any future game).

   1. Add the game to wwwroot/games/brain-games/data/games.json with "external": true and its page slug
      (medical-word-game and health-game are already there).
   2. Include this file on the game page:
        <script src="~/games/brain-games/js/arcade/bg-connect.js" asp-append-version="true"></script>
   3. When a game or level ends, call:
        MedindiaBrainGames.reportScore({ gameId: 'medical-word-game', score: 1234, level: 3, stars: 2 })
          .then(r => { if (r.saved) console.log('rank', r.gameRank); else console.log('saved locally until sign-in'); });
      Signed-in players' scores go straight to the leaderboard. Other players' scores are kept in the browser and saved
      automatically the next time they sign in on any Brain Games page.
   4. Optional: MedindiaBrainGames.leaderboardUrl('medical-word-game') gives a link to the full leaderboard. */
(function () {
  'use strict';
  var root = (document.body && document.body.getAttribute('data-root')) || '/';
  var API = root.replace(/\/?$/, '/') + 'api/brain-games/';
  var LKEY = 'mbg-social-v1';

  var TOKEN_KEY = 'mbg-session-token';
  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function authHeaders(extra) {
    var h = extra || {};
    var tok = getToken();
    if (tok) h['X-BrainGames-Token'] = tok;
    return h;
  }

  function readLocal() { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (e) { return {}; } }
  function writeLocal(v) { try { localStorage.setItem(LKEY, JSON.stringify(v)); } catch (e) {} }

  function queue(req) {
    var l = readLocal(); l.pending = (l.pending || []).concat([req]).slice(-30);
    l.completed = (l.completed || 0) + 1; l.recent = [req.gameId].concat((l.recent || []).filter(function (x) { return x !== req.gameId; })).slice(0, 12);
    writeLocal(l);
  }

  window.MedindiaBrainGames = {
    reportScore: function (o) {
      var req = { gameId: o.gameId, score: Math.max(0, Math.round(o.score || 0)), level: o.level || 0, mode: o.mode || '', stars: o.stars || 0, durationSec: o.durationSec || 0, playedUtc: new Date().toISOString() };
      return fetch(API + 'scores', { method: 'POST', credentials: 'same-origin', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(req) })
        .then(function (res) {
          if (res.status === 401) { queue(req); return { saved: false, signedIn: false }; }
          return res.json().then(function (j) { return j && j.ok ? { saved: true, signedIn: true, best: j.data.best, gameRank: j.data.gameRank, weekRank: j.data.weekRank } : { saved: false, signedIn: true, message: j && j.message }; });
        })
        .catch(function () { queue(req); return { saved: false, offline: true }; });
    },
    leaderboardUrl: function (gameId) { return root.replace(/\/?$/, '/') + 'brain-games/leaderboard.htm' + (gameId ? '#' + gameId : ''); },
    me: function () {
      return fetch(API + 'me', { credentials: 'same-origin', headers: authHeaders() })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.data && j.data.token) {
            try { localStorage.setItem(TOKEN_KEY, j.data.token); } catch (e) {}
          }
          return j && j.data;
        })
        .catch(function () { return null; });
    }
  };
})();
