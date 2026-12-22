// js/daily/streak.js

class StreakManager {
    constructor() {
        this.storageKey = window.GAME_CONFIG?.STORAGE_KEYS?.STREAK || 'mwq_streak';
        this.currentStreak = window.storage.get(this.storageKey, 0);
        this.lastCompletedDate = window.storage.get('mwq_last_completed_date', null);
        this.longestStreak = window.storage.get('mwq_longest_streak', 0);
    }

    /**
     * Checks if today's puzzle is already completed
     */
    isTodayCompleted() {
        if (!this.lastCompletedDate) return false;
        
        const last = new Date(this.lastCompletedDate);
        const today = new Date();
        
        return last.toDateString() === today.toDateString();
    }

    /**
     * Called when the daily puzzle is successfully completed.
     * Evaluates streak logic.
     */
    completeDailyPuzzle() {
        if (this.isTodayCompleted()) {
            // Already completed today, no streak increase
            return this.currentStreak;
        }

        const today = new Date();
        
        if (this.lastCompletedDate) {
            const last = new Date(this.lastCompletedDate);
            // Reset to midnight for both to compare exact day difference
            last.setHours(0,0,0,0);
            const todayMidnight = new Date(today);
            todayMidnight.setHours(0,0,0,0);
            
            const diffTime = Math.abs(todayMidnight - last);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            
            if (diffDays === 1) {
                // Consecutive day
                this.currentStreak++;
            } else if (diffDays > 1) {
                // Streak broken
                this.currentStreak = 1;
            }
        } else {
            // First time completing a daily puzzle
            this.currentStreak = 1;
        }

        if (this.currentStreak > this.longestStreak) {
            this.longestStreak = this.currentStreak;
            window.storage.set('mwq_longest_streak', this.longestStreak);
        }

        this.lastCompletedDate = today.toISOString();
        
        window.storage.set(window.GAME_CONFIG.STORAGE_KEYS.STREAK, this.currentStreak);
        window.storage.set('mwq_last_completed_date', this.lastCompletedDate);

        return this.currentStreak;
    }

    getStreakInfo() {
        return {
            current: this.currentStreak,
            longest: this.longestStreak,
            isCompletedToday: this.isTodayCompleted(),
            lastCompleted: this.lastCompletedDate
        };
    }
}

window.streakManager = new StreakManager();
window.StreakManager = StreakManager;
