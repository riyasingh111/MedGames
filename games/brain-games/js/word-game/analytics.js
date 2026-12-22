// js/analytics.js

/**
 * MedWord Game Analytics Engine
 * Exactly 12 custom events for user actions.
 * Zero UI impact, internal tracking only.
 */
class AnalyticsEngine {
    constructor() {
        this.EVENTS = Object.freeze([
            'puzzle_started',
            'word_submitted',
            'word_completed',
            'bonus_word_found',
            'expert_word_found',
            'hint_used',
            'puzzle_completed',
            'level_completed',
            'game_started',
            'game_completed',
            'letter_selected',
            'game_abandoned'
        ]);

        this.eventHistory = [];
        this.lastLetterSelectedTime = 0;
        this.activePuzzleInProgress = false;
    }

    /**
     * Dispatch an analytics event if it is one of the 12 allowed events.
     * @param {string} eventName 
     * @param {object} params 
     */
    track(eventName, params = {}) {
        if (!this.EVENTS.includes(eventName)) {
            console.warn(`[Analytics] Ignored unrecognized event: ${eventName}`);
            return;
        }

        const payload = {
            event: eventName,
            timestamp: Date.now(),
            data: { ...params }
        };

        this.eventHistory.push(payload);

        // Update active puzzle state
        if (eventName === 'puzzle_started' || eventName === 'game_started') {
            this.activePuzzleInProgress = true;
        } else if (eventName === 'puzzle_completed' || eventName === 'level_completed' || eventName === 'game_completed') {
            this.activePuzzleInProgress = false;
        } else if (eventName === 'game_abandoned') {
            this.activePuzzleInProgress = false;
        }

        // Integration hook: push to dataLayer if available
        if (typeof window !== 'undefined') {
            if (Array.isArray(window.dataLayer)) {
                window.dataLayer.push(payload);
            }

            // Dispatch internal CustomEvent on window
            try {
                const ce = new CustomEvent(`analytics:${eventName}`, { detail: payload });
                window.dispatchEvent(ce);
            } catch (e) {}
        }
    }

    // Helper methods for each of the 12 events
    trackPuzzleStarted(data = {}) {
        this.track('puzzle_started', data);
    }

    trackWordSubmitted(data = {}) {
        this.track('word_submitted', data);
    }

    trackWordCompleted(data = {}) {
        this.track('word_completed', data);
    }

    trackBonusWordFound(data = {}) {
        this.track('bonus_word_found', data);
    }

    trackExpertWordFound(data = {}) {
        this.track('expert_word_found', data);
    }

    trackHintUsed(data = {}) {
        this.track('hint_used', data);
    }

    trackPuzzleCompleted(data = {}) {
        this.track('puzzle_completed', data);
    }

    trackLevelCompleted(data = {}) {
        this.track('level_completed', data);
    }

    trackGameStarted(data = {}) {
        this.track('game_started', data);
    }

    trackGameCompleted(data = {}) {
        this.track('game_completed', data);
    }

    trackLetterSelected(letter = '') {
        const now = Date.now();
        // Rate-limit consecutive selection bursts to prevent spamming
        if (now - this.lastLetterSelectedTime > 80) {
            this.lastLetterSelectedTime = now;
            this.track('letter_selected', { letter: letter });
        }
    }

    trackGameAbandoned(data = {}) {
        if (this.activePuzzleInProgress) {
            this.track('game_abandoned', data);
        }
    }

    getHistory() {
        return [...this.eventHistory];
    }

    getEventCount(eventName) {
        return this.eventHistory.filter(e => e.event === eventName).length;
    }
}

// Global Singleton Instance
if (typeof window !== 'undefined') {
    window.analytics = new AnalyticsEngine();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsEngine;
}
