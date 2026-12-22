// js/game/word-validator.js

class WordValidator {
    constructor() {
        this.currentLevelWords = [];
        this.foundWords = new Set();
    }

    setLevelContext(mainWords, bonusWords, expertWords) {
        this.currentLevelWords = [
            ...mainWords,
            ...bonusWords,
            ...expertWords
        ];
        this.foundWords.clear();
    }

    /**
     * Deterministically check if a given input matches a word in the pool.
     */
    validateWord(inputString) {
        if (!inputString) return null;
        
        const normalizedInput = inputString.toUpperCase().replace(/[\s-]/g, '');

        for (const termObj of this.currentLevelWords) {
            if (termObj.normalizedTerm === normalizedInput) {
                if (!this.foundWords.has(termObj.id)) {
                    this.foundWords.add(termObj.id);
                    return {
                        valid: true,
                        isNew: true,
                        term: termObj
                    };
                } else {
                    return {
                        valid: true,
                        isNew: false, // Already found
                        term: termObj
                    };
                }
            }
        }

        return { valid: false };
    }

    getFoundCount(tier) {
        let count = 0;
        for (const id of this.foundWords) {
            const term = this.currentLevelWords.find(t => t.id === id);
            if (term && term.tier === tier) count++;
        }
        return count;
    }

    getTotalCount(tier) {
        return this.currentLevelWords.filter(t => t.tier === tier).length;
    }
}

window.wordValidator = new WordValidator();
