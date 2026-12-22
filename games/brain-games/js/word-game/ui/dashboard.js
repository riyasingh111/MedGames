// js/ui/dashboard.js

class DashboardUI {
    constructor() {
        this.timerInterval = null;
    }

    destroy() {
        if (window.hiddenClueUI && typeof window.hiddenClueUI.destroy === 'function') {
            window.hiddenClueUI.destroy();
        }
    }

    showDashboardModal() {
        const modal = document.getElementById('medword-dashboard-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('active');
            modal.setAttribute('aria-hidden', 'false');
        }
    }

    hideDashboardModal() {
        const modal = document.getElementById('medword-dashboard-modal');
        if (modal) {
            modal.classList.remove('active');
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
        }
    }

    setupDashboardModalListeners() {
        const modal = document.getElementById('medword-dashboard-modal');
        if (!modal || modal._hasSetupListeners) return;
        modal._hasSetupListeners = true;

        const closeBtn = document.getElementById('btn-close-dashboard-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.hideDashboardModal();
                try {
                    localStorage.setItem('mwq_mobile_play_started', 'true');
                    sessionStorage.setItem('mwq_mobile_play_started', 'true');
                } catch(e) {}
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        const playNowBtn = document.getElementById('btn-popup-play-now');
        if (playNowBtn) {
            playNowBtn.addEventListener('click', () => {
                this.hideDashboardModal();
                try {
                    localStorage.setItem('mwq_mobile_play_started', 'true');
                    sessionStorage.setItem('mwq_mobile_play_started', 'true');
                } catch(e) {}
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        const howToPlayBtn = document.getElementById('btn-popup-how-to-play');
        if (howToPlayBtn) {
            howToPlayBtn.addEventListener('click', () => {
                this.hideDashboardModal();
                if (window.modalUI && typeof window.modalUI.showHowToPlay === 'function') {
                    window.modalUI.showHowToPlay();
                }
            });
        }

        const restartBtn = document.getElementById('btn-popup-restart-game');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to restart the entire game from Level 1? All progress will be reset.')) {
                    window.restartEntireGame();
                }
            });
        }

        const lbBtn = document.getElementById('btn-popup-leaderboard');
        if (lbBtn) {
            lbBtn.addEventListener('click', () => {
                if (window.leaderboardUI && typeof window.leaderboardUI.showLeaderboard === 'function') {
                    window.leaderboardUI.showLeaderboard();
                }
            });
        }

        const popupSettingsBtn = document.getElementById('btn-popup-settings');
        if (popupSettingsBtn) {
            popupSettingsBtn.addEventListener('click', () => {
                this.hideDashboardModal();
                if (window.profileManager && typeof window.profileManager.showProfileModal === 'function') {
                    window.profileManager.showProfileModal(true);
                }
            });
        }

        // Close on backdrop click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.hideDashboardModal();
                sessionStorage.setItem('mwq_mobile_play_started', 'true');
            }
        });
    }

    render(container, params = {}) {
        const score = window.scoring ? window.scoring.getScore() : 0;
        const currentLevel = Math.floor(score / 500) + 1;

        const dailyCatInfo = window.dailyPuzzleManager
            ? window.dailyPuzzleManager.getDailyCategoryInfo()
            : { name: "Human Body", categoryTitle: "Human Body" };

        const userName = (window.app && window.app.user && window.app.user.name)
            ? window.app.user.name
            : ((window.profileManager && window.profileManager.getProfile().name) || 'DOCTOR');

        container.innerHTML = `
            <div class="max-w-6xl mx-auto w-full flex flex-col gap-6 pb-12 font-calibri pt-2">
                
                <!-- TITLE BOX: CONTAINS H1, H2, AND P TAGS WITH HOW TO PLAY BUTTON BELOW -->
                <!-- TITLE BOX: DEEP MEDICAL BLUE HERO BANNER WITH STETHOSCOPE ART AS PER SCREENSHOT -->
                <div class="hero-daily-card medword-hero-card medword-hero-card-inline">
                    <div class="medword-hero-content">
                        <div class="medword-hero-left">
                            <div class="medword-hero-title-row">
                                <div class="medword-logo-badge">
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#00E5FF" opacity="0.35"/>
                                        <path d="M3 12h4l2-4 4 8 2-4h6" stroke="#00E5FF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                </div>
                                <h1 class="medword-hero-title">
                                    MedWord <span class="medword-dash">—</span> The Medical Word Challenge
                                </h1>
                            </div>

                            <h2 class="medword-hero-subtitle">
                                Learn. Solve. Remember.
                            </h2>

                            <p class="medword-hero-desc">
                                MedWord is a medical word guessing game in which players have a series of attempts to guess a medical word, expanding clinical vocabulary through interactive crossword challenges.
                            </p>

                            <div class="medword-hero-actions">
                                <button id="btn-how-to-play" class="btn-hero-howtoplay" title="Learn how to play MedWord">
                                    <span class="btn-play-icon">▶</span> How to Play
                                </button>
                                <button id="btn-play-now" class="btn-hero-playnow" style="color: #ffffff !important;" title="Start playing now">
                                    <span class="btn-play-icon" style="color: #ffffff !important;">▶</span> Play Now
                                </button>
                                <button id="btn-restart-game" class="btn-hero-restart" title="Reset all progress and restart from Level 1">
                                    <span class="btn-restart-icon">↺</span> Restart Game
                                </button>
                                <button id="btn-settings" class="btn-hero-settings" title="Settings" aria-label="Settings">
                                    <span class="btn-play-icon">⚙</span>
                                </button>
                            </div>
                        </div>

                        <div class="medword-hero-right" aria-hidden="true">
                            <div class="medword-hero-slogan">Better Health Through Knowledge</div>
                            <div class="medword-stethoscope-art">
                                <svg width="220" height="150" viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <!-- Floating plus signs -->
                                    <path d="M190 20v14m-7-7h14" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
                                    <path d="M40 70v10m-5-5h10" stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round" opacity="0.4"/>
                                    
                                    <!-- Clipboard -->
                                    <rect x="75" y="15" width="80" height="110" rx="8" fill="#FFFFFF" opacity="0.95" filter="drop-shadow(0 6px 12px rgba(0,0,0,0.15))"/>
                                    <rect x="95" y="8" width="40" height="14" rx="4" fill="#008BCB"/>
                                    <circle cx="115" cy="15" r="3" fill="#FFFFFF"/>
                                    <rect x="88" y="36" width="54" height="6" rx="3" fill="#BAE6FD"/>
                                    <rect x="88" y="48" width="44" height="4" rx="2" fill="#E0F2FE"/>
                                    <rect x="88" y="58" width="50" height="4" rx="2" fill="#E0F2FE"/>
                                    <rect x="88" y="68" width="38" height="4" rx="2" fill="#E0F2FE"/>
                                    <rect x="88" y="78" width="48" height="4" rx="2" fill="#E0F2FE"/>
                                    
                                    <!-- Stethoscope Tubing and Chest Piece -->
                                    <path d="M50 45 C 50 110, 110 145, 175 110" stroke="#BAE6FD" stroke-width="5" stroke-linecap="round" fill="none"/>
                                    <path d="M60 40 C 60 95, 100 135, 155 115" stroke="#E0F2FE" stroke-width="3.5" stroke-linecap="round" fill="none"/>
                                    <ellipse cx="178" cy="108" rx="14" ry="14" fill="#E0F2FE" stroke="#008BCB" stroke-width="3"/>
                                    <ellipse cx="178" cy="108" rx="8" ry="8" fill="#0284C7"/>
                                    <path d="M50 45 C 45 35, 55 25, 62 25" stroke="#BAE6FD" stroke-width="4" stroke-linecap="round" fill="none"/>
                                    <path d="M60 40 C 65 30, 75 22, 80 22" stroke="#E0F2FE" stroke-width="3" stroke-linecap="round" fill="none"/>
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- EMBEDDED GAME CONTAINER (DIRECTLY BELOW TITLE BOX AS PER USER SCREENSHOT) -->
                <div id="dashboard-game-container" class="w-full flex-1"></div>

            </div>
        `;

        // Wire up popup listeners
        this.setupDashboardModalListeners();

        // Wire up How to Play button (shows the How to Play dialogue box)
        const howToPlayBtn = container.querySelector('#btn-how-to-play');
        if (howToPlayBtn) {
            howToPlayBtn.addEventListener('click', () => {
                if (window.modalUI && typeof window.modalUI.showHowToPlay === 'function') {
                    window.modalUI.showHowToPlay();
                }
            });
        }

        // Wire up Inline Play Now button
        const inlinePlayNowBtn = container.querySelector('#btn-play-now');
        if (inlinePlayNowBtn) {
            inlinePlayNowBtn.addEventListener('click', () => {
                const gameMount = document.getElementById('dashboard-game-container');
                if (gameMount) {
                    gameMount.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        }

        // Wire up Restart Game button
        const restartBtn = container.querySelector('#btn-restart-game');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to restart the entire game from Level 1? All progress will be reset.')) {
                    window.restartEntireGame();
                }
            });
        }

        // Wire up Settings button
        const settingsBtn = container.querySelector('#btn-settings');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                if (window.profileManager && typeof window.profileManager.showProfileModal === 'function') {
                    window.profileManager.showProfileModal(true);
                }
            });
        }

        // Check if on mobile view (<= 900px)
        const isMobile = window.innerWidth <= 900;
        const isPlayingOrProgressing = !!(params && (params.category || params.level || params.levelNumber || params.isReload || params.reload || params.isDaily !== undefined));
        // Mark play started and how-to-play seen so no initial popups interrupt the puzzle
        try {
            localStorage.setItem('mwq_mobile_play_started', 'true');
            sessionStorage.setItem('mwq_mobile_play_started', 'true');
            localStorage.setItem('mwq_has_shown_initial_how_to_play', 'true');
            sessionStorage.setItem('mwq_has_shown_initial_how_to_play', 'true');
            window._hasShownDesktopHowToPlay = true;
        } catch(e) {}

        // Directly mount the game into the dashboard container below the title box
        const gameMount = container.querySelector('#dashboard-game-container');
        if (gameMount && window.hiddenClueUI) {
            const isInitialCompleted = (() => {
                if (window.streakManager && typeof window.streakManager.isTodayCompleted === 'function' && window.streakManager.isTodayCompleted()) {
                    return true;
                }
                const completedDate = (window.storage && typeof window.storage.get === 'function')
                    ? window.storage.get('mwq_initial_puzzle_completed_date', null)
                    : null;
                if (completedDate && new Date(completedDate).toDateString() === new Date().toDateString()) {
                    return true;
                }
                if (window.storage && typeof window.storage.get === 'function') {
                    if (window.storage.get('mwq_initial_puzzle_completed', false)) return true;
                }
                const userId = (window.levelProgress && typeof window.levelProgress.getCurrentUserId === 'function')
                    ? window.levelProgress.getCurrentUserId()
                    : 'player_default';
                if (window.levelProgress && typeof window.levelProgress.isLevelCompleted === 'function') {
                    if (window.levelProgress.isLevelCompleted(userId, 'Basic Body Parts', 1) ||
                        window.levelProgress.isLevelCompleted(userId, null, 1)) {
                        return true;
                    }
                }
                return false;
            })();

            const savedSession = (window.storage && typeof window.storage.get === 'function')
                ? window.storage.get('mwq_current_active_session', null)
                : null;

            let gameParams;
            if (params && (params.level !== undefined || params.levelNumber !== undefined || params.category || params.isDaily !== undefined)) {
                let targetLvl = params.level !== undefined ? parseInt(params.level, 10) : (params.levelNumber !== undefined ? parseInt(params.levelNumber, 10) : null);
                let targetCat = params.category;
                if (targetLvl && !targetCat && window.dataLoader) {
                    const lObj = window.dataLoader.getLevel(targetLvl);
                    if (lObj) targetCat = lObj.theme;
                }
                gameParams = {
                    ...params,
                    level: targetLvl || 1,
                    levelNumber: targetLvl || 1,
                    category: targetCat || params.category || `Level ${targetLvl || 1}`,
                    isReload: params.isReload !== undefined ? params.isReload : true
                };
            } else if (!isInitialCompleted) {
                // MANDATORY FIRST PUZZLE: Strictly Level 1: Basic Body Parts
                const firstLevelObj = (window.dataLoader && typeof window.dataLoader.getLevel === 'function')
                    ? window.dataLoader.getLevel(1)
                    : null;
                const firstTheme = firstLevelObj ? (firstLevelObj.theme || 'Basic Body Parts') : 'Basic Body Parts';
                gameParams = {
                    category: firstTheme,
                    level: 1,
                    levelNumber: 1,
                    isDaily: false,
                    isReload: true
                };
            } else {
                // Sequential level progression: Next uncompleted level
                const orderedTarget = (window.app && typeof window.app.getNextOrderedTarget === 'function')
                    ? window.app.getNextOrderedTarget()
                    : (window.levelProgress && typeof window.levelProgress.getNextOrderedTarget === 'function')
                        ? window.levelProgress.getNextOrderedTarget()
                        : null;

                if (orderedTarget && orderedTarget.isGameComplete) {
                    if (window.hiddenClueUI && typeof window.hiddenClueUI.renderGameCompleteView === 'function') {
                        window.hiddenClueUI.renderGameCompleteView(gameMount);
                        return;
                    }
                }

                if (orderedTarget && orderedTarget.level) {
                    gameParams = {
                        category: orderedTarget.category || orderedTarget.theme || `Level ${orderedTarget.level}`,
                        level: orderedTarget.level,
                        levelNumber: orderedTarget.level,
                        isDaily: false,
                        isReload: true
                    };
                } else if (savedSession && savedSession.category) {
                    gameParams = {
                        category: savedSession.category,
                        level: savedSession.levelNumber || 1,
                        levelNumber: savedSession.levelNumber || 1,
                        isDaily: false,
                        isReload: true
                    };
                } else {
                    gameParams = {
                        category: 'Basic Body Parts',
                        level: 1,
                        levelNumber: 1,
                        isDaily: false,
                        isReload: true
                    };
                }
            }

            window.hiddenClueUI.render(gameMount, gameParams);
        }
    }
}

window.dashboardUI = new DashboardUI();

