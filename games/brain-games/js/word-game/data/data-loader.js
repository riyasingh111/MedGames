// js/data/data-loader.js

class DataLoader {
    constructor() {
        // Level-based dataset served by DatasetController (wrapped in the common ApiResponse envelope)
        this.apiPath = '/MedGames/data/word-levels.json';
        this.terms = [];
        this.categories = new Set();
        this.dataset = null;
        this.levels = [];
    }

    normalizeCategoryName(cat) {
        if (!cat) return 'Uncategorized';
        const clean = cat.trim().toLowerCase();
        const map = {
            'human body': 'Human Body',
            'diseases': 'Diseases',
            'anatomy': 'Anatomy',
            'drugs': 'Drugs',
            'drugs / generic names': 'Drugs',
            'procedures': 'Procedures',
            'nutrition': 'Nutrition',
            'symptoms': 'Symptoms',
            'medical conditions': 'Medical Conditions',
            'pathology': 'Pathology',
            'physiology': 'Physiology',
            'microbiology': 'Microbiology',
            'genetics': 'Genetics',
            'abbreviations': 'Abbreviations',
            'medical abbreviations': 'Abbreviations',
            'investigations': 'Investigations'
        };
        if (map[clean]) return map[clean];
        return cat.trim();
    }

    async init() {
        try {
            const response = await fetch(this.apiPath);
            if (!response.ok) {
                throw new Error(`Failed to load the medical dataset. HTTP status: ${response.status}`);
            }

            const envelope = await response.json();
            if (!envelope || envelope.success !== true || !envelope.data) {
                throw new Error((envelope && envelope.message) || 'The medical dataset response was empty.');
            }
            const rawData = envelope.data;
            this.dataset = rawData;
            
            this.normalizeData(rawData);
            this.printValidationReport();
            
            return true;
        } catch (error) {
            console.error("CRITICAL ERROR: Failed to load medical terminology database from API.", error);
            // Alert user that game cannot proceed
            const loadingScreen = document.getElementById('loading-screen') || document.getElementById('main-content');
            if (loadingScreen) {
                loadingScreen.innerHTML = `
                    <div style="padding: 2rem; max-width: 600px; margin: 2rem auto; background: #fff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); text-align: center;">
                        <h2 style="color: #ef4444; font-size: 1.5rem; margin-bottom: 0.5rem;">Unable to load the game</h2>
                        <p style="color: #334155; margin-bottom: 1rem;">The medical terms could not be loaded right now. Please refresh the page or try again later.</p>
                        <p style="font-size: 0.85rem; color: #64748b; background: #f1f5f9; padding: 0.5rem; border-radius: 6px; font-family: monospace;">${error.message}</p>
                    </div>
                `;
            }
            return false;
        }
    }

    normalizeData(rawData) {
        this.terms = [];
        this.categories.clear();
        this.levels = [];

        // Check if rawData is structured level-based dataset (medical_word_game_dataset.json)
        if (rawData && Array.isArray(rawData.levels)) {
            this.levels = rawData.levels;

            // Pre-seed known categories if present
            if (Array.isArray(rawData.categories)) {
                rawData.categories.forEach(c => this.categories.add(this.normalizeCategoryName(c)));
            }

            rawData.levels.forEach((lvl) => {
                const lvlNum = lvl.level || 1;
                const theme = lvl.theme || '';
                const letterPool = Array.isArray(lvl.letter_pool) ? lvl.letter_pool : [];
                const words = Array.isArray(lvl.words) ? lvl.words : [];

                words.forEach((w, wIdx) => {
                    const rawWord = w.word || w.term || '';
                    if (!rawWord) return;

                    const displayTerm = rawWord.trim();
                    const normalizedTerm = displayTerm.toUpperCase().replace(/[\s-]/g, '');
                    const sanitizedForId = normalizedTerm.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                    const id = `term_lvl${lvlNum}_${wIdx}_${sanitizedForId}`;

                    const rawCat = w.category || 'Uncategorized';
                    const category = this.normalizeCategoryName(rawCat);
                    this.categories.add(category);

                    let cleanedDefinition = (w.hint || w.definition || '').trim();
                    const dashMatch = cleanedDefinition.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
                    if (dashMatch && dashMatch[1]) {
                        cleanedDefinition = dashMatch[1].trim();
                    }
                    if (cleanedDefinition.length > 0) {
                        cleanedDefinition = cleanedDefinition.charAt(0).toUpperCase() + cleanedDefinition.slice(1);
                    }

                    // Progressive difficulty from dataset or fallback
                    let difficulty = w.difficulty || 'Easy';
                    if (lvlNum <= 10) {
                        // Strict requirement: initial first 10 levels MUST strictly have only easy terms
                        const dLower = (w.difficulty || '').toLowerCase();
                        if (dLower === 'very easy' || dLower === 'easy') {
                            difficulty = w.difficulty;
                        } else {
                            difficulty = lvlNum <= 4 ? 'Very Easy' : 'Easy';
                        }
                    } else if (!w.difficulty) {
                        if (lvlNum <= 15) difficulty = 'Intermediate';
                        else difficulty = 'Hard';
                    }

                    const termObj = {
                        id: id,
                        term: displayTerm,
                        displayTerm: displayTerm,
                        normalizedTerm: normalizedTerm,
                        category: category,
                        rawCategory: rawCat,
                        definition: cleanedDefinition,
                        rawDefinition: w.hint || w.definition || '',
                        hint: cleanedDefinition,
                        length: w.length || normalizedTerm.length,
                        level: lvlNum,
                        theme: theme,
                        letter_pool: letterPool,
                        pool_size: lvl.pool_size || letterPool.length,
                        difficulty: difficulty,
                        tier: 'main',
                        medindiaUrl: w.medindiaUrl || `https://www.medindia.net/glossary/${sanitizedForId}.htm`,
                        sourceId: `medconnect_lvl${lvlNum}_w${wIdx}`
                    };

                    this.terms.push(termObj);
                });
            });
            return;
        } else {
            console.error("CRITICAL ERROR: Dataset format invalid or missing 'levels' array.");
        }
    }

    computeLetterPool(words) {
        if (!Array.isArray(words) || words.length === 0) return [];
        const counts = {};
        for (const w of words) {
            const clean = (w.word || w.term || w.normalizedTerm || '').toUpperCase().replace(/[^A-Z]/g, '');
            const wordCounts = {};
            for (const ch of clean) {
                wordCounts[ch] = (wordCounts[ch] || 0) + 1;
            }
            for (const [ch, cnt] of Object.entries(wordCounts)) {
                if (!counts[ch] || cnt > counts[ch]) {
                    counts[ch] = cnt;
                }
            }
        }
        const pool = [];
        for (const [ch, cnt] of Object.entries(counts)) {
            for (let i = 0; i < cnt; i++) {
                pool.push(ch);
            }
        }
        pool.sort();
        return pool;
    }

    getPlayableWordsForLevel(lvlNum, options = {}) {
        const lvl = this.levels.find(l => l.level === Number(lvlNum));
        if (!lvl || !Array.isArray(lvl.words) || lvl.words.length === 0) return [];
        if (lvl.words.length <= 5) return [...lvl.words];

        const userId = (window.levelProgress && typeof window.levelProgress.getCurrentUserId === 'function')
            ? window.levelProgress.getCurrentUserId()
            : 'player_default';

        const storageKey = `mwq_recent_words_lvl_${lvlNum}_${userId}`;
        let recentWordNames = [];
        if (window.storage && typeof window.storage.get === 'function') {
            recentWordNames = window.storage.get(storageKey, []) || [];
        }

        // Filter words that have not been played recently in this rotation cycle
        let candidates = lvl.words.filter(w => !recentWordNames.includes((w.word || w.term).toUpperCase()));
        if (candidates.length < 5) {
            // Completed cycle! Reset history and avoid words from immediate previous 5-word session
            const lastSession = recentWordNames.slice(-5);
            candidates = lvl.words.filter(w => !lastSession.includes((w.word || w.term).toUpperCase()));
            if (candidates.length < 5) {
                candidates = [...lvl.words];
            }
            recentWordNames = [];
        }

        let selected;
        if (Number(lvlNum) <= 10) {
            // Initial first 10 levels are calibrated to be significantly more easy:
            // Prioritize shorter, high-recognition medical words (4-6 letters) so the letter wheel has fewer tiles
            const easyWords = candidates.filter(w => {
                const len = w.length || (w.word || w.term || '').length;
                return len <= 7;
            });
            const poolToPick = easyWords.length >= 5 ? easyWords : candidates;
            // Sort by length ascending with slight random jitter for equal lengths
            poolToPick.sort((a, b) => {
                const lenA = a.length || (a.word || a.term || '').length;
                const lenB = b.length || (b.word || b.term || '').length;
                if (lenA !== lenB) return lenA - lenB;
                return Math.random() - 0.5;
            });
            selected = poolToPick.slice(0, 5);
        } else {
            // Levels 11+: Standard difficulty with longer clinical terms (7-12+ letters)
            const shuffled = [...candidates].sort(() => Math.random() - 0.5);
            selected = shuffled.slice(0, 5);
        }

        // Record selected words into rotation history
        const newHistory = [...recentWordNames, ...selected.map(w => (w.word || w.term).toUpperCase())];
        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set(storageKey, newHistory);
        }

        return selected;
    }

    getLevel(levelNumber, options = {}) {
        const num = Number(levelNumber);
        const baseLevel = this.levels.find(l => l.level === num) || null;
        if (!baseLevel) return null;

        // If raw level with all 15 words is explicitly requested
        if (options && options.raw) {
            return baseLevel;
        }

        // Select words for this play session
        let sessionWords;
        if (options && Array.isArray(options.words)) {
            sessionWords = options.words;
        } else if (baseLevel.words && baseLevel.words.length > 5) {
            sessionWords = this.getPlayableWordsForLevel(num, options);
        } else {
            sessionWords = [...(baseLevel.words || [])];
        }

        // Enforce strict easy terms on the first 10 levels
        if (num <= 10) {
            sessionWords = sessionWords.map(w => {
                const dLower = (w.difficulty || '').toLowerCase();
                const diff = (dLower === 'very easy' || dLower === 'easy')
                    ? w.difficulty
                    : (num <= 4 ? 'Very Easy' : 'Easy');
                return {
                    ...w,
                    difficulty: diff
                };
            });
        }

        const dynamicPool = this.computeLetterPool(sessionWords);
        const resolvedPool = (dynamicPool && dynamicPool.length > 0)
            ? dynamicPool
            : (Array.isArray(baseLevel.letter_pool) ? baseLevel.letter_pool : (baseLevel.letter_pool ? baseLevel.letter_pool.split('') : []));

        const levelDifficulty = num <= 10
            ? (num <= 4 ? 'Very Easy' : 'Easy')
            : baseLevel.difficulty;

        return {
            ...baseLevel,
            difficulty: levelDifficulty,
            allWords: baseLevel.words,
            words: sessionWords,
            letter_pool: resolvedPool,
            pool_size: resolvedPool.length
        };
    }

    getAllWordsForLevel(levelNumber) {
        const num = Number(levelNumber);
        const baseLevel = this.levels.find(l => l.level === num);
        return baseLevel ? baseLevel.words : [];
    }

    getAllLevels() {
        return this.levels;
    }

    printValidationReport() {
        console.log("=========================================");
        console.log("       DATASET VALIDATION COMPLETE       ");
        console.log("=========================================");
        console.log(`Source: ${this.apiPath}`);
        console.log(`Total Terms: ${this.terms.length}`);
        console.log(`Total Levels: ${this.levels.length}`);
        
        const catCounts = {};
        this.terms.forEach(t => {
            catCounts[t.category] = (catCounts[t.category] || 0) + 1;
        });

        console.log("\nCategories:");
        for (const [cat, count] of Object.entries(catCounts)) {
            console.log(` - ${cat}: ${count} terms`);
        }
        console.log("=========================================\n");
    }

    getTermsByCategory(category) {
        if (!category) return [];
        const norm = this.normalizeCategoryName(category).toLowerCase();
        return this.terms.filter(t => 
            t.category.toLowerCase() === norm ||
            this.normalizeCategoryName(t.category).toLowerCase() === norm ||
            (t.rawCategory && this.normalizeCategoryName(t.rawCategory).toLowerCase() === norm)
        );
    }

    getTermById(id) {
        return this.terms.find(t => t.id === id);
    }

    getTermByWord(word) {
        if (!word) return null;
        const norm = word.trim().toUpperCase().replace(/[\s-]/g, '');
        return this.terms.find(t => t.normalizedTerm === norm);
    }
    
    getAllCategories() {
        return Array.from(this.categories).sort();
    }
    
    getCategoryStats() {
        const stats = [];
        const allCats = this.getAllCategories();
        
        allCats.forEach(cat => {
            const terms = this.getTermsByCategory(cat);
            const totalLvls = (window.levelGenerator && typeof window.levelGenerator.getCategoryTotalLevels === 'function')
                ? window.levelGenerator.getCategoryTotalLevels(cat)
                : 4;
            stats.push({
                name: cat,
                totalTerms: terms.length,
                totalLevels: totalLvls
            });
        });
        
        return stats;
    }
}

window.dataLoader = new DataLoader();
