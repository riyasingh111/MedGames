// config.js
const GAME_CONFIG = {
    // Scoring Table exactly as required
    SCORING: {
        word3: 10,
        word4: 20,
        word5: 30,
        word6Plus: 50,
        completeRow: 25,
        bonusWord: 100,
        completePuzzle: 200,
        hint: -50,
        word1to2: 5 // Default for 1-2 letter abbreviations
    },
    
    // Level Generation
    LEVELS: {
        targetMainWords: { min: 5, max: 7 }, // Target 5-7 main words per crossword
        targetBonusWords: { min: 1, max: 2 },
        targetExpertWords: { min: 0, max: 1 }
    },
    
    // Limits
    CROSSWORD_MAX_SIZE: 15,
    CROSSWORD_MAX_ATTEMPTS: 50,
    
    // Storage Keys
    STORAGE_KEYS: {
        USER_PROFILE: 'mwq_user',
        COMPLETED_LEVELS: 'mwq_completed_levels',
        LEARNED_TERMS: 'mwq_learned_terms',
        SCORE: 'mwq_score',
        STREAK: 'mwq_streak',
        DAILY_HISTORY: 'mwq_daily_history_v2',
        ACHIEVEMENTS: 'mwq_achievements',
        CREDITS: 'mwq_credits',
        HIDDEN_CLUE_STATE: 'mwq_hidden_clue_state',
        HIDDEN_CLUE_PACKS: 'mwq_hidden_clue_packs'
    },

    // Hidden Clue Mode Settings
    HIDDEN_CLUE: {
        CLUE_REVEAL_COST: 0,
        STARTING_CREDITS: 500,
        DEFAULT_DIFFICULTY: 'medium'
    },

    // Demo Mode Flag: Unlock all levels for demo (set to false to re-lock)
    DEMO_UNLOCK_ALL_LEVELS: true
};

window.GAME_CONFIG = GAME_CONFIG;

window.cleanClueText = function(text) {
    if (!text || typeof text !== 'string') return text || '';
    let cleaned = text.trim();
    if (cleaned.includes('\u2014')) {
        cleaned = cleaned.split('\u2014').slice(1).join('\u2014').trim();
    } else if (cleaned.includes('\u2013')) {
        cleaned = cleaned.split('\u2013').slice(1).join('\u2013').trim();
    } else if (cleaned.includes(' - ')) {
        cleaned = cleaned.split(' - ').slice(1).join(' - ').trim();
    } else if (cleaned.includes('--')) {
        cleaned = cleaned.split('--').slice(1).join('--').trim();
    } else {
        const dashMatch = cleaned.match(/^(?:[^-–—]+)(?:[\u2014\u2013]|--|\s+-\s*|\s*-\s+)(.*)$/);
        if (dashMatch && dashMatch[1]) {
            cleaned = dashMatch[1].trim();
        }
    }
    cleaned = cleaned.replace(/^[\s\-–—:]+/, '').trim();
    if (cleaned.length > 0) {
        cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
    return cleaned;
};

