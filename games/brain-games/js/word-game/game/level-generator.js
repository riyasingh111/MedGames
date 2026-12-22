// js/game/level-generator.js

/**
 * Tracks words used during the current continuous game session to avoid repeating words.
 */
class GameSessionTracker {
    constructor() {
        this.usedWordTerms = new Set();
    }

    recordWords(words) {
        if (!words) return;
        words.forEach(w => {
            const term = (typeof w === 'string' ? w : (w.normalizedTerm || w.term || w.answer || '')).toUpperCase().trim();
            if (term) this.usedWordTerms.add(term);
        });
    }

    isWordUsed(word) {
        const term = (typeof word === 'string' ? word : (word.normalizedTerm || word.term || word.answer || '')).toUpperCase().trim();
        return this.usedWordTerms.has(term);
    }

    getUsedWords() {
        return this.usedWordTerms;
    }

    reset() {
        this.usedWordTerms.clear();
    }
}

window.gameSessionTracker = new GameSessionTracker();

class LevelGenerator {
    constructor() {
        this.usedTermIds = new Set();
    }

    /**
     * Determines the playable difficulty tiers and sequential level mapping for a category.
     * Rules:
     * - Level 1: Easy difficulty terms ONLY.
     * - Level 2: Beginner difficulty terms ONLY.
     * - Level 3: Intermediate difficulty terms ONLY.
     * - Level 4: Advanced difficulty terms ONLY.
     */
    getCategoryTierPlan(category) {
        const allCategoryTerms = window.dataLoader ? window.dataLoader.getTermsByCategory(category) : [];
        const easy = allCategoryTerms.filter(t => (t.difficulty || '').toLowerCase() === 'easy');
        const beginner = allCategoryTerms.filter(t => (t.difficulty || '').toLowerCase() === 'beginner');
        const intermediate = allCategoryTerms.filter(t => (t.difficulty || '').toLowerCase() === 'intermediate');
        const advanced = allCategoryTerms.filter(t => ['advanced', 'expert'].includes((t.difficulty || '').toLowerCase()));

        const tiers = [];

        // Level 1: Easy level difficulty terms ONLY
        if (easy.length >= 3) {
            tiers.push({
                tierName: 'Easy',
                primaryPool: easy,
                fallbackPool: [],
                allowedDifficulties: ['Easy']
            });
        }

        // Level 2: Beginner level difficulty terms ONLY
        if (beginner.length >= 3) {
            tiers.push({
                tierName: 'Beginner',
                primaryPool: beginner,
                fallbackPool: [],
                allowedDifficulties: ['Beginner']
            });
        }

        // Level 3: Intermediate level difficulty terms ONLY
        if (intermediate.length >= 3) {
            tiers.push({
                tierName: 'Intermediate',
                primaryPool: intermediate,
                fallbackPool: [],
                allowedDifficulties: ['Intermediate']
            });
        }

        // Level 4: Advanced level difficulty terms
        if (advanced.length >= 3) {
            tiers.push({
                tierName: 'Advanced',
                primaryPool: advanced,
                fallbackPool: [],
                allowedDifficulties: ['Advanced']
            });
        } else if (allCategoryTerms.length >= 12) {
            tiers.push({
                tierName: 'Advanced',
                primaryPool: advanced,
                fallbackPool: intermediate.slice(3),
                allowedDifficulties: ['Advanced', 'Intermediate']
            });
        }

        // Fallback safeguard if category has terms but no tier reached >= 3
        if (tiers.length === 0 && allCategoryTerms.length > 0) {
            tiers.push({
                tierName: 'Easy',
                primaryPool: allCategoryTerms,
                fallbackPool: [],
                allowedDifficulties: ['Easy', 'Beginner', 'Intermediate', 'Advanced']
            });
        }

        return tiers.map((tier, idx) => ({
            levelNumber: idx + 1,
            tierName: tier.tierName,
            primaryPool: tier.primaryPool,
            fallbackPool: tier.fallbackPool,
            allowedDifficulties: tier.allowedDifficulties
        }));
    }

    /**
     * Returns total playable levels for a category (strictly 4 levels: Easy, Beginner, Intermediate, Expert)
     */
    getCategoryTotalLevels(category) {
        const plan = this.getCategoryTierPlan(category);
        return Math.max(1, plan.length);
    }

    /**
     * Generates a level for a specific category and sequential level number.
     * Strictly enforces difficulty rules:
     * - Level 1: Easy terms ONLY.
     * - Level 2: Beginner terms.
     * - Level 3: Intermediate terms.
     * - Level 4: Expert terms.
     */
    generateLevel(category, levelNumber, options = {}) {
        const num = parseInt(levelNumber, 10) || 1;
        if (window.dataLoader && typeof window.dataLoader.getLevel === 'function') {
            const lvlObj = window.dataLoader.getLevel(num);
            if (lvlObj && Array.isArray(lvlObj.words) && lvlObj.words.length > 0) {
                const words = lvlObj.words.map((w, idx) => ({
                    id: `lvl${num}_w${idx}_${(w.word || w.term).toLowerCase()}`,
                    displayTerm: w.word || w.term,
                    normalizedTerm: (w.word || w.term).toUpperCase().replace(/[\s-]/g, ''),
                    definition: w.hint || w.definition,
                    category: w.category || lvlObj.theme || category,
                    length: w.length || (w.word || w.term).length,
                    tier: 'main',
                    difficulty: num <= 10 ? 'Easy' : (w.difficulty || 'Easy')
                }));
                if (window.gameSessionTracker && typeof window.gameSessionTracker.recordWords === 'function') {
                    window.gameSessionTracker.recordWords(words);
                }
                return {
                    category: lvlObj.theme || category,
                    levelNumber: num,
                    theme: lvlObj.theme,
                    letterPool: lvlObj.letter_pool,
                    mainWords: words,
                    bonusWords: [],
                    expertWords: []
                };
            }
        }

        const plan = this.getCategoryTierPlan(category);
        const totalLvls = plan.length;
        const requestedLvl = parseInt(levelNumber, 10) || 1;
        const clampedLvl = Math.min(Math.max(requestedLvl, 1), totalLvls);
        const currentTier = plan[clampedLvl - 1] || plan[0];

        if (!currentTier || (!currentTier.primaryPool.length && !currentTier.fallbackPool.length)) {
            return { error: 'Not enough terms in this category to generate a level.' };
        }

        // Build candidate pool strictly from allowed primary and fallback pools
        let tierCandidates = [...currentTier.primaryPool];
        if (tierCandidates.length < 3 && currentTier.fallbackPool && currentTier.fallbackPool.length > 0) {
            const needed = 3 - tierCandidates.length;
            const fallbackAdditions = currentTier.fallbackPool.slice(0, needed + 2);
            tierCandidates = [...tierCandidates, ...fallbackAdditions];
        }

        // Defensive: if still < 3 terms in this category, pull from global terms
        if (tierCandidates.length < 3 && window.dataLoader && Array.isArray(window.dataLoader.terms)) {
            const allowed = currentTier.allowedDifficulties.map(d => d.toLowerCase());
            let globalSameDiff = window.dataLoader.terms.filter(t => allowed.includes((t.difficulty || '').toLowerCase()) && !tierCandidates.some(c => c.id === t.id));
            if (tierCandidates.length + globalSameDiff.length < 3) {
                globalSameDiff = window.dataLoader.terms.filter(t => !tierCandidates.some(c => c.id === t.id));
            }
            tierCandidates = [...tierCandidates, ...globalSameDiff];
        }

        // Filter out words already used in the current continuous game session (unless reloading same level)
        let availableCategoryTerms = tierCandidates;
        if (!options.reload && window.gameSessionTracker && typeof window.gameSessionTracker.isWordUsed === 'function') {
            const unused = tierCandidates.filter(t => !window.gameSessionTracker.isWordUsed(t));
            if (unused.length >= 3) {
                availableCategoryTerms = unused;
            }
        }

        // Check recent terms history across reloads to ensure terms change on refresh
        const recentKey = `mwq_recent_terms_${category}_lvl${clampedLvl}`;
        let recentTerms = (window.storage && window.storage.get) ? window.storage.get(recentKey, []) : [];

        // Filter out recently used terms for this level to guarantee fresh rotation
        let freshPool = availableCategoryTerms.filter(t => {
            const norm = (t.normalizedTerm || t.term || '').toUpperCase().trim();
            return !recentTerms.includes(norm) && !recentTerms.includes(t.id);
        });

        if (freshPool.length < 3) {
            // Pool cycled through; reset recent terms
            recentTerms = [];
            freshPool = [...availableCategoryTerms];
        }

        // Shuffle candidate pool to produce varied terms on reload
        const shuffled = [...freshPool].sort(() => Math.random() - 0.5);
        const targetPerLevel = Math.min(Math.max(3, shuffled.length), 4);
        let levelWords = shuffled.slice(0, targetPerLevel);

        // Guarantee minimum 3 words
        if (levelWords.length < 3) {
            const existingIds = new Set(levelWords.map(w => (w.normalizedTerm || w.term || w.id || '').toUpperCase().trim()));
            for (const t of tierCandidates) {
                if (levelWords.length >= 3) break;
                const id = (t.normalizedTerm || t.term || t.id || '').toUpperCase().trim();
                if (!existingIds.has(id)) {
                    levelWords.push(t);
                    existingIds.add(id);
                }
            }
        }

        // Update recent terms history in storage
        const chosenIds = levelWords.map(w => (w.normalizedTerm || w.term || '').toUpperCase().trim());
        const updatedRecent = [...recentTerms, ...chosenIds].slice(-12);
        if (window.storage && window.storage.set) {
            window.storage.set(recentKey, updatedRecent);
        }

        // Assign tiers and enforce level difficulty
        levelWords.forEach((term, idx) => {
            term.difficulty = currentTier.tierName;
            if (idx < levelWords.length - 1) {
                term.tier = window.difficultyEngine ? window.difficultyEngine.TIERS.MAIN : 'main';
            } else {
                term.tier = window.difficultyEngine ? window.difficultyEngine.TIERS.BONUS : 'bonus';
            }
        });

        // Record selected words in session tracker to avoid reuse in same game
        if (window.gameSessionTracker && typeof window.gameSessionTracker.recordWords === 'function') {
            window.gameSessionTracker.recordWords(levelWords);
        }

        return {
            category: category,
            levelNumber: clampedLvl,
            tierName: currentTier.tierName,
            totalLevels: totalLvls,
            mainWords: levelWords,
            bonusWords: [],
            expertWords: []
        };
    }

    /**
     * Specifically for daily puzzles where we use a seeded RNG and category rotation
     * @param {number} seed - Seed for pseudo-random deterministic generation
     * @param {Array<string>} historyIds - IDs of previously played terms to avoid duplicates
     * @param {Array<string>|string|null} targetCategories - Optional specific category or categories (e.g. ['Procedures', 'Investigations'])
     */
    generateDailyLevel(seed, historyIds = [], targetCategories = null, streakCount = 0) {
        const rng = this.mulberry32(seed);
        const allTerms = window.dataLoader.terms;
        
        let pool = allTerms;
        if (targetCategories) {
            const catList = Array.isArray(targetCategories) ? targetCategories : [targetCategories];
            const filteredByCat = allTerms.filter(t => catList.some(c => c.toLowerCase() === t.category.toLowerCase()));
            if (filteredByCat.length >= 6) {
                pool = filteredByCat;
            }
        }
        
        // Filter out history
        let available = pool.filter(t => !historyIds.includes(t.id));
        
        if (available.length < 6) {
            // Fallback to full pool if history exhausted category
            available = pool.length >= 6 ? pool : allTerms;
        }

        // Progressive difficulty scaling:
        // Week 1 (Days 1-7 or streak < 7): Start easy with 4 compact, accessible terms (length 4-7)
        // Week 2 (Days 8-14 or streak 7-13): Intermediate with 5 terms
        // Week 3+ (Days 15+ or streak >= 14): Advanced with 6 full terms
        const isBeginner = (historyIds.length < 7 && streakCount < 7);
        const isIntermediate = (historyIds.length < 14 && streakCount < 14);
        const targetMainCount = (targetCategories && targetCategories.length > 1) ? 5 : (isBeginner ? 4 : (isIntermediate ? 5 : 6));

        if (isBeginner) {
            // Prefer shorter, friendlier terms for week 1 beginner progression
            const friendly = available.filter(t => t.normalizedTerm && t.normalizedTerm.length >= 4 && t.normalizedTerm.length <= 7);
            if (friendly.length >= targetMainCount) {
                available = friendly;
            }
        }

        // Shuffle with seed
        for (let i = available.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [available[i], available[j]] = [available[j], available[i]];
        }

        const mainWords = [];
        const bonusWords = [];
        const expertWords = [];
        
        for (let i = 0; i < available.length; i++) {
            const term = available[i];
            window.difficultyEngine.assignDifficulty(term);
            
            if (mainWords.length < targetMainCount) {
                term.tier = window.difficultyEngine.TIERS.MAIN;
                mainWords.push(term);
            } else if (bonusWords.length < 2) {
                term.tier = window.difficultyEngine.TIERS.BONUS;
                bonusWords.push(term);
            } else if (expertWords.length < 1) {
                term.tier = window.difficultyEngine.TIERS.EXPERT;
                expertWords.push(term);
            } else {
                break;
            }
        }

        return {
            isDaily: true,
            targetCategories: targetCategories,
            mainWords: mainWords,
            bonusWords: bonusWords,
            expertWords: expertWords
        };
    }

    /**
     * Generates a Word Connect level utilizing the structured letter pools from medical_word_game_dataset.json
     */
    generateConnectLevel(category, levelNumber = 1) {
        const num = parseInt(levelNumber, 10) || 1;
        if (window.dataLoader && typeof window.dataLoader.getLevel === 'function') {
            const lvlObj = window.dataLoader.getLevel(num);
            if (lvlObj) {
                const words = lvlObj.words.map((w, idx) => ({
                    id: `lvl${num}_w${idx}_${(w.word || w.term).toLowerCase()}`,
                    displayTerm: w.word || w.term,
                    normalizedTerm: (w.word || w.term).toUpperCase().replace(/[\s-]/g, ''),
                    definition: w.hint || w.definition,
                    category: w.category || category,
                    length: w.length || (w.word || w.term).length,
                    tier: 'main',
                    difficulty: 'Normal'
                }));
                const masterWord = words[0];
                return {
                    category: lvlObj.theme || category,
                    levelNumber: num,
                    theme: lvlObj.theme,
                    letterPool: lvlObj.letter_pool,
                    masterWord: masterWord,
                    mainWords: words,
                    bonusWords: [],
                    expertWords: []
                };
            }
        }
        const base = this.generateLevel(category, num);
        if (base.error) return base;
        const masterWord = base.mainWords.reduce((max, w) => w.normalizedTerm.length > max.normalizedTerm.length ? w : max, base.mainWords[0]);
        return {
            ...base,
            masterWord: masterWord,
            letterPool: masterWord.normalizedTerm.split('')
        };
    }

    // Seeded random number generator
    mulberry32(a) {
        return function() {
            var t = a += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        }
    }
}

window.levelGenerator = new LevelGenerator();
