// Brain Games hub (/MedGames/brain-games/index.htm)
// Shows a small "welcome back" strip using the progress the games keep in localStorage.
// Read-only: it never writes or clears anything.
(function () {
    'use strict';

    function readJson(key) {
        try {
            var raw = window.localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function init() {
        var box = document.getElementById('mg-welcome');
        if (!box) return;

        var user = readJson('mwq_user');
        var streak = readJson('mwq_streak');
        var name = user && typeof user.name === 'string' ? user.name.trim() : '';
        if (!name || name === 'Player') return;

        var text = 'Welcome back, ' + name + '!';
        if (typeof streak === 'number' && streak > 0) {
            text += ' Current streak: ' + streak + (streak === 1 ? ' day' : ' days') + '.';
        }
        box.textContent = text;
        box.classList.add('is-visible');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
