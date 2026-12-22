// js/game/level-progress.js

/**
 * LevelProgressManager
 * Central source of truth for per-user completed levels and strict non-repetition selection.
 * 
 * Rules:
 * - Tracking is strictly per-user and category + level specific.
 * - Completed levels are excluded before level selection.
 * - Idempotent: repeated completions do not increase progress count.
 * - When all levels in a category are completed, category completion is reported.
 * - When all 56 levels across all 14 categories are completed, 100% game completion is reported.
 */
class LevelProgressManager {
    constructor() {
        this.storageKey = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEYS && window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS)
            ? window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS
            : 'mwq_completed_levels';
    }

    /**
     * Retrieves the active user's stable unique identifier
     */
    getCurrentUserId() {
        if (window.profileManager && typeof window.profileManager.getProfile === 'function') {
            const profile = window.profileManager.getProfile();
            if (profile) {
                if (profile.id) return String(profile.id);
                if (profile.name) return 'user_' + encodeURIComponent(profile.name.toLowerCase().trim());
            }
        }
        if (window.app && window.app.user && window.app.user.name) {
            return 'user_' + encodeURIComponent(window.app.user.name.toLowerCase().trim());
        }
        return 'player_default';
    }

    /**
     * Sanitizes category string for consistent matching
     */
    normalizeCategory(category) {
        if (!category || typeof category !== 'string') return 'Anatomy';
        let cat = category.trim();
        if (cat.includes('—')) {
            cat = cat.split('—')[1].trim();
        } else if (cat.includes('-') && !cat.toLowerCase().includes('hidden-clue')) {
            cat = cat.split('-')[1].trim();
        }
        return cat;
    }

    /**
     * Generates a composite key for user + category + level
     */
    makeCompositeKey(userId, category, levelNumber) {
        const uId = userId || this.getCurrentUserId();
        const cat = this.normalizeCategory(category);
        const lvl = parseInt(levelNumber, 10) || 1;
        return `${uId}::${cat}::${lvl}`;
    }

    /**
     * Loads the raw completed levels storage map
     */
    getStorageData() {
        if (!window.storage || typeof window.storage.get !== 'function') return {};
        return window.storage.get(this.storageKey, {}) || {};
    }

    /**
     * Checks if a level in a category is completed for the specified user
     */
    isLevelCompleted(userId, category, levelNumber) {
        const uId = userId || this.getCurrentUserId();
        const cat = this.normalizeCategory(category);
        const lvl = parseInt(levelNumber, 10) || 1;
        const storageData = this.getStorageData();

        // 1. Check composite user key
        const compositeKey = this.makeCompositeKey(uId, cat, lvl);
        if (storageData[compositeKey]) return true;

        // 2. Check structured records array if present
        if (Array.isArray(storageData._records)) {
            const hasRecord = storageData._records.some(r => 
                (r.userId === uId || (!r.userId && uId === 'player_default')) &&
                this.normalizeCategory(r.categoryId || r.category) === cat &&
                (parseInt(r.levelId || r.levelNumber || r.level, 10) === lvl) &&
                r.completed === true
            );
            if (hasRecord) return true;
        }

        // 3. Backward compatibility for legacy single-user storage keys if active user is default
        const isDefaultUser = (uId === 'player_default' || (window.profileManager && window.profileManager.getProfile().name === 'Player'));
        if (isDefaultUser) {
            const legacyKeys = [
                `${cat}_${lvl}`,
                `${cat}_${lvl}_crossword`,
                `${cat}_${lvl}_hidden_clue`,
                `${cat}_${lvl}_hidden-clue`,
                `${cat}_${lvl}_scramble`,
                `${cat.replace(/\s+/g, '_')}_${lvl}`,
                `${cat.replace(/\s+/g, '_')}_${lvl}_crossword`,
                `${cat.replace(/\s+/g, '_')}_${lvl}_hidden_clue`,
                `${cat.replace(/\s+/g, '_')}_${lvl}_hidden-clue`,
                `${cat.replace(/\s+/g, '_')}_${lvl}_scramble`
            ];
            for (const k of legacyKeys) {
                if (storageData[k]) return true;
            }
        }

        // Check direct level key
        if (storageData[`${uId}::level_${lvl}`] || storageData[`level_${lvl}`] || storageData[`lvl_${lvl}`]) return true;

        return false;
    }

    /**
     * Permanently records a level completion for the specified user.
     * Prevents duplicate completion records and ensures idempotency.
     * 
     * @returns {boolean} true if this is a newly recorded completion, false if already completed
     */
    recordCompletion(userId, category, levelNumber, mode = 'generic') {
        const uId = userId || this.getCurrentUserId();
        const cat = this.normalizeCategory(category);
        const lvl = parseInt(levelNumber, 10) || 1;

        if (this.isLevelCompleted(uId, cat, lvl)) {
            // Already completed — do NOT duplicate records or double-increment progress
            return false;
        }

        const storageData = this.getStorageData();
        const compositeKey = this.makeCompositeKey(uId, cat, lvl);

        // Mark composite key
        storageData[compositeKey] = true;

        // Structured record
        if (!Array.isArray(storageData._records)) {
            storageData._records = [];
        }

        const record = {
            userId: uId,
            categoryId: cat,
            levelId: lvl,
            mode: mode,
            completed: true,
            completedAt: Date.now()
        };
        storageData._records.push(record);

        // Also write backward-compatible keys for active user
        storageData[`${cat}_${lvl}`] = true;
        storageData[`${cat}_${lvl}_${mode.replace(/-/g, '_')}`] = true;
        storageData[`${cat.replace(/\s+/g, '_')}_${lvl}`] = true;
        storageData[`level_${lvl}`] = true;
        storageData[`lvl_${lvl}`] = true;
        storageData[`${uId}::level_${lvl}`] = true;

        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set(this.storageKey, storageData);
        }

        // Notify achievements / other listeners
        try {
            if (window.achievementEngine && typeof window.achievementEngine.onLevelCompleted === 'function') {
                window.achievementEngine.onLevelCompleted(cat, lvl, mode, false);
            }
        } catch (err) {
            console.error('Achievement hook error:', err);
        }

        return true;
    }

    /**
     * Gets all valid categories from database / data loader
     */
    getAllCategories() {
        if (window.dataLoader && typeof window.dataLoader.getAllCategories === 'function') {
            const cats = window.dataLoader.getAllCategories();
            if (cats && cats.length > 0) return cats;
        }
        return [
            'Human Body', 'Diseases', 'Anatomy', 'Drugs',
            'Procedures', 'Nutrition', 'Symptoms', 'Medical Conditions',
            'Pathology', 'Physiology', 'Microbiology', 'Genetics',
            'Abbreviations', 'Investigations'
        ];
    }

    /**
     * Returns total levels for a given category (strictly based on available difficulty tiers, 2 or 3)
     */
    getCategoryTotalLevels(category) {
        if (window.levelGenerator && typeof window.levelGenerator.getCategoryTotalLevels === 'function') {
            return window.levelGenerator.getCategoryTotalLevels(this.normalizeCategory(category));
        }
        if (window.dataLoader && typeof window.dataLoader.getCategoryStats === 'function') {
            const stats = window.dataLoader.getCategoryStats();
            const found = stats.find(s => s.name.toLowerCase() === this.normalizeCategory(category).toLowerCase());
            if (found && found.totalLevels) return found.totalLevels;
        }
        return 3;
    }

    /**
     * Returns list of all level numbers in a category: [1, 2] or [1, 2, 3]
     */
    getCategoryLevels(category) {
        const total = this.getCategoryTotalLevels(category);
        const levels = [];
        for (let i = 1; i <= total; i++) {
            levels.push(i);
        }
        return levels;
    }

    /**
     * Returns list of uncompleted level numbers for a user in a specific category
     */
    getUncompletedLevelsForCategory(userId, category) {
        const uId = userId || this.getCurrentUserId();
        const cat = this.normalizeCategory(category);
        const allLevels = this.getCategoryLevels(cat);
        return allLevels.filter(lvl => !this.isLevelCompleted(uId, cat, lvl));
    }

    /**
     * Returns list of completed level numbers for a user in a specific category
     */
    getCompletedLevelsForCategory(userId, category) {
        const uId = userId || this.getCurrentUserId();
        const cat = this.normalizeCategory(category);
        const allLevels = this.getCategoryLevels(cat);
        return allLevels.filter(lvl => this.isLevelCompleted(uId, cat, lvl));
    }

    /**
     * Checks if all levels in a specific category are completed by the user
     */
    isCategoryCompleted(userId, category) {
        const uncompleted = this.getUncompletedLevelsForCategory(userId, category);
        return uncompleted.length === 0;
    }

    /**
     * Returns list of categories that have uncompleted levels for the user
     */
    getUncompletedCategories(userId) {
        const uId = userId || this.getCurrentUserId();
        const allCats = this.getAllCategories();
        return allCats.filter(cat => !this.isCategoryCompleted(uId, cat));
    }

    /**
     * Returns count of unique completed levels for this user across all levels
     */
    getUniqueCompletedCount(userId) {
        const uId = userId || this.getCurrentUserId();
        const total = this.getTotalUniqueLevelsCount();
        let count = 0;
        for (let lvl = 1; lvl <= total; lvl++) {
            const lvlObj = (window.dataLoader && typeof window.dataLoader.getLevel === 'function')
                ? window.dataLoader.getLevel(lvl)
                : null;
            const theme = lvlObj ? (lvlObj.theme || `Level ${lvl}`) : `Level ${lvl}`;
            if (this.isLevelCompleted(uId, theme, lvl)) {
                count++;
            }
        }
        return count;
    }

    /**
     * Returns total unique levels in the entire game (16 levels from medical_word_connect dataset)
     */
    getTotalUniqueLevelsCount() {
        const allLevels = (window.dataLoader && typeof window.dataLoader.getAllLevels === 'function')
            ? window.dataLoader.getAllLevels()
            : [];
        return allLevels.length > 0 ? allLevels.length : 16;
    }

    /**
     * Checks if the user has completed the entire game
     */
    isGameCompleted(userId) {
        const uId = userId || this.getCurrentUserId();
        const completed = this.getUniqueCompletedCount(uId);
        const total = this.getTotalUniqueLevelsCount();
        return completed >= total && total > 0;
    }

    isGameComplete(userId) {
        return this.isGameCompleted(userId);
    }

    /**
     * Overall completion percentage (0 - 100%)
     */
    getOverallPercentage(userId) {
        const completed = this.getUniqueCompletedCount(userId);
        const total = this.getTotalUniqueLevelsCount();
        return total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
    }

    /**
     * Resolves the Category of the Day matching the rotation schedule.
     */
    getCategoryOfTheDay() {
        if (window.dailyPuzzleManager && typeof window.dailyPuzzleManager.getDailyCategoryInfo === 'function') {
            const info = window.dailyPuzzleManager.getDailyCategoryInfo();
            if (info) {
                if (Array.isArray(info.categories) && info.categories.length > 0) {
                    return this.normalizeCategory(info.categories[0]);
                }
                if (info.categoryTitle) return this.normalizeCategory(info.categoryTitle);
                if (info.name) return this.normalizeCategory(info.name);
            }
        }
        return 'Circulation and care';
    }

    /**
     * Returns all categories ordered starting from the Category of the Day.
     */
    getOrderedCategoryList() {
        const allCats = this.getAllCategories();
        const catOfDay = this.getCategoryOfTheDay();
        const normOfDay = this.normalizeCategory(catOfDay).toLowerCase();

        const dayIdx = allCats.findIndex(c => this.normalizeCategory(c).toLowerCase() === normOfDay);
        if (dayIdx >= 0) {
            return [...allCats.slice(dayIdx), ...allCats.slice(0, dayIdx)];
        }
        return allCats;
    }

    /**
     * Strict Sequential Level Order (Levels 1 to 16 in medical_word_connect dataset)
     */
    getNextOrderedTarget(userId = null) {
        const uId = userId || this.getCurrentUserId();
        const total = this.getTotalUniqueLevelsCount();

        for (let lvl = 1; lvl <= total; lvl++) {
            const lvlObj = (window.dataLoader && typeof window.dataLoader.getLevel === 'function')
                ? window.dataLoader.getLevel(lvl)
                : null;
            const theme = lvlObj ? (lvlObj.theme || `Level ${lvl}`) : `Level ${lvl}`;
            if (!this.isLevelCompleted(uId, theme, lvl)) {
                return {
                    category: theme,
                    level: lvl,
                    levelNumber: lvl,
                    theme: theme,
                    isCategoryComplete: false,
                    isGameComplete: false
                };
            }
        }

        return {
            category: null,
            level: null,
            levelNumber: null,
            isCategoryComplete: true,
            isGameComplete: true
        };
    }

    /**
     * Alias pointing to the strict sequential ordering rule
     */
    getNextUncompletedTarget(userId, preferredCategory = null) {
        return this.getNextOrderedTarget(userId);
    }

    /**
     * Alias pointing to the strict sequential ordering rule
     */
    getRandomNextLevelTarget(userId, excludeCategory = null) {
        return this.getNextOrderedTarget(userId);
    }
}

// Global Singleton Instance
window.levelProgress = new LevelProgressManager();
