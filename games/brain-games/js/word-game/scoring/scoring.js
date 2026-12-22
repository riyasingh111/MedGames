// js/scoring/scoring.js

class ScoringSystem {
    constructor(config) {
        this.config = (config && config.SCORING) ? config.SCORING : {
            word3: 10,
            word4: 20,
            word5: 30,
            word6Plus: 50,
            completeRow: 25,
            bonusWord: 100,
            completePuzzle: 200,
            hint: -50,
            word1to2: 5
        };
        const storageKey = (config && config.STORAGE_KEYS && config.STORAGE_KEYS.SCORE) ? config.STORAGE_KEYS.SCORE : 'mwq_score';
        this.currentScore = (window.storage && typeof window.storage.get === 'function') ? window.storage.get(storageKey, 0) : 0;
    }

    /**
     * Calculate base score for a single word based on length:
     * - 3-letter word = +10 points
     * - 4-letter word = +20 points
     * - 5-letter word = +30 points
     * - 6+ letter word = +50 points
     */
    calculateWordScore(wordLength) {
        const len = parseInt(wordLength, 10) || 0;
        if (len <= 2) return this.config.word1to2 || 5;
        if (len === 3) return this.config.word3 || 10;
        if (len === 4) return this.config.word4 || 20;
        if (len === 5) return this.config.word5 || 30;
        return this.config.word6Plus || 50; // 6+ letters = 50
    }

    /**
     * Calculate score for completing a row (+25 points)
     */
    calculateRowScore() {
        return this.config.completeRow || 25;
    }

    /**
     * Calculate score for discovering a bonus word (+100 points)
     */
    calculateBonusScore() {
        return this.config.bonusWord || 100;
    }

    /**
     * Calculate score for completing the entire puzzle (+200 points)
     */
    calculatePuzzleCompletionScore() {
        return this.config.completePuzzle || 200;
    }

    /**
     * Penalty for using a hint (-50 points)
     */
    calculateHintPenalty() {
        return this.config.hint || -50;
    }

    /**
     * Update the global score and persist it
     */
    addScore(points) {
        const num = parseInt(points, 10) || 0;
        this.currentScore += num;
        if (this.currentScore < 0) this.currentScore = 0;
        
        const storageKey = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEYS && window.GAME_CONFIG.STORAGE_KEYS.SCORE) 
            ? window.GAME_CONFIG.STORAGE_KEYS.SCORE 
            : 'mwq_score';

        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set(storageKey, this.currentScore);
        }
        
        // Dispatch event for UI updates
        if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
            document.dispatchEvent(new CustomEvent('scoreUpdated', { 
                detail: { score: this.currentScore, added: num }
            }));
        }
        
        return this.currentScore;
    }

    getScore() {
        return this.currentScore;
    }

    resetScore() {
        this.currentScore = 0;
        const storageKey = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEYS && window.GAME_CONFIG.STORAGE_KEYS.SCORE) 
            ? window.GAME_CONFIG.STORAGE_KEYS.SCORE 
            : 'mwq_score';
        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set(storageKey, 0);
        }
        if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
            document.dispatchEvent(new CustomEvent('scoreUpdated', { 
                detail: { score: 0, added: 0 }
            }));
        }
        return 0;
    }
}

// Initialize global scoring system
window.scoring = new ScoringSystem(window.GAME_CONFIG);
