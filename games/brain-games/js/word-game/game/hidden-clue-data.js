// js/game/hidden-clue-data.js

/**
 * Hidden Clue Puzzle Data Architecture
 * Strictly connects to the medical_word_connect dataset (16 curated clinical levels).
 * Guarantees zero fallback to legacy/previous version datasets.
 */
class HiddenClueDataManager {
    constructor() {
        // Zero legacy packs - dataset content only
        this.packs = [];
    }

    /**
     * Get list of all available puzzle packs (empty since game is strictly driven by medical_word_connect dataset)
     */
    getAllPacks() {
        return this.packs;
    }

    /**
     * Get a specific puzzle pack by ID
     */
    getPackById(id) {
        return null;
    }

    cleanClue(text) {
        if (!text || typeof text !== 'string') return '';
        let cleaned = text.trim();
        const dashMatch = cleaned.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
        if (dashMatch && dashMatch[1] && dashMatch[1].trim().length > 3) {
            cleaned = dashMatch[1].trim();
        }
        if (cleaned.length > 0) {
            cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        }
        return cleaned;
    }

    /**
     * Adapt pre-defined structured puzzle into playable grid layout (if a pack object is ever passed)
     */
    buildPuzzleFromPack(pack) {
        if (!pack || !pack.words) return null;
        return this.buildPuzzleFromLevelObject(pack);
    }

    /**
     * Builds a full playable crossword puzzle directly from a level object of medical_word_connect dataset
     */
    buildPuzzleFromLevelObject(lvlObj, options = {}) {
        if (!lvlObj || !Array.isArray(lvlObj.words) || lvlObj.words.length === 0) return null;

        const lvl = parseInt(lvlObj.level, 10) || 1;
        const theme = lvlObj.theme || `Level ${lvl}`;
        const letterPool = Array.isArray(lvlObj.letter_pool) ? [...lvlObj.letter_pool] : [];

        // Prepare words for puzzle generator
        const rawWords = lvlObj.words.map((w, idx) => {
            const wordStr = (w.word || w.term || '').toUpperCase().trim();
            const cleanNorm = wordStr.replace(/[\s-]/g, '');
            const displayTerm = w.word || w.term || cleanNorm;
            const hint = this.cleanClue(w.hint || w.definition || '');
            const cat = w.category || theme;
            const wordDiff = (lvl <= 10) ? 'Easy' : (w.difficulty || 'Easy');
            return {
                id: `lvl${lvl}_w${idx}_${cleanNorm.toLowerCase()}`,
                term: displayTerm,
                displayTerm: displayTerm,
                normalizedTerm: cleanNorm,
                answer: cleanNorm,
                clue: hint,
                definition: hint,
                hint: hint,
                category: cat,
                difficulty: wordDiff,
                length: w.length || cleanNorm.length,
                medindiaUrl: `https://www.medindia.net/glossary/${cleanNorm.toLowerCase()}.htm`
            };
        });

        // Generate compact crossword puzzle using puzzleGenerator with compactness assurance
        let rawCrossword = null;
        if (window.puzzleGenerator && typeof window.puzzleGenerator.generateCrossword === 'function') {
            for (let attempt = 0; attempt < 5; attempt++) {
                const candidate = window.puzzleGenerator.generateCrossword(rawWords);
                if (candidate && candidate.placements && candidate.placements.length === rawWords.length) {
                    let minR = 999, maxR = 0, minC = 999, maxC = 0;
                    candidate.placements.forEach(p => {
                        minR = Math.min(minR, p.y);
                        minC = Math.min(minC, p.x);
                        const pLen = p.wordObj.length || p.wordObj.normalizedTerm.length;
                        if (p.direction === 'horizontal') {
                            maxR = Math.max(maxR, p.y);
                            maxC = Math.max(maxC, p.x + pLen - 1);
                        } else {
                            maxR = Math.max(maxR, p.y + pLen - 1);
                            maxC = Math.max(maxC, p.x);
                        }
                    });
                    const h = maxR - minR + 1;
                    const w = maxC - minC + 1;
                    rawCrossword = candidate;
                    if (h <= 8 && w <= 8) {
                        break; // Optimal compact grid pattern found
                    }
                }
            }
        }

        let words = [];
        let placements = [];
        let grid = [];

        if (rawCrossword && rawCrossword.grid && rawCrossword.placements && rawCrossword.placements.length > 0) {
            grid = rawCrossword.grid;
            placements = rawCrossword.placements;
            words = rawCrossword.placements.map((p, idx) => {
                const diff = (lvl <= 10) ? 'Easy' : (p.wordObj.difficulty || 'Easy');
                return {
                    id: p.wordObj.id || `lvl${lvl}_w${idx}`,
                    answer: p.wordObj.normalizedTerm,
                    normalizedTerm: p.wordObj.normalizedTerm,
                    displayTerm: p.wordObj.displayTerm,
                    category: p.wordObj.category || theme,
                    difficulty: diff,
                    medindiaUrl: p.wordObj.medindiaUrl,
                    clue: p.wordObj.hint || p.wordObj.definition,
                    definition: p.wordObj.hint || p.wordObj.definition,
                    direction: p.direction,
                    row: p.y,
                    col: p.x,
                    x: p.x,
                    y: p.y,
                    length: p.wordObj.length || p.wordObj.normalizedTerm.length,
                    clueRevealed: false,
                    isSolved: false
                };
            });
        } else {
            // Fallback grid structure if puzzleGenerator could not intersect all
            const maxLen = Math.max(...rawWords.map(w => w.length));
            const size = Math.max(maxLen + 2, rawWords.length * 2 + 1);
            grid = Array(size).fill(null).map(() => Array(size).fill(null));
            words = rawWords.map((w, idx) => {
                const r = idx * 2;
                const c = 0;
                for (let i = 0; i < w.length; i++) {
                    grid[r][c + i] = w.answer[i];
                }
                const wordObj = {
                    ...w,
                    direction: 'horizontal',
                    row: r,
                    col: c,
                    x: c,
                    y: r,
                    clueRevealed: false,
                    isSolved: false
                };
                placements.push({
                    wordObj: wordObj,
                    x: c,
                    y: r,
                    direction: 'horizontal'
                });
                return wordObj;
            });
        }

        if (window.gameSessionTracker && typeof window.gameSessionTracker.recordWords === 'function') {
            window.gameSessionTracker.recordWords(words);
        }

        // Starter Letters Scaffolding for first 10 levels (Levels 1 to 10)
        let starterLetters = [];
        if (lvl <= 10 && Array.isArray(words) && words.length > 0) {
            const cellUsageMap = {};
            words.forEach(w => {
                for (let i = 0; i < w.length; i++) {
                    const r = w.direction === 'horizontal' ? w.row : w.row + i;
                    const c = w.direction === 'horizontal' ? w.col + i : w.col;
                    const key = `${r},${c}`;
                    if (!cellUsageMap[key]) cellUsageMap[key] = [];
                    cellUsageMap[key].push({ row: r, col: c, letter: w.answer[i], wordId: w.id });
                }
            });

            const intersectingCells = [];
            const nonIntersectingCells = [];

            for (const [k, usages] of Object.entries(cellUsageMap)) {
                const info = usages[0];
                if (usages.length > 1) {
                    intersectingCells.push({ row: info.row, col: info.col, letter: info.letter, isIntersection: true });
                } else {
                    nonIntersectingCells.push({ row: info.row, col: info.col, letter: info.letter, isIntersection: false });
                }
            }

            // Target starter letter count: 3 for levels 1-5, 2 for levels 6-10
            const maxStarters = lvl <= 5 ? 3 : 2;

            // Prioritize intersecting points (like common 'A' between BRAIN and HEART)
            const shuffledIntersections = [...intersectingCells].sort(() => Math.random() - 0.5);
            while (starterLetters.length < maxStarters && shuffledIntersections.length > 0) {
                starterLetters.push(shuffledIntersections.pop());
            }

            // Fill remaining slots to reach target count
            const shuffledNon = [...nonIntersectingCells].sort(() => Math.random() - 0.5);
            while (starterLetters.length < maxStarters && shuffledNon.length > 0) {
                starterLetters.push(shuffledNon.pop());
            }
        }

        const puzzleId = options.reload
            ? `level_${lvl}_${Date.now()}_puzzle`
            : `level_${lvl}_puzzle`;

        const diffLabel = (lvl <= 10) ? 'Easy' : (lvl <= 16 ? 'Intermediate' : (lvl <= 21 ? 'Advanced' : 'Expert'));

        return {
            id: puzzleId,
            title: `Level ${lvl} • ${theme}`,
            category: theme,
            theme: theme,
            levelNumber: lvl,
            letterPool: letterPool,
            letter_pool: letterPool,
            difficulty: diffLabel,
            tierName: diffLabel,
            grid: grid,
            words: words,
            placements: placements,
            starterLetters: starterLetters,
            isPredefinedPack: false
        };
    }

    /**
     * Generate or fetch a Hidden Clue puzzle for a specific Category & Level (1-16)
     * Strictly pulls from medical_word_connect dataset levels.
     */
    getPuzzleForLevel(category, levelNumber = 1, options = {}) {
        let lvl = parseInt(levelNumber, 10) || 1;

        if (window.dataLoader) {
            let lvlObj = window.dataLoader.getLevel(lvl);
            if (!lvlObj && category) {
                const allLevels = window.dataLoader.getAllLevels ? window.dataLoader.getAllLevels() : [];
                lvlObj = allLevels.find(l => (l.theme && l.theme.toLowerCase() === category.toLowerCase()) || l.level === lvl);
                if (lvlObj) lvl = lvlObj.level;
            }
            if (!lvlObj) {
                lvlObj = window.dataLoader.getLevel(1);
                lvl = 1;
            }
            if (lvlObj) {
                return this.buildPuzzleFromLevelObject(lvlObj, options);
            }
        }

        return null;
    }

    /**
     * Build Daily Challenge puzzle using the medical_word_connect dataset
     */
    getDailyPuzzle(options = {}) {
        let currentDay = 1;
        if (window.dailyPuzzleManager && typeof window.dailyPuzzleManager.getCurrentDayNumber === 'function') {
            currentDay = window.dailyPuzzleManager.getCurrentDayNumber();
        }

        // Daily rotates across the 16 dataset levels
        const allLevels = (window.dataLoader && typeof window.dataLoader.getAllLevels === 'function')
            ? window.dataLoader.getAllLevels()
            : [];
        const totalLvls = allLevels.length > 0 ? allLevels.length : 16;
        const targetLvl = ((currentDay - 1) % totalLvls) + 1;

        const puzzle = this.getPuzzleForLevel(null, targetLvl, options);
        if (puzzle) {
            puzzle.isDaily = true;
            puzzle.dayNumber = currentDay;
            puzzle.levelNumber = targetLvl;
            return puzzle;
        }

        return this.getPuzzleForLevel(null, 1, options);
    }
}

// Global Singleton Instance
window.hiddenClueData = new HiddenClueDataManager();
