// js/brain-games/medical-word-game.js  (application entry point of the Medical Word Game)

/**
 * Removes only this game's keys (prefix "mwq_") from localStorage and sessionStorage.
 * The game runs on the shared medindia.net origin, so it must never call
 * localStorage.clear() / sessionStorage.clear(), which would delete other pages' data.
 */
window.clearMedicalGameStorage = function () {
    ['localStorage', 'sessionStorage'].forEach(function (name) {
        try {
            const store = window[name];
            if (!store) return;
            const keys = [];
            for (let i = 0; i < store.length; i++) {
                const key = store.key(i);
                if (key && key.indexOf('mwq_') === 0) keys.push(key);
            }
            keys.forEach(function (key) { store.removeItem(key); });
        } catch (e) { /* storage may be unavailable (private mode) */ }
    });
};

class App {
    constructor() {
        this.container = document.getElementById('main-content');
        this.userProfile = document.getElementById('user-profile');
        this.currentView = null;

        // User config
        this.user = {
            name: "Player"
        };
    }

    async init() {
        const isRunningTests = !!document.getElementById('results');

        // Check for version update or reset request to restart the entire game cleanly
        const CURRENT_VERSION = '20260930_v63_level1_level3_separation';
        const urlParams = (typeof window !== 'undefined' && window.location && window.location.search) 
            ? new URLSearchParams(window.location.search) 
            : null;
        const forceReset = urlParams && (urlParams.has('reset') || urlParams.has('restart'));

        if (window.storage && (forceReset || window.storage.get('app_version') !== CURRENT_VERSION)) {
            console.log('Restarting entire game: clearing all progress and starting fresh from Level 1...');
            window.storage.reset();
            window.clearMedicalGameStorage();
            window.storage.set('app_version', CURRENT_VERSION);
            // storage.reset() also removed the schema stamp; restore it so the next page load
            // does not trigger a second reset (which would wipe the saved profile).
            if (window.storage.version) {
                try { localStorage.setItem('mwq_schema_version', window.storage.version); } catch (e) {}
            }
            if (forceReset && window.location && window.history && window.history.replaceState) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }

        // Initialize Profile Manager
        if (window.profileManager) {
            window.profileManager.init();
            const p = window.profileManager.getProfile();
            this.user.name = p.name;
        }

        // Initialize Data
        const success = await window.dataLoader.init();
        if (!success) return; // Error handled inside data-loader

        // Ensure loading screens are hidden once data is ready
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.style.display = 'none';
        }
        const bootLoader = document.getElementById('mwg-boot-loader');
        if (bootLoader) {
            bootLoader.remove();
        }

        // Initialize User UI
        this.updateUserUI();

        // Listen to score, credits, and profile events
        document.addEventListener('scoreUpdated', () => this.updateUserUI());
        document.addEventListener('creditsUpdated', () => this.updateUserUI());
        document.addEventListener('profileUpdated', () => this.updateUserUI());

        // Setup double-tap on right-side logo
        this.setupLogoDoubleTapListener();

        // Setup interactive floating mascot companion
        this.setupMascotCompanion();

        // Setup top header navigation settings button
        this.setupHeaderSettingsListener();

        // Directly navigate to gameplay first without interrupting landing modal or name prompt
        this.navigateToStart();
    }

    setupHeaderSettingsListener() {
        const headerSettingsBtn = document.getElementById('mg-header-settings-btn');
        if (headerSettingsBtn && !headerSettingsBtn._appWired) {
            headerSettingsBtn._appWired = true;
            headerSettingsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (window.profileManager && typeof window.profileManager.showProfileModal === 'function') {
                    window.profileManager.showProfileModal(true);
                }
            });
        }
    }

    /**
     * Decides which screen a Brain Games page opens first. Every public page
     * (/MedGames/brain-games/*.htm) loads this same app and sets <body data-start-mode="...">:
     *   word-game  -> dashboard (hidden-clue quest, sequential levels)   [default]
     *   puzzle     -> word scramble puzzle
     *   crossword  -> crossword puzzle
     *   daily      -> today's daily puzzle
     */
    getStartRoute() {
        const mode = (document.body && document.body.dataset && document.body.dataset.startMode) || 'word-game';
        const target = this.getNextOrderedTarget() || {};
        const levelParams = {
            category: target.category,
            level: target.level,
            levelNumber: target.level,
            isDaily: false
        };

        switch (mode) {
            case 'crossword':
                return { view: 'crossword', params: levelParams };
            case 'puzzle':
                return { view: 'scramble', params: levelParams };
            case 'daily':
                return { view: 'dashboard', params: { isDaily: true } };
            default:
                return { view: 'dashboard', params: {} };
        }
    }

    navigateToStart() {
        const route = this.getStartRoute();
        this.navigate(route.view, route.params);
    }

    setupLogoDoubleTapListener() {
        let lastTouchTime = 0;

        const isLogoElement = (target) => {
            if (!target) return null;
            return target.closest('#nav-logo-btn') ||
                target.closest('#crossword-logo-btn') ||
                target.closest('.medquest-logo') ||
                (target.textContent && target.textContent.trim() === 'MedQuest' ? target : null);
        };

        // Desktop Double Click
        document.addEventListener('dblclick', (e) => {
            if (isLogoElement(e.target)) {
                e.preventDefault();
                e.stopPropagation();
                this.showAllCategoriesProgress();
            }
        });

        // Touch / Mobile Double Tap (< 350ms between taps)
        document.addEventListener('touchend', (e) => {
            if (isLogoElement(e.target)) {
                const currentTime = new Date().getTime();
                const tapLength = currentTime - lastTouchTime;
                if (tapLength > 0 && tapLength < 350) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.showAllCategoriesProgress();
                }
                lastTouchTime = currentTime;
            }
        });
    }

    showAllCategoriesProgress() {
        const categories = (window.dataLoader && window.dataLoader.getAllCategories)
            ? window.dataLoader.getAllCategories()
            : [];
        const completedLevels = (window.storage && window.storage.get)
            ? window.storage.get(window.GAME_CONFIG?.STORAGE_KEYS?.COMPLETED_LEVELS || 'mwq_completed_levels', {}) || {}
            : {};
        const score = window.scoring ? window.scoring.getScore() : 0;
        const streakInfo = window.streakManager ? window.streakManager.getStreakInfo() : { current: 0 };

        let report = ` MEDQUEST - ALL CATEGORIES PROGRESS REPORT \n`;
        report += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        report += ` User: ${this.user.name}\n`;
        report += ` Total Score: ${score.toLocaleString()} XP | 🔥 Streak: ${streakInfo.current} Days\n`;
        report += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

        let totalCompletedAcrossAll = 0;
        let totalLevelsAcrossAll = 0;

        categories.forEach((cat, index) => {
            const maxLevels = 10;
            let catCompletedCount = 0;
            let levelsDetail = [];

            for (let i = 1; i <= maxLevels; i++) {
                totalLevelsAcrossAll++;
                const isCrossword = !!completedLevels[`${cat}_${i}_crossword`];
                const isHiddenClue = !!completedLevels[`${cat}_${i}_hidden_clue`];
                const isScramble = !!completedLevels[`${cat}_${i}_scramble`];
                const isGeneric = !!completedLevels[`${cat}_${i}`];

                const isCompleted = isCrossword || isHiddenClue || isScramble || isGeneric;
                const prevCompleted = i === 1 || !!completedLevels[`${cat}_${i - 1}_crossword`] || !!completedLevels[`${cat}_${i - 1}_hidden_clue`] || !!completedLevels[`${cat}_${i - 1}_scramble`] || !!completedLevels[`${cat}_${i - 1}`];
                const isLocked = i > 1 && !prevCompleted;

                let statusStr = "";
                if (isCompleted) {
                    catCompletedCount++;
                    totalCompletedAcrossAll++;
                    let modes = [];
                    if (isCrossword) modes.push("Crossword");
                    if (isHiddenClue) modes.push("Hidden Clue");
                    if (isScramble) modes.push("Scramble");
                    const modeText = modes.length > 0 ? ` (${modes.join(', ')})` : '';
                    statusStr = `  • Level ${i}: ✅ Completed${modeText}`;
                } else if (!isLocked) {
                    statusStr = `  • Level ${i}: 🔓 Unlocked (Current)`;
                } else {
                    statusStr = `  • Level ${i}: 🔒 Locked`;
                }
                levelsDetail.push(statusStr);
            }

            const pct = Math.round((catCompletedCount / maxLevels) * 100);
            report += `📁 [${index + 1}/${categories.length}] ${cat.toUpperCase()} (${catCompletedCount}/${maxLevels} Completed - ${pct}%)\n`;
            report += levelsDetail.join('\n') + `\n\n`;
        });

        const overallPct = totalLevelsAcrossAll > 0 ? Math.round((totalCompletedAcrossAll / totalLevelsAcrossAll) * 100) : 0;
        report += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        report += `🏆 Overall Journey: ${totalCompletedAcrossAll}/${totalLevelsAcrossAll} Levels Completed (${overallPct}%)\n`;

        // Native Alert
        alert(report);
    }

    updateUserUI() {
        const score = window.scoring ? window.scoring.getScore() : 0;
        const userLevel = Math.floor(score / 500) + 1;
        const credits = window.creditsManager ? window.creditsManager.getCredits() : 500;

        const levelEl = document.getElementById('nav-user-level');
        const xpEl = document.getElementById('nav-user-xp');
        const coinsEl = document.getElementById('nav-user-coins');
        const creditsEl = document.getElementById('nav-user-credits');

        if (levelEl) levelEl.textContent = `Lvl ${userLevel}`;
        if (xpEl) xpEl.textContent = `${score}`;
        if (creditsEl) creditsEl.textContent = `${credits}`;

        // Mock coins based on score for now (10% of score)
        if (coinsEl) coinsEl.textContent = Math.floor(score * 0.1);

        // Sync profile data and avatar in navigation and dashboard
        if (window.profileManager) {
            const profile = window.profileManager.getProfile();
            this.user.name = profile.name;
            window.profileManager.renderHeaderProfile();
        }
    }

    setupMascotCompanion() {
        const mascotBtn = document.getElementById('mascot-avatar-btn');
        const speechBubble = document.getElementById('mascot-speech-bubble');
        const speechText = document.getElementById('mascot-speech-text');
        if (!mascotBtn) return;

        const clinicalTips = [
            "Tip: Master the 14 categories to build diagnosis confidence!",
            "Did you know? The Nephron filters about 180 liters of fluid daily!",
            "Keep up your daily streak for bonus XP!",
            "Tip: Watch the clues streaming in the hint rain when you need diagnostic assistance!",
            "Daily Puzzles feature specialized clinical categories!",
            "Great focus! Clinical precision builds medical intuition."
        ];

        mascotBtn.addEventListener('click', () => {
            const randomTip = clinicalTips[Math.floor(Math.random() * clinicalTips.length)];
            if (speechText) speechText.textContent = randomTip;
            if (speechBubble) {
                speechBubble.classList.remove('hidden');
                speechBubble.style.opacity = '1';
                speechBubble.style.transform = 'scale(1)';
                this.setMascotState('happy');
                setTimeout(() => {
                    speechBubble.style.opacity = '0';
                    speechBubble.style.transform = 'scale(0.95)';
                    setTimeout(() => speechBubble.classList.add('hidden'), 300);
                    this.setMascotState('idle');
                }, 3500);
            }
        });
    }

    setMascotState(state) {
        // Valid 4 states per master prompt: 'idle', 'happy', 'thinking', 'excited'
        const validStates = ['idle', 'happy', 'thinking', 'excited'];
        const targetState = validStates.includes(state) ? state : 'idle';

        const useEl = document.getElementById('hud-mascot-use');
        if (useEl) {
            useEl.setAttribute('href', `#mascot-${targetState}`);
        }

        const avatarBtn = document.getElementById('mascot-avatar-btn');
        if (avatarBtn) {
            avatarBtn.className = avatarBtn.className.replace(/\bmood-\w+/g, '').trim();
            avatarBtn.classList.add(`mood-${targetState}`);
        }

        const dashboardUse = document.querySelector('.scramble-card #dashboard-mascot-use, #main-content #dashboard-mascot-use');
        if (dashboardUse) {
            dashboardUse.setAttribute('href', `#mascot-${targetState}`);
        }

        if (window.doctorCompanion && typeof window.doctorCompanion.setState === 'function') {
            const mappedState = (targetState === 'happy' ? 'success' : (targetState === 'excited' ? 'levelComplete' : targetState));
            window.doctorCompanion.setState(mappedState);
        }
    }

    /**
     * Sequential Level Target Selection:
     * Plays Level 1 across all categories starting from Category of the Day,
     * then Level 2 across all categories, then Level 3, then Level 4.
     */
    getNextOrderedTarget() {
        if (window.levelProgress && typeof window.levelProgress.getNextOrderedTarget === 'function') {
            const userId = window.levelProgress.getCurrentUserId();
            return window.levelProgress.getNextOrderedTarget(userId);
        }
        return { category: 'Basic Body Parts', level: 1, levelNumber: 1 };
    }

    getRandomNextLevelTarget(excludeCategory = null) {
        return this.getNextOrderedTarget();
    }

    getNextLevelTarget(currentCategory, currentLevelNumber) {
        const target = this.getNextOrderedTarget();
        return {
            category: target.category || currentCategory || 'Human Body',
            level: target.level || 1,
            isGameComplete: !!target.isGameComplete,
            isCategoryComplete: !!target.isCategoryComplete
        };
    }

    navigate(viewId, params = {}) {
        // Reset scroll position
        window.scrollTo(0, 0);

        // Hide all screens safely
        const screens = document.querySelectorAll('.screen');
        screens.forEach(s => {
            s.classList.remove('active');
            s.style.display = 'none'; // Force hide over tailwind utilities
        });

        // Cleanup previous view if needed
        if (this.currentView && typeof this.currentView.destroy === 'function') {
            this.currentView.destroy();
        }

        // Gameplay is directly embedded in Dashboard below the Title Box
        if (viewId === 'hidden-clue') {
            viewId = 'dashboard';
        }

        let nextScreen;
        switch (viewId) {
            case 'dashboard':
                if (!document.getElementById('dashboard-screen')) {
                    this.container.insertAdjacentHTML('beforeend', '<div id="dashboard-screen" class="screen"></div>');
                }
                nextScreen = document.getElementById('dashboard-screen');
                this.currentView = window.dashboardUI;
                break;
            case 'level-select':
                if (!document.getElementById('level-select-screen')) {
                    this.container.insertAdjacentHTML('beforeend', '<div id="level-select-screen" class="screen"></div>');
                }
                nextScreen = document.getElementById('level-select-screen');
                this.currentView = window.levelScreenUI;
                break;
            case 'hidden-clue':
                if (!document.getElementById('hidden-clue-screen')) {
                    this.container.insertAdjacentHTML('beforeend', '<div id="hidden-clue-screen" class="screen"></div>');
                }
                nextScreen = document.getElementById('hidden-clue-screen');
                this.currentView = window.hiddenClueUI;
                break;
            case 'crossword':
            case 'word-puzzle':
                if (!document.getElementById('crossword-screen')) {
                    this.container.insertAdjacentHTML('beforeend', '<div id="crossword-screen" class="screen"></div>');
                }
                nextScreen = document.getElementById('crossword-screen');
                this.currentView = window.crosswordUI;
                break;
            case 'scramble':
                if (!document.getElementById('scramble-screen')) {
                    this.container.insertAdjacentHTML('beforeend', '<div id="scramble-screen" class="screen"></div>');
                }
                nextScreen = document.getElementById('scramble-screen');
                this.currentView = window.scrambleUI;
                break;
            case 'achievements':
                if (!document.getElementById('achievements-screen')) {
                    this.container.insertAdjacentHTML('beforeend', '<div id="achievements-screen" class="screen"></div>');
                }
                nextScreen = document.getElementById('achievements-screen');
                this.currentView = window.achievementsUI;
                break;
        }

        if (nextScreen && this.currentView) {
            nextScreen.style.display = ''; // Clear inline hide
            nextScreen.classList.add('active');

            // Handle active nav link highlights
            const dashBtn = document.getElementById('nav-btn-dashboard');
            const achBtn = document.getElementById('nav-btn-achievements');
            if (dashBtn && achBtn) {
                if (viewId === 'dashboard') {
                    dashBtn.className = 'px-5 py-2 rounded-xl text-sm font-bold text-white bg-white/10 border border-white/40 shadow-xs transition-all';
                    achBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors';
                } else if (viewId === 'achievements') {
                    achBtn.className = 'px-5 py-2 rounded-xl text-sm font-bold text-white bg-white/10 border border-white/40 shadow-xs transition-all';
                    dashBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors';
                } else {
                    dashBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors';
                    achBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors';
                }
            }

            // Handle HUD visibility
            const hud = document.getElementById('game-hud');
            const mainContent = document.getElementById('main-content');
            const bg = document.getElementById('animated-bg');

            const isGameplay = (viewId === 'hidden-clue' || viewId === 'crossword' || viewId === 'scramble');

            if (isGameplay) {
                document.body.classList.add('gameplay-active');
                if (hud) hud.style.display = 'none';
                if (bg) bg.style.display = 'none'; // Hide bg particles during gameplay
                if (mainContent) {
                    mainContent.classList.remove('p-4', 'md:p-8', 'max-w-6xl');
                    mainContent.classList.add('p-0', 'w-full', 'max-w-none');
                }
            } else {
                document.body.classList.remove('gameplay-active');
                if (hud) hud.style.display = 'none';
                if (bg) bg.style.display = 'block';
                if (mainContent) {
                    mainContent.classList.add('p-4', 'md:p-8', 'max-w-6xl');
                    mainContent.classList.remove('p-0', 'w-full', 'max-w-none');
                }
            }

            this.currentView.render(nextScreen, params);
        }
    }
}

window.app = new App();

window.restartEntireGame = function() {
    if (window.scoring && typeof window.scoring.resetScore === 'function') {
        window.scoring.resetScore();
    }
    if (window.storage && typeof window.storage.reset === 'function') {
        window.storage.reset();
    }
    window.clearMedicalGameStorage();
    window.location.href = window.location.pathname + '?reset=' + Date.now();
};

// Bootstrap
document.addEventListener('DOMContentLoaded', () => {
    window.app.init();
});
