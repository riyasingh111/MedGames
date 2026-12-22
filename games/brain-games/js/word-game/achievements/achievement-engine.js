// js/achievements/achievement-engine.js

class AchievementEngine {
    constructor() {
        this.storageKey = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEYS && window.GAME_CONFIG.STORAGE_KEYS.ACHIEVEMENTS) 
            || 'mwq_achievements';
    }

    /**
     * Sanitizes category name for IDs
     */
    sanitizeCategory(category) {
        return (category || 'general').toLowerCase().replace(/[^a-z0-9]/g, '_');
    }

    /**
     * Retrieves stored achievements object: { unlocked: { [id]: achievementRecord } }
     */
    getStore() {
        let data = { unlocked: {} };
        if (window.storage && window.storage.get) {
            data = window.storage.get(this.storageKey, { unlocked: {} }) || { unlocked: {} };
        }
        if (!data || typeof data !== 'object') data = { unlocked: {} };
        if (!data.unlocked) data.unlocked = {};

        // Sync milestone unlocks strictly with actual player completion progress (20 total levels)
        const overall = this.getOverallProgress();
        const now = new Date().toISOString();
        let changed = false;

        // 50% Milestone (Halfway Hero) - enabled at Level 10 (50%) completed
        const isHalfwayEarned = overall.completed >= 10 || overall.percentage >= 50;
        if (isHalfwayEarned) {
            if (!data.unlocked['halfway_hero']) {
                data.unlocked['halfway_hero'] = {
                    id: 'halfway_hero',
                    type: 'milestone',
                    name: 'Halfway Hero',
                    description: 'Complete 10 levels (50%) in Medical Word Quest',
                    threshold: 50,
                    tier: 'gold',
                    icon: 'trophy',
                    badgeStyle: 'milestone-halfway',
                    earnedAt: now
                };
                changed = true;
            }
        } else if (data.unlocked['halfway_hero']) {
            delete data.unlocked['halfway_hero'];
            changed = true;
        }

        // 100% Milestone (Game Master) - enabled at Level 20 (100%) completed
        const isMasterEarned = overall.completed >= 20 || overall.percentage >= 100 || (overall.completed >= overall.total && overall.total > 0);
        if (isMasterEarned) {
            if (!data.unlocked['game_master']) {
                data.unlocked['game_master'] = {
                    id: 'game_master',
                    type: 'milestone',
                    name: 'Game Master',
                    description: 'Complete all 20 levels in Medical Word Quest (100% Mastery)',
                    threshold: 100,
                    tier: 'legendary',
                    icon: 'crown',
                    badgeStyle: 'milestone-master',
                    earnedAt: now
                };
                changed = true;
            }
        } else if (data.unlocked['game_master']) {
            delete data.unlocked['game_master'];
            changed = true;
        }

        if (changed && window.storage && window.storage.set) {
            window.storage.set(this.storageKey, data);
        }

        return data;
    }

    /**
     * Saves achievements object to storage
     */
    saveStore(store) {
        if (window.storage && window.storage.set) {
            window.storage.set(this.storageKey, store);
        }
    }

    /**
     * Checks if an achievement ID is already earned
     */
    hasAchievement(achievementId) {
        const store = this.getStore();
        if (achievementId === 'halfway_hero') {
            const overall = this.getOverallProgress();
            return overall.completed >= 10 || overall.percentage >= 50 || !!(store.unlocked && store.unlocked['halfway_hero']);
        }
        if (achievementId === 'game_master') {
            const overall = this.getOverallProgress();
            return overall.completed >= 20 || overall.percentage >= 100 || (overall.completed >= overall.total && overall.total > 0) || !!(store.unlocked && store.unlocked['game_master']);
        }
        return !!(store.unlocked && store.unlocked[achievementId]);
    }

    /**
     * Explicitly unlocks an achievement by ID and persists it
     */
    unlock(badgeId) {
        const store = this.getStore();
        const defs = this.getMilestoneDefinitions();
        const def = defs.find(d => d.id === badgeId) || {
            id: badgeId,
            type: 'milestone',
            name: badgeId === 'halfway_hero' ? 'Halfway Hero' : 'Game Master',
            description: badgeId === 'halfway_hero' ? 'Complete 50% of the game' : 'Complete 100% of the game',
            tier: badgeId === 'halfway_hero' ? 'gold' : 'legendary',
            icon: badgeId === 'halfway_hero' ? 'trophy' : 'crown',
            badgeStyle: badgeId === 'halfway_hero' ? 'milestone-halfway' : 'milestone-master'
        };
        store.unlocked[badgeId] = {
            ...def,
            earnedAt: new Date().toISOString()
        };
        this.saveStore(store);
        return store.unlocked[badgeId];
    }

    /**
     * Returns an array of all earned achievement records sorted by earnedAt descending
     */
    getEarnedAchievements() {
        const store = this.getStore();
        const validBadgeIds = new Set(this.getAllBadges().map(b => b.id));
        return Object.values(store.unlocked)
            .filter(record => validBadgeIds.has(record.id))
            .sort((a, b) => new Date(b.earnedAt) - new Date(a.earnedAt));
    }

    /**
     * Returns the most recently earned achievement, or null
     */
    getLatestEarned() {
        const earned = this.getEarnedAchievements();
        return earned.length > 0 ? earned[0] : null;
    }

    /**
     * Checks if a specific level in a category is completed across any game mode
     */
    isLevelCompleted(category, levelNumber) {
        if (window.levelProgress && typeof window.levelProgress.isLevelCompleted === 'function') {
            const userId = window.levelProgress.getCurrentUserId();
            return window.levelProgress.isLevelCompleted(userId, category, levelNumber);
        }
        if (!window.storage || !window.storage.get) return false;
        const completedMap = window.storage.get(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, {}) || {};
        
        const catName = category;
        const sanitizedCat = this.sanitizeCategory(category);
        const catUnder = (category || '').replace(/\s+/g, '_');

        const possibleKeys = [
            `${catName}_${levelNumber}`,
            `${catName}_${levelNumber}_crossword`,
            `${catName}_${levelNumber}_scramble`,
            `${catName}_${levelNumber}_hidden_clue`,
            `${catName}_${levelNumber}_hidden-clue`,
            `${catUnder}_${levelNumber}`,
            `${catUnder}_${levelNumber}_crossword`,
            `${catUnder}_${levelNumber}_scramble`,
            `${catUnder}_${levelNumber}_hidden_clue`,
            `${catUnder}_${levelNumber}_hidden-clue`,
            `${sanitizedCat}_${levelNumber}`,
            `${sanitizedCat}_${levelNumber}_crossword`,
            `${sanitizedCat}_${levelNumber}_scramble`,
            `${sanitizedCat}_${levelNumber}_hidden_clue`,
            `${sanitizedCat}_${levelNumber}_hidden-clue`
        ];

        return possibleKeys.some(k => !!completedMap[k]);
    }

    /**
     * Computes the dynamic total number of unique levels across all categories in the game database (20 levels)
     */
    getTotalLevelsCount() {
        return 20;
    }

    /**
     * Returns a set of unique completed level identifiers across all categories: `${cat}_${levelNum}`
     */
    getCompletedUniqueLevelsSet() {
        const uniqueSet = new Set();
        const catStats = window.dataLoader ? window.dataLoader.getCategoryStats() : [];
        
        catStats.forEach(cs => {
            const total = cs.totalLevels || 4;
            for (let i = 1; i <= total; i++) {
                if (this.isLevelCompleted(cs.name, i)) {
                    uniqueSet.add(`${cs.name}_${i}`);
                }
            }
        });

        return uniqueSet;
    }

    /**
     * Returns category-specific progress
     */
    getCategoryProgress(category) {
        let totalLevels = 4;
        if (window.dataLoader && typeof window.dataLoader.getCategoryStats === 'function') {
            const stats = window.dataLoader.getCategoryStats();
            const catStat = stats.find(s => s.name.toLowerCase() === (category || '').toLowerCase());
            if (catStat) totalLevels = catStat.totalLevels || 4;
        }
        
        let completed = 0;
        for (let i = 1; i <= totalLevels; i++) {
            if (this.isLevelCompleted(category, i)) {
                completed++;
            }
        }

        const percentage = totalLevels === 0 ? 0 : Math.round((completed / totalLevels) * 100);
        return {
            category: category,
            completed: completed,
            total: totalLevels,
            percentage: percentage
        };
    }

    /**
     * Returns overall game completion progress based strictly on 20 total game levels
     */
    getOverallProgress() {
        let completed = 0;
        if (window.levelProgress && typeof window.levelProgress.getUniqueCompletedCount === 'function') {
            completed = window.levelProgress.getUniqueCompletedCount();
        } else {
            const uniqueSet = this.getCompletedUniqueLevelsSet();
            completed = uniqueSet.size;
        }

        const total = 20;
        const percentage = total === 0 ? 0 : Math.min(100, Math.round((completed / total) * 100));
        
        return {
            completed: Math.min(completed, total),
            total: total,
            percentage: percentage
        };
    }

    /**
     * Definition for the two milestone achievements
     */
    getMilestoneDefinitions() {
        return [
            {
                id: 'halfway_hero',
                type: 'milestone',
                name: 'Halfway Hero',
                description: 'Complete 10 levels (50%) of all levels in Medical Word Quest',
                threshold: 50,
                tier: 'gold',
                icon: 'trophy',
                badgeStyle: 'milestone-halfway'
            },
            {
                id: 'game_master',
                type: 'milestone',
                name: 'Game Master',
                description: 'Complete all 20 levels in Medical Word Quest (100% Mastery)',
                threshold: 100,
                tier: 'legendary',
                icon: 'crown',
                badgeStyle: 'milestone-master'
            }
        ];
    }

    /**
     * Generates the complete catalog of all achievable badges (Milestones)
     */
    getAllBadges() {
        const badges = [];
        const store = this.getStore();
        const overall = this.getOverallProgress();

        // 1. Milestones
        const milestones = this.getMilestoneDefinitions();
        milestones.forEach(m => {
            const isEarned = (m.id === 'halfway_hero' && (overall.completed >= 10 || overall.percentage >= 50)) ||
                             (m.id === 'game_master' && (overall.completed >= 20 || overall.percentage >= 100 || (overall.completed >= overall.total && overall.total > 0))) ||
                             !!(store.unlocked && store.unlocked[m.id]);
            const earnedRecord = (store.unlocked && store.unlocked[m.id]) ? store.unlocked[m.id] : null;

            badges.push({
                ...m,
                isEarned: !!isEarned,
                earnedAt: earnedRecord ? (earnedRecord.earnedAt || new Date().toISOString()) : (isEarned ? new Date().toISOString() : null)
            });
        });

        return badges;
    }

    /**
     * Core handler called whenever a level is completed in any game mode.
     * Evaluates achievements, awards new badges, persists, and returns array of newly unlocked achievements.
     * Guaranteed safe: wraps in try-catch so it never breaks gameplay.
     */
    onLevelCompleted(categoryId, levelNumber, mode = 'crossword', autoShow = false) {
        const newlyUnlocked = [];

        try {
            if (!categoryId || !levelNumber) return [];

            const store = this.getStore();
            const now = new Date().toISOString();

            // Evaluate Milestone Achievements based on overall progress
            const overall = this.getOverallProgress();
            
            // Check 50% Milestone (Halfway Hero)
            if (overall.percentage >= 50 && !store.unlocked['halfway_hero']) {
                const halfwayAchievement = {
                    id: 'halfway_hero',
                    type: 'milestone',
                    name: 'Halfway Hero',
                    description: "You've completed 50% of the entire game!",
                    threshold: 50,
                    tier: 'gold',
                    icon: 'trophy',
                    badgeStyle: 'milestone-halfway',
                    progressStat: `${overall.completed} / ${overall.total} Levels`,
                    earnedAt: now
                };

                store.unlocked['halfway_hero'] = halfwayAchievement;
                newlyUnlocked.push(halfwayAchievement);
            }

            // Check 100% Milestone (Game Master)
            if (overall.completed >= overall.total && overall.total > 0 && !store.unlocked['game_master']) {
                const masterAchievement = {
                    id: 'game_master',
                    type: 'milestone',
                    name: 'Game Master',
                    description: "You've conquered EVERY level in Medical Word Quest!",
                    threshold: 100,
                    tier: 'legendary',
                    icon: 'crown',
                    badgeStyle: 'milestone-master',
                    progressStat: `${overall.completed} / ${overall.total} Levels`,
                    earnedAt: now
                };

                store.unlocked['game_master'] = masterAchievement;
                newlyUnlocked.push(masterAchievement);
            }

            // 3. Persist updates if any new achievements unlocked
            if (newlyUnlocked.length > 0) {
                this.saveStore(store);
                
                // Dispatch event for UI reactivity
                document.dispatchEvent(new CustomEvent('achievementsUpdated', {
                    detail: { newlyUnlocked, totalEarned: Object.keys(store.unlocked).length }
                }));

                // Queue in Modal Notification System
                if (window.achievementModals && typeof window.achievementModals.queueUnlocks === 'function') {
                    window.achievementModals.queueUnlocks(newlyUnlocked, autoShow);
                }
            }
        } catch (error) {
            console.error('AchievementEngine error on level completed:', error);
        }

        return newlyUnlocked;
    }

    /**
     * Resets achievements (utility for testing)
     */
    reset() {
        if (window.storage && window.storage.remove) {
            window.storage.remove(this.storageKey);
        }
    }
}

window.achievementEngine = new AchievementEngine();
