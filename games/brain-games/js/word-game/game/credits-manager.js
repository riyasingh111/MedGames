// js/game/credits-manager.js

class CreditsManager {
    constructor() {
        this.storageKey = window.GAME_CONFIG?.STORAGE_KEYS?.CREDITS || 'mwq_credits';
        this.defaultCredits = window.GAME_CONFIG?.HIDDEN_CLUE?.STARTING_CREDITS || 500;
        this._initCredits();
    }

    _initCredits() {
        if (window.storage) {
            const saved = window.storage.get(this.storageKey, null);
            if (saved === null || typeof saved !== 'number' || isNaN(saved)) {
                window.storage.set(this.storageKey, this.defaultCredits);
            }
        }
    }

    /**
     * Get the current player credit balance.
     * @returns {number}
     */
    getCredits() {
        if (!window.storage) return this.defaultCredits;
        const val = window.storage.get(this.storageKey, null);
        if (val === null || val === undefined) {
            window.storage.set(this.storageKey, this.defaultCredits);
            return this.defaultCredits;
        }
        const numVal = Number(val);
        if (isNaN(numVal) || typeof val === 'boolean') {
            window.storage.set(this.storageKey, this.defaultCredits);
            return this.defaultCredits;
        }
        return Math.max(0, Math.floor(numVal));
    }

    /**
     * Check if player has at least the specified amount of credits.
     * @param {number} amount
     * @returns {boolean}
     */
    hasCredits(amount = 50) {
        return this.getCredits() >= amount;
    }

    /**
     * Deduct credits atomically after strict validation.
     * @param {number} amount
     * @returns {{ success: boolean, balance: number, message?: string }}
     */
    deductCredits(amount = 50) {
        if (typeof amount !== 'number' || amount <= 0) {
            return { success: false, balance: this.getCredits(), message: 'Invalid deduction amount.' };
        }

        const current = this.getCredits();
        if (current < amount) {
            return {
                success: false,
                balance: current,
                message: `Not enough credits. You need ${amount} credits to reveal a clue. (Remaining: ${current} CR)`
            };
        }

        const newBalance = current - amount;
        window.storage.set(this.storageKey, newBalance);

        this._dispatchCreditsEvent(newBalance, -amount);
        return { success: true, balance: newBalance };
    }

    /**
     * Add credits (for puzzle completions, rewards, etc.)
     * @param {number} amount
     * @returns {number} newBalance
     */
    addCredits(amount) {
        if (typeof amount !== 'number' || amount <= 0) return this.getCredits();

        const current = this.getCredits();
        const newBalance = current + amount;
        window.storage.set(this.storageKey, newBalance);

        this._dispatchCreditsEvent(newBalance, amount);
        return newBalance;
    }

    /**
     * Set explicit balance (for testing or resets)
     * @param {number} amount
     */
    setCredits(amount) {
        const safeVal = Math.max(0, Math.floor(Number(amount) || 0));
        window.storage.set(this.storageKey, safeVal);
        this._dispatchCreditsEvent(safeVal, 0);
        return safeVal;
    }

    /**
     * Reset credits to the starting default
     */
    reset() {
        return this.setCredits(this.defaultCredits);
    }

    _dispatchCreditsEvent(balance, difference) {
        const event = new CustomEvent('creditsUpdated', {
            detail: { balance, difference }
        });
        document.dispatchEvent(event);
        window.dispatchEvent(event);
    }
}

// Global Singleton Instance
window.creditsManager = new CreditsManager();
window.CreditsManager = CreditsManager;
