// js/brain-games/word-search/word-search.js
// Medical Word Search - UI and game logic.
//
// Data   : GET /data/word-levels.json  (ApiResponse<LevelsDatasetDto>)
// Grid   : window.WordSearchGenerator (ws-generator.js)
// Storage: localStorage key "mwq_ws_progress" (shared "mwq_" prefix of the Medical Games; never clears other keys)
(function () {
    'use strict';

    var API_URL = '/MedGames/data/word-levels.json';
    var STORE_KEY = 'mwq_ws_progress';
    var POINTS_PER_LETTER = 10;
    var HINT_PENALTY = 15;
    var TIME_BONUS_BASE_SECONDS = 300;
    var HIGHLIGHT_COLORS = ['#fde68a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#ddd6fe', '#fed7aa',
                            '#a7f3d0', '#fecaca', '#c7d2fe', '#fef08a', '#99f6e4', '#e9d5ff'];

    var el = {};
    var dataset = null;          // { levels: [...] }
    var game = null;             // current puzzle state
    var drag = null;             // active pointer drag
    var anchor = null;           // first tapped cell (tap-tap selection)
    var timerId = null;
    var hintTimerId = null;

    // ---------------------------------------------------------------- helpers

    function $(id) { return document.getElementById(id); }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function formatTime(totalSeconds) {
        var m = Math.floor(totalSeconds / 60);
        var s = totalSeconds % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function loadProgress() {
        try {
            var raw = localStorage.getItem(STORE_KEY);
            var parsed = raw ? JSON.parse(raw) : null;
            if (parsed && typeof parsed === 'object') {
                parsed.done = parsed.done || {};
                return parsed;
            }
        } catch (e) { /* ignore corrupted data */ }
        return { lastLevel: 1, done: {} };
    }

    function saveProgress(progress) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* storage unavailable */ }
    }

    // Difficulty is derived from the dataset level number.
    function bandFor(level) {
        var sets = window.WordSearchGenerator.DIRECTION_SETS;
        if (level <= 8) return { name: 'Easy', size: 12, count: 8, directions: sets.easy };
        if (level <= 16) return { name: 'Medium', size: 12, count: 10, directions: sets.medium };
        return { name: 'Hard', size: 14, count: 12, directions: sets.hard };
    }

    function setStatus(message, kind) {
        el.status.textContent = message || '';
        el.status.className = 'ws-status' + (kind ? ' ws-status-' + kind : '');
    }

    // ---------------------------------------------------------------- data

    async function loadDataset() {
        el.loading.hidden = false;
        el.error.hidden = true;
        try {
            var response = await fetch(API_URL, { headers: { 'Accept': 'application/json' } });
            var envelope = await response.json();
            if (!response.ok || !envelope || envelope.success === false || !envelope.data) {
                throw new Error((envelope && envelope.message) || 'Unable to load the medical terms.');
            }
            dataset = envelope.data;
            if (!dataset.levels || !dataset.levels.length) throw new Error('No puzzle levels are available.');
            return true;
        } catch (err) {
            el.loading.hidden = true;
            el.error.hidden = false;
            el.errorText.textContent = (err && err.message) || 'Unable to load the medical terms.';
            return false;
        }
    }

    function findLevel(levelNumber) {
        for (var i = 0; i < dataset.levels.length; i++) {
            if (dataset.levels[i].level === levelNumber) return dataset.levels[i];
        }
        return dataset.levels[0];
    }

    function pickWords(levelData, band) {
        var gen = window.WordSearchGenerator;
        var candidates = (levelData.words || []).filter(function (w) {
            return w && /^[A-Za-z]+$/.test(w.word) && w.word.length >= 4 && w.word.length <= band.size;
        });
        candidates = gen.shuffle(candidates, Math.random);

        var chosen = [];
        for (var i = 0; i < candidates.length && chosen.length < band.count; i++) {
            var upper = candidates[i].word.toUpperCase();
            // Avoid a word hidden inside another one (e.g. HEART / HEARTBEAT): selection would be ambiguous.
            var clash = chosen.some(function (c) {
                return c.upper.indexOf(upper) !== -1 || upper.indexOf(c.upper) !== -1;
            });
            if (!clash) chosen.push({ upper: upper, source: candidates[i] });
        }
        return chosen;
    }

    // ---------------------------------------------------------------- puzzle lifecycle

    function newPuzzle(levelNumber) {
        stopTimer();
        clearAnchor();
        clearPreview();
        if (hintTimerId) { clearTimeout(hintTimerId); hintTimerId = null; }
        el.modal.hidden = true;

        var levelData = findLevel(levelNumber);
        var band = bandFor(levelData.level);
        var chosen = pickWords(levelData, band);
        var generated = window.WordSearchGenerator.generate(
            chosen.map(function (c) { return c.upper; }),
            { size: band.size, directions: band.directions, attempts: 60 });

        var sourceByWord = {};
        chosen.forEach(function (c) { sourceByWord[c.upper] = c.source; });

        var words = generated.placed.map(function (p, index) {
            var src = sourceByWord[p.word] || {};
            return {
                word: p.word,
                hint: src.hint || '',
                url: src.medindiaUrl || ('https://www.medindia.net/glossary/' + p.word.toLowerCase() + '.htm'),
                cells: p.cells,
                found: false,
                color: HIGHLIGHT_COLORS[index % HIGHLIGHT_COLORS.length]
            };
        });
        // Alphabetical order keeps the list stable and easy to scan.
        words.sort(function (a, b) { return a.word < b.word ? -1 : (a.word > b.word ? 1 : 0); });

        game = {
            level: levelData.level,
            theme: levelData.theme,
            band: band,
            size: generated.size,
            grid: generated.grid,
            words: words,
            foundCount: 0,
            wrong: 0,
            hints: 0,
            score: 0,
            seconds: 0,
            started: false,
            finished: false,
            clueMode: !!(game && game.clueMode)
        };

        var progress = loadProgress();
        progress.lastLevel = game.level;
        saveProgress(progress);

        renderHeader();
        renderGrid();
        renderWords();
        updateStats();
        el.loading.hidden = true;
        el.app.hidden = false;
        setStatus('Find the ' + words.length + ' hidden terms. Drag across letters, or tap the first and last letter.');
    }

    function renderHeader() {
        el.theme.textContent = 'Level ' + game.level + ' · ' + game.theme;
        el.band.textContent = game.band.name;
        el.band.className = 'ws-band ws-band-' + game.band.name.toLowerCase();
        $('ws-level-select').value = String(game.level);
        $('ws-directions').textContent = game.band.name === 'Hard'
            ? 'Words run in any direction, including backwards.'
            : (game.band.name === 'Medium'
                ? 'Words run across, down and diagonally.'
                : 'Words run across, down and diagonally downwards.');
    }

    function renderGrid() {
        var n = game.size;
        var html = [];
        for (var r = 0; r < n; r++) {
            for (var c = 0; c < n; c++) {
                html.push('<div class="ws-cell" role="gridcell" data-r="' + r + '" data-c="' + c + '">' +
                    escapeHtml(game.grid[r][c]) + '</div>');
            }
        }
        el.grid.style.setProperty('--ws-n', n);
        el.grid.innerHTML = html.join('');
        el.cells = [];
        for (var rr = 0; rr < n; rr++) {
            el.cells.push([]);
            for (var cc = 0; cc < n; cc++) {
                el.cells[rr].push(el.grid.children[rr * n + cc]);
            }
        }
    }

    function renderWords() {
        var html = game.words.map(function (w, i) {
            if (w.found) {
                return '<li class="ws-word ws-word-found" style="--ws-c:' + w.color + '">' +
                    '<span class="ws-word-main"><span class="ws-tick" aria-hidden="true">&#10003;</span> ' + escapeHtml(w.word) + '</span>' +
                    (w.hint ? '<span class="ws-word-hint">' + escapeHtml(w.hint) + '</span>' : '') +
                    '<a class="ws-word-link" href="' + escapeHtml(w.url) + '" target="_blank" rel="noopener">Read on Medindia &#8599;</a>' +
                    '</li>';
            }
            var label = game.clueMode
                ? '<span class="ws-word-clue">' + escapeHtml(w.hint || 'Medical term') + ' <em>(' + w.word.length + ' letters)</em></span>'
                : escapeHtml(w.word);
            return '<li class="ws-word" data-i="' + i + '"><span class="ws-word-main">' + label + '</span></li>';
        });
        el.words.innerHTML = html.join('');
        el.words.classList.toggle('ws-words-clues', !!game.clueMode);
    }

    function updateStats() {
        el.found.textContent = game.foundCount + ' / ' + game.words.length;
        el.score.textContent = String(game.score);
        el.time.textContent = formatTime(game.seconds);
        var pct = game.words.length ? Math.round(100 * game.foundCount / game.words.length) : 0;
        el.progressBar.style.width = pct + '%';
        el.progress.setAttribute('aria-valuenow', String(pct));
    }

    // ---------------------------------------------------------------- timer

    function startTimer() {
        if (game.started) return;
        game.started = true;
        timerId = setInterval(function () {
            if (!game || game.finished) return;
            game.seconds += 1;
            el.time.textContent = formatTime(game.seconds);
        }, 1000);
    }

    function stopTimer() {
        if (timerId) { clearInterval(timerId); timerId = null; }
    }

    // ---------------------------------------------------------------- selection geometry

    function cellFromElement(node) {
        var cell = node && node.closest ? node.closest('.ws-cell') : null;
        if (!cell || !el.grid.contains(cell)) return null;
        return { r: parseInt(cell.getAttribute('data-r'), 10), c: parseInt(cell.getAttribute('data-c'), 10) };
    }

    function cellFromPoint(x, y) {
        return cellFromElement(document.elementFromPoint(x, y));
    }

    // Snap the drag from `a` towards `b` onto the nearest of the 8 compass directions.
    function lineCells(a, b) {
        var dr = b.r - a.r;
        var dc = b.c - a.c;
        if (dr === 0 && dc === 0) return [{ r: a.r, c: a.c }];

        var k = Math.round(Math.atan2(dr, dc) / (Math.PI / 4));
        var vr = Math.round(Math.sin(k * Math.PI / 4));
        var vc = Math.round(Math.cos(k * Math.PI / 4));
        var steps = Math.round((dr * vr + dc * vc) / (vr * vr + vc * vc));

        var out = [];
        for (var i = 0; i <= steps; i++) {
            var r = a.r + vr * i;
            var c = a.c + vc * i;
            if (r < 0 || c < 0 || r >= game.size || c >= game.size) break;
            out.push({ r: r, c: c });
        }
        return out;
    }

    function isStraight(a, b) {
        var dr = Math.abs(b.r - a.r);
        var dc = Math.abs(b.c - a.c);
        return dr === 0 || dc === 0 || dr === dc;
    }

    function cellNode(p) { return el.cells[p.r][p.c]; }

    function setPreview(cells) {
        clearPreview();
        cells.forEach(function (p) { cellNode(p).classList.add('ws-selecting'); });
        game.preview = cells;
    }

    function clearPreview() {
        if (game && game.preview) {
            game.preview.forEach(function (p) { cellNode(p).classList.remove('ws-selecting'); });
            game.preview = null;
        }
    }

    function setAnchor(p) {
        clearAnchor();
        anchor = p;
        cellNode(p).classList.add('ws-anchor');
        setStatus('Now tap the last letter of the word.');
    }

    function clearAnchor() {
        if (anchor && el.cells) {
            cellNode(anchor).classList.remove('ws-anchor');
        }
        anchor = null;
    }

    // ---------------------------------------------------------------- pointer handling

    function onPointerDown(e) {
        if (!game || game.finished) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        var cell = cellFromElement(e.target);
        if (!cell) return;
        e.preventDefault();
        try { el.grid.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
        startTimer();
        drag = { start: cell, current: cell, moved: false };
        if (!anchor) setPreview([cell]);
    }

    function onPointerMove(e) {
        if (!drag) return;
        var cell = cellFromPoint(e.clientX, e.clientY);
        if (!cell) return;
        if (cell.r === drag.current.r && cell.c === drag.current.c) return;
        drag.current = cell;
        if (cell.r !== drag.start.r || cell.c !== drag.start.c) {
            drag.moved = true;
            if (anchor) clearAnchor();
        }
        setPreview(lineCells(drag.start, cell));
    }

    function onPointerUp(e) {
        if (!drag) return;
        var finished = drag;
        drag = null;
        try { el.grid.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }

        if (finished.moved && game.preview && game.preview.length >= 2) {
            var cells = game.preview;
            clearPreview();
            evaluate(cells);
            return;
        }
        clearPreview();
        handleTap(finished.start);
    }

    function onPointerCancel() {
        drag = null;
        clearPreview();
    }

    function handleTap(cell) {
        if (!anchor) { setAnchor(cell); return; }
        if (anchor.r === cell.r && anchor.c === cell.c) {
            clearAnchor();
            setStatus('Selection cleared.');
            return;
        }
        if (!isStraight(anchor, cell)) {
            setAnchor(cell);       // not on a straight line: treat as a new start
            return;
        }
        var cells = lineCells(anchor, cell);
        clearAnchor();
        evaluate(cells);
    }

    // ---------------------------------------------------------------- evaluation

    function evaluate(cells) {
        var text = cells.map(function (p) { return game.grid[p.r][p.c]; }).join('');
        var reversed = text.split('').reverse().join('');

        var match = null;
        for (var i = 0; i < game.words.length; i++) {
            var w = game.words[i];
            if (!w.found && (w.word === text || w.word === reversed)) { match = w; break; }
        }

        if (match) {
            markFound(match, cells);
        } else {
            game.wrong += 1;
            cells.forEach(function (p) { cellNode(p).classList.add('ws-wrong'); });
            setTimeout(function () {
                cells.forEach(function (p) { cellNode(p).classList.remove('ws-wrong'); });
            }, 450);
            setStatus('Not a hidden term - try again.', 'warn');
        }
    }

    function markFound(w, cells) {
        w.found = true;
        w.cells = cells;
        game.foundCount += 1;
        game.score += w.word.length * POINTS_PER_LETTER;

        cells.forEach(function (p) {
            var node = cellNode(p);
            node.classList.remove('ws-hint');
            node.classList.add('ws-found');
            node.style.setProperty('--ws-c', w.color);
        });

        renderWords();
        updateStats();
        setStatus('Found ' + w.word + '! +' + (w.word.length * POINTS_PER_LETTER) + ' points.', 'ok');

        if (game.foundCount === game.words.length) finish();
    }

    // ---------------------------------------------------------------- hint

    function useHint() {
        if (!game || game.finished) return;
        var pending = game.words.filter(function (w) { return !w.found; });
        if (!pending.length) return;
        startTimer();

        var target = pending[Math.floor(Math.random() * pending.length)];
        var first = target.cells[0];
        game.hints += 1;
        game.score = Math.max(0, game.score - HINT_PENALTY);
        updateStats();

        cellNode(first).classList.add('ws-hint');
        if (hintTimerId) clearTimeout(hintTimerId);
        hintTimerId = setTimeout(function () { cellNode(first).classList.remove('ws-hint'); }, 3500);

        setStatus('Hint: "' + target.word.charAt(0) + '" in row ' + (first.r + 1) + ', column ' + (first.c + 1) +
            ' starts a hidden term (-' + HINT_PENALTY + ' points).', 'info');
    }

    // ---------------------------------------------------------------- completion

    function badgeFor(accuracy) {
        if (accuracy >= 80) return 'Clinical Master';
        if (accuracy >= 50) return 'Medical Scholar';
        return 'Medical Learner';
    }

    function finish() {
        game.finished = true;
        stopTimer();

        var attempts = game.words.length + game.wrong;
        var accuracy = attempts ? Math.round(100 * game.words.length / attempts) : 100;
        var bonus = Math.max(0, TIME_BONUS_BASE_SECONDS - game.seconds);
        var total = game.score + bonus;

        var progress = loadProgress();
        var key = String(game.level);
        var previous = progress.done[key];
        if (!previous || total > previous.score) {
            progress.done[key] = { score: total, time: game.seconds, accuracy: accuracy };
        }
        progress.lastLevel = game.level;
        saveProgress(progress);
        populateLevelSelect();
        $('ws-level-select').value = key;

        $('ws-result-title').textContent = 'Level ' + game.level + ' complete!';
        $('ws-result-badge').textContent = badgeFor(accuracy);
        $('ws-result-score').textContent = String(total);
        $('ws-result-time').textContent = formatTime(game.seconds);
        $('ws-result-accuracy').textContent = accuracy + '%';
        $('ws-result-bonus').textContent = '+' + bonus + ' time bonus';
        var best = progress.done[key];
        $('ws-result-best').textContent = 'Best on this level: ' + best.score + ' points in ' + formatTime(best.time);

        var hasNext = !!dataset.levels.filter(function (l) { return l.level === game.level + 1; }).length;
        $('ws-btn-next').hidden = !hasNext;

        // Let the final highlight be visible for a moment before the dialog opens.
        setTimeout(function () {
            el.modal.hidden = false;
            (hasNext ? $('ws-btn-next') : $('ws-btn-again')).focus();
        }, 700);
    }

    // ---------------------------------------------------------------- level selector

    function populateLevelSelect() {
        var progress = loadProgress();
        var select = $('ws-level-select');
        var current = select.value;
        select.innerHTML = dataset.levels.map(function (l) {
            var done = progress.done[String(l.level)] ? ' \u2713' : '';
            return '<option value="' + l.level + '">Level ' + l.level + ' - ' + escapeHtml(l.theme) + done + '</option>';
        }).join('');
        if (current) select.value = current;
    }

    // ---------------------------------------------------------------- bootstrap

    function bind() {
        el.app = $('ws-app');
        el.loading = $('ws-loading');
        el.error = $('ws-error');
        el.errorText = $('ws-error-text');
        el.grid = $('ws-grid');
        el.words = $('ws-words');
        el.status = $('ws-status');
        el.theme = $('ws-theme');
        el.band = $('ws-band');
        el.found = $('ws-found');
        el.score = $('ws-score');
        el.time = $('ws-time');
        el.progress = $('ws-progress');
        el.progressBar = $('ws-progress-bar');
        el.modal = $('ws-modal');

        el.grid.addEventListener('pointerdown', onPointerDown);
        el.grid.addEventListener('pointermove', onPointerMove);
        el.grid.addEventListener('pointerup', onPointerUp);
        el.grid.addEventListener('pointercancel', onPointerCancel);
        el.grid.addEventListener('contextmenu', function (e) { e.preventDefault(); });

        $('ws-level-select').addEventListener('change', function (e) {
            newPuzzle(parseInt(e.target.value, 10));
        });
        $('ws-btn-new').addEventListener('click', function () { newPuzzle(game.level); });
        $('ws-btn-hint').addEventListener('click', useHint);
        $('ws-btn-clues').addEventListener('click', function (e) {
            game.clueMode = !game.clueMode;
            e.currentTarget.setAttribute('aria-pressed', game.clueMode ? 'true' : 'false');
            e.currentTarget.textContent = game.clueMode ? 'Show words' : 'Show clues instead';
            renderWords();
        });
        $('ws-btn-retry').addEventListener('click', init);
        $('ws-btn-again').addEventListener('click', function () { newPuzzle(game.level); });
        $('ws-btn-next').addEventListener('click', function () { newPuzzle(game.level + 1); });
        $('ws-btn-close').addEventListener('click', function () { el.modal.hidden = true; });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                if (!el.modal.hidden) el.modal.hidden = true;
                clearAnchor();
                clearPreview();
            }
        });
    }

    async function init() {
        if (!await loadDataset()) return;
        populateLevelSelect();
        var progress = loadProgress();
        var start = parseInt(progress.lastLevel, 10) || 1;
        newPuzzle(start);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bind();
        init();
    });

    // Read-only handle for automated checks.
    window.MedicalWordSearch = {
        getState: function () { return game; }
    };
})();
