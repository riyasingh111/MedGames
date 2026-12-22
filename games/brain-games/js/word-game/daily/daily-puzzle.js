// js/daily/daily-puzzle.js

class DailyPuzzleManager {
    constructor() {
        this.historyKey = window.GAME_CONFIG?.STORAGE_KEYS?.DAILY_HISTORY || 'mwq_daily_history_v2';
        
        // Progression schedule chart matching master medical dataset
        this.WEEKLY_ROTATION = {
            1: { name: "Basic Body Parts", categoryTitle: "Basic Body Parts", categories: ["Basic Body Parts"] },
            2: { name: "Our Senses", categoryTitle: "Our Senses", categories: ["Our Senses"] },
            3: { name: "Common Ailments", categoryTitle: "Common Ailments", categories: ["Common Ailments"] },
            4: { name: "Basic Health Habits", categoryTitle: "Basic Health Habits", categories: ["Basic Health Habits"] },
            5: { name: "Respiratory System", categoryTitle: "Respiratory System", categories: ["Respiratory System"] },
            6: { name: "Digestive System", categoryTitle: "Digestive System", categories: ["Digestive System"] },
            7: { name: "Mixed Medical Challenge", categoryTitle: "Mixed Medical Challenge", categories: null }
        };
    }

    /**
     * Formats the date as e.g. "SAT 12/09" (Day / Date format: DAY DD/MM)
     */
    getFormattedDate(date = null) {
        const d = date ? (date instanceof Date ? date : new Date(date)) : new Date();
        const dayNum = String(d.getDate()).padStart(2, '0');
        const monthNum = String(d.getMonth() + 1).padStart(2, '0');
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
        return `${dayName} ${dayNum}/${monthNum}`;
    }

    /**
     * Legacy alias returning the same "SAT 12/09" format
     */
    getFormattedDayAndDate(date = null) {
        return this.getFormattedDate(date);
    }

    getCurrentDayNumber() {
        // Strict day-of-week mapping: Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6, Sun=7
        return this.getDayOfWeekIndex();
    }

    advanceToNextDay() {
        const current = this.getCurrentDayNumber();
        const nextDay = current + 1;
        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set('mwq_user_current_day', nextDay);
        }
        // Invalidate session puzzle so the next day is loaded fresh
        this._cachedSessionPuzzle = null;
        this._cachedSessionDay = null;
        return nextDay;
    }

    _getTodaySeedStr() {
        const d = new Date();
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    }

    _getSeedNumber(seedStr) {
        let h = 0x811c9dc5;
        for (let i = 0; i < seedStr.length; i++) {
            h ^= seedStr.charCodeAt(i);
            h = Math.imul(h, 0x01000193);
        }
        return h >>> 0;
    }

    getDayOfWeekIndex(dateStr = null) {
        let d;
        if (dateStr) {
            const parts = dateStr.split('-').map(Number);
            d = new Date(parts[0], parts[1] - 1, parts[2]);
        } else {
            d = new Date();
        }
        const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
        return day === 0 ? 7 : day;
    }

    getDailyCategoryInfo(dayOrDate = null) {
        let currentDay;
        if (typeof dayOrDate === 'number') {
            currentDay = dayOrDate;
        } else if (typeof dayOrDate === 'string' && dayOrDate.includes('-')) {
            currentDay = this.getDayOfWeekIndex(dayOrDate);
        } else {
            currentDay = this.getCurrentDayNumber();
        }

        if (currentDay >= 1 && currentDay <= 7) {
            return this.WEEKLY_ROTATION[currentDay] || this.WEEKLY_ROTATION[1];
        }

        const allCats = (window.dataLoader && typeof window.dataLoader.getAllCategories === 'function')
            ? window.dataLoader.getAllCategories()
            : [
                'Human Body', 'Diseases', 'Anatomy', 'Drugs', 'Procedures', 
                'Nutrition', 'Symptoms', 'Medical Conditions', 'Pathology', 
                'Physiology', 'Microbiology', 'Genetics', 'Abbreviations', 'Investigations'
            ];

        const savedCat = (window.storage && typeof window.storage.get === 'function')
            ? window.storage.get(`mwq_day_${currentDay}_category`, null)
            : null;

        let chosenCat = savedCat;
        if (!chosenCat || !allCats.includes(chosenCat)) {
            chosenCat = allCats[Math.floor(Math.random() * allCats.length)];
            if (window.storage && typeof window.storage.set === 'function') {
                window.storage.set(`mwq_day_${currentDay}_category`, chosenCat);
            }
        }

        return {
            name: chosenCat,
            categoryTitle: chosenCat,
            categories: [chosenCat],
            isRandomized: true,
            dayNumber: currentDay
        };
    }

    getTermOfTheDay(dateStr = null) {
        const seedStr = dateStr || this.getDailyDateString();
        const seed = this._getSeedNumber(seedStr + "_term_of_day");
        const categoryInfo = this.getDailyCategoryInfo(seedStr);
        
        let pool = window.dataLoader ? window.dataLoader.terms : [];
        if (categoryInfo.categories && categoryInfo.categories.length > 0 && window.dataLoader) {
            const catPool = pool.filter(t => categoryInfo.categories.some(c => c.toLowerCase() === t.category.toLowerCase()));
            const easyCatPool = catPool.filter(t => (t.difficulty || '').toLowerCase() === 'easy');
            if (easyCatPool.length > 0) {
                pool = easyCatPool;
            } else if (catPool.length > 0) {
                pool = catPool;
            }
        }

        if (!pool || pool.length === 0) {
            return {
                term: "BRAIN",
                normalizedTerm: "BRAIN",
                category: "Anatomy",
                difficulty: "Easy",
                definition: "The central organ of the human nervous system.",
                medindiaUrl: "https://www.medindia.net/glossary/brain.htm"
            };
        }

        const selectedIndex = seed % pool.length;
        const selected = pool[selectedIndex];
        const termName = selected.displayTerm || selected.normalizedTerm || selected.term;
        return {
            term: termName,
            normalizedTerm: selected.normalizedTerm || selected.term,
            category: selected.category,
            difficulty: selected.difficulty || "Easy",
            definition: selected.rawDefinition || selected.definition,
            length: selected.length || termName.length,
            medindiaUrl: selected.medindiaUrl || `https://www.medindia.net/glossary/${termName.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`
        };
    }

    getTodayPuzzle(options = {}) {
        const currentDay = this.getCurrentDayNumber();
        const categoryInfo = this.getDailyCategoryInfo(currentDay);
        const seedStr = this.getDailyDateString();

        // In-memory stability: during active play in the same session without reload, return cached puzzle
        if (!options.reload && !options.forceRefresh && this._cachedSessionPuzzle && this._cachedSessionDay === currentDay && this._cachedSessionSeed === seedStr) {
            return this._cachedSessionPuzzle;
        }

        // Get pool of terms for this category (strictly Easy difficulty terms for Level 1)
        let pool = window.dataLoader ? window.dataLoader.terms : [];
        if (categoryInfo.categories && categoryInfo.categories.length > 0 && window.dataLoader) {
            const catPool = pool.filter(t => categoryInfo.categories.some(c => c.toLowerCase() === t.category.toLowerCase()));
            const easyCatPool = catPool.filter(t => (t.difficulty || '').toLowerCase() === 'easy');
            if (easyCatPool.length >= 3) {
                pool = easyCatPool;
            } else if (catPool.length >= 4) {
                pool = catPool;
            }
        }

        // Retrieve previous session terms to guarantee ZERO OVERLAP upon reload
        const prevSessionKey = `mwq_prev_terms_day_${currentDay}`;
        let previousTerms = (window.storage && typeof window.storage.get === 'function')
            ? window.storage.get(prevSessionKey, [])
            : [];

        // Filter out the terms that were used in the layout right before reload
        let availableTerms = pool.filter(t => {
            const norm = (t.normalizedTerm || t.term || '').toUpperCase();
            return !previousTerms.includes(norm);
        });

        // If available terms has fewer than 4 terms (due to repeated reloads cycling all terms in pool)
        if (availableTerms.length < 4) {
            // Keep only the most recent 4 terms in previousTerms and release the rest back into available pool
            previousTerms = previousTerms.slice(-4);
            availableTerms = pool.filter(t => {
                const norm = (t.normalizedTerm || t.term || '').toUpperCase();
                return !previousTerms.includes(norm);
            });
            if (availableTerms.length < 4) {
                availableTerms = [...pool];
            }
        }

        // Randomly shuffle available terms
        const shuffled = [...availableTerms].sort(() => Math.random() - 0.5);
        const targetCount = 4;
        const selectedTerms = shuffled.slice(0, targetCount);

        // Assign tiers and enforce Easy difficulty for Level 1
        selectedTerms.forEach((term, idx) => {
            term.difficulty = 'Easy';
            if (idx < targetCount - 1) {
                term.tier = window.difficultyEngine ? window.difficultyEngine.TIERS.MAIN : 'main';
            } else {
                term.tier = window.difficultyEngine ? window.difficultyEngine.TIERS.BONUS : 'bonus';
            }
        });

        // Generate crossword grid with new terms
        const puzzleData = window.puzzleGenerator.generateCrossword(selectedTerms);

        puzzleData.categoryInfo = categoryInfo;
        puzzleData.category = categoryInfo.categoryTitle || categoryInfo.name;
        puzzleData.dayNumber = currentDay;
        puzzleData.dayTitle = categoryInfo.name;
        puzzleData.levelNumber = 1;
        puzzleData.difficulty = 'Easy';
        puzzleData.termOfTheDay = this.getTermOfTheDay(seedStr);
        puzzleData.bonusWords = selectedTerms.filter(t => t.tier === 'bonus');

        // Save newly selected terms to guarantee different terms on next reload
        const selectedNorms = selectedTerms.map(t => (t.normalizedTerm || t.term || '').toUpperCase());
        const updatedPrevious = [...previousTerms, ...selectedNorms];
        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set(prevSessionKey, updatedPrevious);
        }

        // Cache in memory for stability during continuous play in the current session
        this._cachedSessionPuzzle = puzzleData;
        this._cachedSessionDay = currentDay;
        this._cachedSessionSeed = seedStr;

        return puzzleData;
    }

    getDailyDateString() {
        return this._getTodaySeedStr();
    }
}

window.dailyPuzzleManager = new DailyPuzzleManager();
