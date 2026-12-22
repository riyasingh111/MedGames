// js/brain-games/word-search/ws-generator.js
// Pure puzzle generator for the Medical Word Search game (no DOM access).
//
// WordSearchGenerator.generate(words, options) -> { size, grid, placed, skipped }
//   words   : array of upper-case A-Z strings
//   options : { size: 12, directions: ['E','S','SE'], attempts: 40, rng: Math.random }
//   grid    : size x size array of single upper-case letters
//   placed  : [{ word, dir, cells: [{r, c}, ...] }]   (cells in reading order of the word)
//   skipped : words that could not be placed (the caller may show fewer words)
(function (global) {
    'use strict';

    // [row delta, column delta]
    var DIRECTIONS = {
        E: [0, 1],
        S: [1, 0],
        SE: [1, 1],
        NE: [-1, 1],
        W: [0, -1],
        N: [-1, 0],
        NW: [-1, -1],
        SW: [1, -1]
    };

    // Difficulty bands -> allowed directions. Harder bands also hide words backwards / bottom-up.
    var DIRECTION_SETS = {
        easy: ['E', 'S', 'SE'],
        medium: ['E', 'S', 'SE', 'NE'],
        hard: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW']
    };

    var ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    function shuffle(list, rng) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function emptyGrid(size) {
        var g = [];
        for (var r = 0; r < size; r++) {
            g.push(new Array(size).fill(''));
        }
        return g;
    }

    function tryPlace(grid, size, word, dirKeys, rng) {
        var len = word.length;
        var dirs = shuffle(dirKeys, rng);
        // A bounded number of random start positions per direction keeps generation fast.
        for (var d = 0; d < dirs.length; d++) {
            var key = dirs[d];
            var dr = DIRECTIONS[key][0];
            var dc = DIRECTIONS[key][1];

            // Start positions for which the whole word stays inside the grid.
            var rMin = dr < 0 ? len - 1 : 0;
            var rMax = dr > 0 ? size - len : size - 1;
            var cMin = dc < 0 ? len - 1 : 0;
            var cMax = dc > 0 ? size - len : size - 1;
            if (rMax < rMin || cMax < cMin) continue;

            var starts = [];
            for (var r = rMin; r <= rMax; r++) {
                for (var c = cMin; c <= cMax; c++) starts.push([r, c]);
            }
            starts = shuffle(starts, rng);

            for (var s = 0; s < starts.length; s++) {
                var sr = starts[s][0];
                var sc = starts[s][1];
                var ok = true;
                for (var i = 0; i < len; i++) {
                    var cell = grid[sr + dr * i][sc + dc * i];
                    if (cell !== '' && cell !== word.charAt(i)) { ok = false; break; }
                }
                if (!ok) continue;

                var cells = [];
                for (var k = 0; k < len; k++) {
                    var rr = sr + dr * k;
                    var cc = sc + dc * k;
                    grid[rr][cc] = word.charAt(k);
                    cells.push({ r: rr, c: cc });
                }
                return { word: word, dir: key, cells: cells };
            }
        }
        return null;
    }

    function generate(words, options) {
        options = options || {};
        var size = options.size || 12;
        var dirKeys = (options.directions && options.directions.length) ? options.directions : DIRECTION_SETS.easy;
        var attempts = options.attempts || 40;
        var rng = options.rng || Math.random;

        // Longest words first: they are the hardest to fit.
        var ordered = words.slice().sort(function (a, b) { return b.length - a.length; });

        var best = null;
        for (var attempt = 0; attempt < attempts; attempt++) {
            var grid = emptyGrid(size);
            var placed = [];
            var skipped = [];
            for (var i = 0; i < ordered.length; i++) {
                var result = tryPlace(grid, size, ordered[i], dirKeys, rng);
                if (result) placed.push(result); else skipped.push(ordered[i]);
            }
            if (!best || placed.length > best.placed.length) {
                best = { grid: grid, placed: placed, skipped: skipped };
            }
            if (skipped.length === 0) break;
        }

        // Fill the remaining cells with random letters.
        var finalGrid = best.grid;
        for (var r = 0; r < size; r++) {
            for (var c = 0; c < size; c++) {
                if (finalGrid[r][c] === '') {
                    finalGrid[r][c] = ALPHABET.charAt(Math.floor(rng() * ALPHABET.length));
                }
            }
        }

        return { size: size, grid: finalGrid, placed: best.placed, skipped: best.skipped };
    }

    global.WordSearchGenerator = {
        generate: generate,
        shuffle: shuffle,
        DIRECTIONS: DIRECTIONS,
        DIRECTION_SETS: DIRECTION_SETS
    };
})(window);
