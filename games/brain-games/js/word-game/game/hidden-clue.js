// js/game/hidden-clue.js

class HiddenClueUI {
    constructor() {
        this.puzzleData = null;
        this.words = []; // Array of structured word objects
        this.grid = []; // 2D array of target letters
        this.gridSize = 10;
        this.cellInputs = []; // 2D array of input elements
        this.cellElements = []; // 2D array of cell wrapper elements
        
        // Active selection
        this.activeWordId = null;
        this.activeDirection = 'horizontal'; // 'horizontal' (across) or 'vertical' (down)
        this.activeCell = { x: 0, y: 0 };
        
        // Economy & Tracking
        this.cluesRevealedCount = 0;
        this.scoreAdded = 0;
        this.isProcessingReveal = false;
        
        // Timer & State
        this.timerInterval = null;
        this.elapsedSeconds = 0;
        this.isCompleted = false;
        this._autoAdvanceTimer = null;
        this._hintRainContainer = null;
        this._visibilityChangeHandler = null;

        // Word Reveal Feature (Strictly 1 reveal per level)
        this.revealUsed = false;

        // Mobile Hint Lifelines (Strictly 5 Chances per Level)
        this.hintLifelines = 5;
        this.maxHintLifelines = 5;

        // Butterfly Bonus Collection System (5 Butterflies = +500 XP)
        this.butterflyCount = 0;
        this.levelButterfly = null;

        // Drag / Connect State
        this.isSwiping = false;
        this.selectedNodes = [];
        this.currentConnectedWord = "";
        this.svgEl = null;
        this.cachedWordLetters = null;
        this.cachedLevelWheelLetters = null;
        this.currentHoveredNode = null;
        
        // Bindings
        this._handleScoreUpdate = this._handleScoreUpdate.bind(this);
        this._handlePointerMove = this.handlePointerMove.bind(this);
        this._handlePointerUp = this.handlePointerUp.bind(this);
    }

    destroy() {
        if (this._autoAdvanceTimer) {
            clearTimeout(this._autoAdvanceTimer);
            this._autoAdvanceTimer = null;
        }
        this.destroyHintRain();

        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        if (typeof document !== 'undefined' && document.removeEventListener) {
            document.removeEventListener('pointerup', this._handlePointerUp);
            document.removeEventListener('pointercancel', this._handlePointerUp);
            document.removeEventListener('scoreUpdated', this._handleScoreUpdate);
        }
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('scoreUpdated', this._handleScoreUpdate);
        }
        if (this._resizeHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('resize', this._resizeHandler);
            this._resizeHandler = null;
        }
        const topNavMobileEndGameBtn = document.getElementById('nav-btn-mobile-end-game');
        if (topNavMobileEndGameBtn) {
            topNavMobileEndGameBtn.onclick = null;
        }
        const existingCatModal = document.getElementById('hc-change-cat-modal');
        if (existingCatModal) existingCatModal.remove();
        const existingFab = document.getElementById('hc-mobile-hint-fab');
        if (existingFab) existingFab.remove();
        const existingMobileModal = document.getElementById('hc-mobile-hints-modal');
        if (existingMobileModal) existingMobileModal.remove();
        const existingBfFab = document.getElementById('hc-mobile-butterfly-fab');
        if (existingBfFab) existingBfFab.remove();
        const existingBfModal = document.getElementById('hc-butterfly-modal');
        if (existingBfModal) existingBfModal.remove();
        const existing = document.getElementById('hc-modal-container');
        if (existing) existing.remove();
        if (this.container) {
            this.container.innerHTML = '';
        }
        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.remove('hc-game-active');
        }
    }

    render(container, params = {}) {
        this.destroy(); // Clear any ongoing timer/state
        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.add('hc-game-active');
            // On phones the letter wheel started behind the two round buttons at the bottom: bring it above them.
            const showWheelOnPhone = () => {
                const wheel = document.querySelector('.hc-wheel-container');
                if (!wheel || window.innerWidth > 767 || window.scrollY > 40) return;
                const over = wheel.getBoundingClientRect().bottom - (window.innerHeight - 82);
                if (over > 0) window.scrollBy(0, Math.ceil(over));
            };
            setTimeout(showWheelOnPhone, 350);
        }
        this.container = container;
        this.scoredWordIds = new Set();
        this.scoredRowIndices = new Set();
        this.puzzleCompletionAwarded = false;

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
            return false;
        })();

        if (params.packId) {
            this.isDaily = false;
        } else if (params.category) {
            this.isDaily = !!params.isDaily;
        } else if (!isInitialCompleted) {
            this.isDaily = false;
        } else {
            this.isDaily = !!params.isDaily;
        }
        const isReload = !!params.isReload || !!params.reload || (!params.category && !isInitialCompleted);

        // Clear stale saved state on reload to start fresh
        if (isReload && window.storage && typeof window.storage.remove === 'function') {
            window.storage.remove(window.GAME_CONFIG.STORAGE_KEYS.HIDDEN_CLUE_STATE);
        }

        if (this.isDaily) {
            this.puzzleData = window.hiddenClueData.getDailyPuzzle({ reload: isReload });
            if (this.puzzleData) {
                this.category = this.puzzleData.category;
                this.levelNumber = this.puzzleData.levelNumber || this.puzzleData.dayNumber || 1;
            }
        } else {
            const userId = (window.levelProgress && typeof window.levelProgress.getCurrentUserId === 'function')
                ? window.levelProgress.getCurrentUserId()
                : 'player_default';

            let targetLevel = params.level ? parseInt(params.level, 10) : (params.levelNumber ? parseInt(params.levelNumber, 10) : null);

            // If no specific level was requested, determine next sequential uncompleted level
            if (!targetLevel) {
                const nextTarget = (window.levelProgress && typeof window.levelProgress.getNextOrderedTarget === 'function')
                    ? window.levelProgress.getNextOrderedTarget(userId)
                    : null;

                if (nextTarget && nextTarget.isGameComplete) {
                    this.renderGameCompleteView(container);
                    return;
                }
                if (nextTarget && nextTarget.level) {
                    targetLevel = nextTarget.level;
                } else {
                    targetLevel = 1;
                }
            } else {
                const totalLevels = (window.dataLoader && typeof window.dataLoader.getAllLevels === 'function')
                    ? window.dataLoader.getAllLevels().length
                    : 16;
                if (targetLevel > totalLevels) {
                    this.renderGameCompleteView(container);
                    return;
                }
            }

            this.levelNumber = targetLevel;
            const lvlObj = window.dataLoader ? window.dataLoader.getLevel(this.levelNumber) : null;
            if (lvlObj) {
                this.category = lvlObj.theme || `Level ${this.levelNumber}`;
            } else if (params.category) {
                this.category = params.category;
            } else {
                this.category = `Level ${this.levelNumber}`;
            }

            const packId = params.packId || null;
            if (packId) {
                const pack = window.hiddenClueData.getPackById(packId);
                this.puzzleData = window.hiddenClueData.buildPuzzleFromPack(pack);
            } else {
                this.puzzleData = window.hiddenClueData.getPuzzleForLevel(this.category, this.levelNumber, { reload: isReload });
            }
        }

        if (!this.puzzleData || !this.puzzleData.words || this.puzzleData.words.length === 0) {
            container.innerHTML = `
                <div class="p-8 text-center bg-surface rounded-2xl border border-surface-variant">
                    <h2 class="text-2xl font-bold text-error mb-4">Error Loading Puzzle</h2>
                    <p class="text-on-surface-variant mb-6">Could not load the requested Hidden Clue puzzle.</p>
                    <button class="btn btn-primary" onclick="window.app.navigate('dashboard')">Back to Dashboard</button>
                </div>
            `;
            return;
        }

        this.puzzleData.category = this.category;
        this.puzzleData.levelNumber = this.levelNumber;

        // Persist the current active session so refreshing or reopening preserves the exact same category and difficulty
        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set('mwq_current_active_session', {
                category: this.category,
                levelNumber: this.levelNumber,
                isDaily: this.isDaily
            });
        }

        this.grid = this.puzzleData.grid;
        this.gridSize = this.grid.length;
        this.words = this.puzzleData.words.map(w => {
            const rawAns = (w.answer || w.normalizedTerm || '').toUpperCase().trim();
            const cleanNorm = rawAns.replace(/[\s-]/g, '');
            let matchedTerm = null;
            if (window.dataLoader && window.dataLoader.terms) {
                matchedTerm = window.dataLoader.terms.find(t => {
                    const tNorm = (t.normalizedTerm || '').toUpperCase();
                    const tDisp = (t.displayTerm || '').toUpperCase().trim();
                    return tNorm === cleanNorm || tDisp === rawAns || tNorm === rawAns;
                });
            }
            return {
                ...w,
                displayTerm: (matchedTerm ? matchedTerm.displayTerm : null) || w.displayTerm || w.answer || w.normalizedTerm,
                medindiaUrl: (matchedTerm && matchedTerm.medindiaUrl) || w.medindiaUrl || `https://www.medindia.net/glossary/${cleanNorm.toLowerCase()}.htm`,
                category: (matchedTerm ? matchedTerm.category : null) || w.category || this.category,
                clueRevealed: false,
                isSolved: false
            };
        });

        // Sort words in reading order: top-to-bottom (row), left-to-right (col), horizontal before vertical
        this.words.sort((a, b) => {
            if (a.row !== b.row) return a.row - b.row;
            if (a.col !== b.col) return a.col - b.col;
            return a.direction === 'horizontal' ? -1 : 1;
        });

        // Assign clean standard 1-based sequential numbers (shared start cells share number)
        let currentNumber = 1;
        const cellNumberMap = new Map();
        this.words.forEach((w) => {
            const cellKey = `${w.row},${w.col}`;
            if (cellNumberMap.has(cellKey)) {
                w.wordNumber = cellNumberMap.get(cellKey);
            } else {
                w.wordNumber = currentNumber;
                cellNumberMap.set(cellKey, currentNumber);
                currentNumber++;
            }
        });

        this.cluesRevealedCount = 0;
        this.scoreAdded = 0;
        this.elapsedSeconds = 0;
        this.isCompleted = false;
        this.cachedWordLetters = null;
        this.cachedLevelWheelLetters = null;
        this.bonusWordsFound = new Set();
        this.hintLifelines = 5; // Reset 5 hint lifelines for this level
        this.revealUsed = false; // Reset 1 reveal allowed for this level
        this.starterLetters = (this.puzzleData && Array.isArray(this.puzzleData.starterLetters)) ? [...this.puzzleData.starterLetters] : [];
        this.initLevelButterfly(); // Butterfly caught in grid cell

        // Check for saved in-progress state
        this._loadSavedState();

        // Always load from 1 (the first puzzle word in the grid) till the end (first unsolved word)
        const firstUnsolved = this.words.find(w => !w.isSolved) || this.words[0];
        this.activeWordId = firstUnsolved ? firstUnsolved.id : (this.words[0] ? this.words[0].id : null);
        this.activeDirection = firstUnsolved ? firstUnsolved.direction : (this.words[0] ? this.words[0].direction : 'horizontal');

        this.buildUI(container);
        this.renderGrid();
        this.renderWheel();
        this.initHintRain();
        this.startTimer();
    }

    buildUI(container) {
        const solvedCount = this.words.filter(w => w.isSolved).length;
        const totalWords = this.words.length;
        const progressPct = totalWords > 0 ? Math.round((solvedCount / totalWords) * 100) : 0;
        const currentXP = window.scoring ? window.scoring.getScore() : 0;

        const initialHintWord = this.words.find(w => !w.isSolved) || this.words[0];
        let initialClue = initialHintWord ? (initialHintWord.clue || initialHintWord.definition || '') : '';
        if (typeof window.cleanClueText === 'function') initialClue = window.cleanClueText(initialClue);
        const initDashMatch = initialClue.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
        if (initDashMatch && initDashMatch[1] && initDashMatch[1].trim().length > 3) initialClue = initDashMatch[1].trim();
        if (initialClue) initialClue = initialClue.charAt(0).toUpperCase() + initialClue.slice(1);
        if (!initialClue) initialClue = 'Clinical medical diagnostic terminology clue.';
        const initialDir = initialHintWord && initialHintWord.direction === 'vertical' ? 'DOWN' : 'ACROSS';
        const initialLen = initialHintWord ? `${initialHintWord.answer ? initialHintWord.answer.length : (initialHintWord.length || 5)} Letters` : '5 Letters';

        const rawDate = (window.dailyPuzzleManager && typeof window.dailyPuzzleManager.getFormattedDate === 'function')
            ? window.dailyPuzzleManager.getFormattedDate()
            : '';
        const formattedDayDate = rawDate
            ? rawDate
            : (() => {
                const d = new Date();
                const dayNum = String(d.getDate()).padStart(2, '0');
                const monthNum = String(d.getMonth() + 1).padStart(2, '0');
                const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
                return `${dayName} ${dayNum}/${monthNum}`;
            })();

        const totalLetterCount = (this.cachedLevelWheelLetters?.letters || []).length || 15;

        container.innerHTML = `
            <div class="hidden-clue-container font-body">
                <div class="hc-unified-card">
                    <!-- Header HUD: Single Unified Line as per Screenshot -->
                    <header class="hc-header-unified">
                        <div class="hc-header-badges-left">
                            <span class="hc-badge-date">${formattedDayDate}</span>
                            <span class="hc-badge-level">LEVEL ${this.levelNumber || 1}</span>
                            <button type="button" id="hc-desktop-butterfly-badge" class="hc-badge-butterfly" title="Butterflies Collected (${this.butterflyCount || 0}/5) - Click to view Sanctuary">
                                <span id="hc-desktop-butterfly-text">${this.butterflyCount || 0}/5</span>
                            </button>
                            <button type="button" id="hc-settings-btn" class="hc-badge-settings" title="Settings" aria-label="Settings">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block; vertical-align:middle;">
                                    <circle cx="12" cy="12" r="3"></circle>
                                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                                </svg>
                            </button>
                            <button type="button" id="hc-dashboard-info-btn" class="hc-badge-info" title="MedWord Dashboard &amp; Info">
                                Info
                            </button>
                        </div>

                        <div class="hc-header-title-center">
                            <span class="hc-title-decor-line" aria-hidden="true"></span>
                            <h2 class="hc-header-title-text">${(this.category || this.puzzleData.category || 'Human Body').toUpperCase()}</h2>
                            <span class="hc-title-decor-line" aria-hidden="true"></span>
                        </div>

                        <div class="hc-header-stats-right">
                            <div class="hc-solved-count-group">
                                <span id="hc-progress-text" class="hc-solved-count-text">${solvedCount} / ${totalWords} Words Solved</span>
                                <div class="hc-progress-mini-track">
                                    <div id="hc-progress-bar" class="hc-progress-mini-fill" style="width: ${progressPct}%"></div>
                                </div>
                            </div>

                            <div class="hc-timer-display" title="Elapsed Time">
                                <span id="hc-timer">00:00</span>
                            </div>

                            <div id="hc-xp-chip" class="hc-xp-badge-unified" title="Your Total XP">
                                <span class="hc-xp-text">XP</span>
                                <span id="hc-xp-val" class="hc-xp-number">${currentXP}</span>
                            </div>

                            <button id="btn-hc-mobile-end-game" class="mobile-nav-end-game" title="End Game & Check Badge Progress">
                                End Game
                            </button>
                        </div>
                    </header>

                    <!-- 2-Column Game Grid Layout: Desktop Left Column (Grid + Suggestion Box), Right Column (Clues + 12s Rain Flow) -->
                    <div class="hc-game-grid-layout">
                        <!-- Left Column: Grid Pane on top, Suggestion Box directly below (Strictly Aligned) -->
                        <div class="hc-left-col">
                            <!-- 1. Grid Pane with Subtle Medical Watermark Background -->
                            <div class="hc-grid-pane">
                                <div class="hc-grid-bg-decor top-left" aria-hidden="true"></div>
                                <div class="hc-grid-bg-decor bottom-right" aria-hidden="true"></div>
                                <div id="hc-grid-board" class="hc-grid-board">
                                    <!-- Populated dynamically by renderGrid() -->
                                </div>
                            </div>

                            <!-- 2. Suggested Letters Card (Directly Below Grid, Strictly Aligned to Grid Box Size) -->
                            <div id="hc-wheel-wrapper" class="hc-suggestion-box">
                                <div class="hc-suggestion-header">
                                    <div class="hc-suggestion-title-group">
                                        <span class="hc-suggestion-icon" aria-hidden="true">🔤</span>
                                        <span class="hc-suggestion-title">SUGGESTED LETTERS</span>
                                    </div>
                                    <div id="hc-bonus-chip" class="hc-bonus-chip" title="Hidden Bonus Words Discovered">
                                        <span>★ Bonus:</span>
                                        <span id="hc-bonus-count">${this.bonusWordsFound ? this.bonusWordsFound.size : 0}</span>
                                    </div>
                                </div>

                                <div class="hc-wheel-body">
                                    <input type="text" id="hc-keyboard-input" class="sr-only" aria-label="Type word guess" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" style="position: absolute; opacity: 0; pointer-events: none; width: 1px; height: 1px;">
                                    
                                    <div class="hc-formed-word-container">
                                        <div id="hc-formed-word-box" class="hc-formed-word-box" title="Click or release to submit word">
                                            <span id="hc-formed-word" class="hc-formed-word"></span>
                                        </div>
                                    </div>

                                    <!-- Circular Connect Wheel Area -->
                                    <div id="hc-wheel" class="hc-wheel-container">
                                        <svg id="hc-connect-svg" class="hc-svg-layer"></svg>
                                        <div id="hc-nodes-container" class="hc-nodes-container"></div>
                                        <button type="button" id="hc-shuffle-btn" class="hc-shuffle-btn" title="Shuffle suggestion letters" aria-label="Shuffle letters">
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                                <polyline points="16 3 21 3 21 8"></polyline>
                                                <line x1="4" y1="20" x2="21" y2="3"></line>
                                                <polyline points="21 16 21 21 16 21"></polyline>
                                                <line x1="15" y1="15" x2="21" y2="21"></line>
                                                <line x1="4" y1="4" x2="9" y2="9"></line>
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <!-- DNA Helix Watermark on Bottom-Right -->
                                <div class="hc-dna-watermark" aria-hidden="true">
                                    <svg width="150" height="85" viewBox="0 0 150 85" fill="none" xmlns="http://www.w3.org/2000/svg" opacity="0.22">
                                        <circle cx="12" cy="42" r="3" fill="#008BCB" />
                                        <circle cx="22" cy="22" r="3.5" fill="#008BCB" />
                                        <circle cx="28" cy="62" r="2.5" fill="#008BCB" />
                                        <circle cx="138" cy="30" r="3" fill="#008BCB" />
                                        <circle cx="145" cy="55" r="2" fill="#008BCB" />
                                        <path d="M15 25 C 45 80, 65 80, 95 25 C 125 -30, 145 -30, 175 25" stroke="#008BCB" stroke-width="2.5" fill="none" stroke-linecap="round"/>
                                        <path d="M15 75 C 45 20, 65 20, 95 75 C 125 130, 145 130, 175 75" stroke="#008BCB" stroke-width="2.5" fill="none" stroke-linecap="round"/>
                                        <line x1="30" y1="36" x2="30" y2="64" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                        <line x1="45" y1="46" x2="45" y2="54" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                        <line x1="65" y1="50" x2="65" y2="50" stroke="#008BCB" stroke-width="3" stroke-linecap="round"/>
                                        <line x1="75" y1="42" x2="75" y2="58" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                        <line x1="90" y1="28" x2="90" y2="72" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                        <line x1="105" y1="18" x2="105" y2="82" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                        <line x1="120" y1="22" x2="120" y2="78" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                        <line x1="135" y1="32" x2="135" y2="68" stroke="#008BCB" stroke-width="2" stroke-linecap="round"/>
                                    </svg>
                                </div>
                            </div>
                        </div>

                        <!-- Right Column: Clues/Progress & Actions Panel on top + 12s Top-Down Rain Flow Hint Stream below -->
                        <div class="hc-right-col">
                            <div class="hc-clues-panel">
                                <!-- Progress Row -->
                                <div class="hc-progress-row">
                                    <span class="hc-progress-label">PROGRESS</span>
                                    <span class="hc-progress-val">
                                        <span id="hc-clues-count">${solvedCount}</span> / <span id="hc-total-clues-count">${this.words.length}</span>
                                    </span>
                                    <div class="hc-progress-track">
                                        <div id="hc-clues-progress-fill" class="hc-progress-fill" style="width: ${progressPct}%"></div>
                                    </div>
                                </div>

                                <!-- Actions Row: Reveal Word & End Game -->
                                <div class="hc-actions-row">
                                    <button type="button" id="btn-reveal-word-hc" class="btn-reveal-word-sub" title="Reveal Answer (1 per level)">
                                        <span>Reveal Word</span>
                                    </button>
                                    <button type="button" id="btn-end-game-hc" class="btn-end-game-sub" title="End Game & Check Badge Progress">
                                        <span>End Game</span>
                                    </button>
                                </div>
                            </div>

                            <!-- Dedicated Rain Flow Hint Stream (Desktop View Only) -->
                            <div id="hc-hint-rain" class="hc-hint-rain-stream" aria-live="polite">
                                <div class="hc-rain-header">
                                    <div class="hc-rain-title-group">
                                        <span class="hc-rain-title">💡 Hint</span>
                                    </div>
                                </div>
                                <div class="hc-rain-viewport" title="Click any clue to select that word; hover to pause">
                                    <div id="hc-rain-track" class="hc-rain-stream-track">
                                        <!-- Populated dynamically with all unsolved hints -->
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Floating Butterfly Collector FAB (Direct opposite to 💡 hint on bottom-left) -->
                <button type="button" id="hc-mobile-butterfly-fab" class="hc-mobile-butterfly-fab" aria-label="Butterfly Collector" title="Butterflies Collected (${this.butterflyCount || 0}/5)">
                    <div class="hc-butterfly-fab-inner">
                        <span class="hc-butterfly-fab-icon">🦋</span>
                        <div class="hc-butterfly-chip">
                            <span id="hc-fab-butterfly-count" class="hc-fab-count">${this.butterflyCount || 0}/5</span>
                        </div>
                    </div>
                </button>

                <!-- Floating 💡 Lifeline Button for Mobile View Only (Bottom-Right) -->
                <button type="button" id="hc-mobile-hint-fab" class="hc-mobile-hint-fab" aria-label="Reveal Hints (5 chances)" title="Reveal Hints (${this.hintLifelines} Lifelines Left)">
                    <div class="hc-hint-fab-inner">
                        <span class="hc-fab-bulb">💡</span>
                        <div class="hc-fab-lifeline-chip">
                            <span class="hc-fab-heart">❤️</span>
                            <span id="hc-fab-lifeline-count" class="hc-fab-count">${this.hintLifelines}</span>
                        </div>
                    </div>
                </button>

                <!-- Mobile Hints Modal/Drawer Sheet -->
                <div id="hc-mobile-hints-modal" class="hc-mobile-modal-backdrop hidden" aria-hidden="true">
                    <div class="hc-mobile-modal-sheet">
                        <div class="hc-mobile-modal-header">
                            <div class="hc-modal-title-group">
                                <span class="hc-modal-icon">💡</span>
                                <h3 class="hc-modal-title">Hints</h3>
                            </div>
                            <div class="hc-modal-lifelines-badge">
                                <span id="hc-modal-hearts">❤️❤️❤️❤️❤️</span>
                                <span id="hc-modal-lifelines-text" class="hc-modal-lifeline-text">${this.hintLifelines}/5 Left</span>
                            </div>
                            <button type="button" id="btn-close-mobile-hints" class="hc-modal-close-btn" aria-label="Close hints">&times;</button>
                        </div>
                        <div id="hc-mobile-hints-body" class="hc-mobile-modal-body">
                            <!-- Rendered hints list or depleted state -->
                        </div>
                    </div>
                </div>

                <!-- Bonus Points Modal (Desktop & Mobile) -->
                <div id="hc-butterfly-modal" class="hc-mobile-modal-backdrop hidden" aria-hidden="true">
                    <div class="hc-mobile-modal-sheet hc-butterfly-modal-sheet">
                        <div class="hc-mobile-modal-header">
                            <div class="hc-modal-title-group">
                                <span class="hc-modal-icon">🦋</span>
                                <h3 class="hc-modal-title">Bonus Points</h3>
                            </div>
                            <div class="hc-butterfly-modal-reward-badge">
                                <span class="hc-reward-label">Reward:</span>
                                <span class="hc-reward-val">+500 XP</span>
                            </div>
                            <button type="button" id="btn-close-butterfly-modal" class="hc-modal-close-btn" aria-label="Close">&times;</button>
                        </div>
                        <div id="hc-butterfly-modal-body" class="hc-mobile-modal-body">
                            <!-- Populated dynamically by openButterflyModal() -->
                        </div>
                    </div>
                </div>
            </div>

            <!-- Fancy Clue Popup Modal Container -->
            <div id="hc-fancy-modal-overlay" class="hc-fancy-modal-overlay hidden" aria-hidden="true"></div>

            <!-- Victory Modal Container -->
            <div id="hc-modal-container"></div>
        `;

        this.svgEl = container.querySelector('#hc-connect-svg');


        const handleEndGameClick = () => {
            const solved = this.words ? this.words.filter(w => w.isSolved).length : 0;
            const total = this.words ? this.words.length : 1;
            if (window.modalUI && typeof window.modalUI.handleEndGame === 'function') {
                window.modalUI.handleEndGame({
                    solvedCount: solved,
                    totalCount: total,
                    gameMode: 'hidden-clue',
                    category: this.category || (this.puzzleData ? this.puzzleData.category : ''),
                    level: this.levelNumber,
                    isDaily: this.isDaily
                });
            }
        };

        const revealBtn = container.querySelector('#btn-reveal-word-hc');
        if (revealBtn) {
            revealBtn.addEventListener('click', () => {
                if (this.revealUsed) {
                    if (window.notifications) {
                        window.notifications.show("Only 1 reveal allowed per level!", "warning");
                    }
                    return;
                }
                this.handleRevealCurrentWord();
            });
        }
        this.updateRevealButtonState();

        const endGameBtn = container.querySelector('#btn-end-game-hc');
        if (endGameBtn) {
            endGameBtn.addEventListener('click', handleEndGameClick);
        }

        const mobileHcEndGameBtn = container.querySelector('#btn-hc-mobile-end-game');
        if (mobileHcEndGameBtn) {
            mobileHcEndGameBtn.addEventListener('click', handleEndGameClick);
        }

        const topNavMobileEndGameBtn = document.getElementById('nav-btn-mobile-end-game');
        if (topNavMobileEndGameBtn) {
            topNavMobileEndGameBtn.onclick = handleEndGameClick;
        }

        const activeClueCard = container.querySelector('#hc-active-clue-card');
        if (activeClueCard) {
            activeClueCard.addEventListener('click', (e) => {
                if (e.target.closest('a')) return;
                const word = this.activeBonusWord || this.words.find(w => w.id === this.activeWordId);
                if (word && (word.isSolved || word.clueRevealed)) {
                    this.openFancyClueModal(word);
                }
            });
        }

        // Butterfly Collector FAB & Modal listeners
        const mobileBfFab = container.querySelector('#hc-mobile-butterfly-fab');
        if (mobileBfFab) {
            mobileBfFab.addEventListener('click', () => {
                this.openButterflyModal();
            });
        }

        const desktopBfBadge = container.querySelector('#hc-desktop-butterfly-badge');
        if (desktopBfBadge) {
            desktopBfBadge.addEventListener('click', () => {
                this.openButterflyModal();
            });
        }

        const dashInfoBtn = container.querySelector('#hc-dashboard-info-btn');
        if (dashInfoBtn) {
            dashInfoBtn.addEventListener('click', () => {
                if (window.dashboardUI && typeof window.dashboardUI.showDashboardModal === 'function') {
                    window.dashboardUI.showDashboardModal();
                }
            });
        }

        const settingsBtn = container.querySelector('#hc-settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                if (window.profileManager && typeof window.profileManager.showProfileModal === 'function') {
                    window.profileManager.showProfileModal(true);
                }
            });
        }

        const headerSettingsBtn = document.getElementById('mg-header-settings-btn');
        if (headerSettingsBtn && !headerSettingsBtn._hcWired) {
            headerSettingsBtn._hcWired = true;
            headerSettingsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (window.profileManager && typeof window.profileManager.showProfileModal === 'function') {
                    window.profileManager.showProfileModal(true);
                }
            });
        }

        const shuffleBtn = container.querySelector('#hc-shuffle-btn');
        if (shuffleBtn && !shuffleBtn._hasSetupListener) {
            shuffleBtn._hasSetupListener = true;
            shuffleBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.shuffleWheelLetters();
            });
            shuffleBtn.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
            });
            shuffleBtn.addEventListener('touchstart', (e) => {
                e.stopPropagation();
            }, { passive: false });
        }

        const closeBfModalBtn = container.querySelector('#btn-close-butterfly-modal');
        if (closeBfModalBtn) {
            closeBfModalBtn.addEventListener('click', () => {
                this.closeButterflyModal();
            });
        }

        const bfModal = container.querySelector('#hc-butterfly-modal');
        if (bfModal) {
            bfModal.addEventListener('click', (e) => {
                if (e.target === bfModal) {
                    this.closeButterflyModal();
                }
            });
        }

        // Mobile Floating 💡 Hint Button & Lifelines
        const mobileHintFab = container.querySelector('#hc-mobile-hint-fab');
        if (mobileHintFab) {
            mobileHintFab.addEventListener('click', () => {
                this.handleMobileHintFabClick();
            });
        }

        const closeMobileHintsBtn = container.querySelector('#btn-close-mobile-hints');
        if (closeMobileHintsBtn) {
            closeMobileHintsBtn.addEventListener('click', () => {
                this.closeMobileHintsModal();
            });
        }

        const mobileHintsModal = container.querySelector('#hc-mobile-hints-modal');
        if (mobileHintsModal) {
            mobileHintsModal.addEventListener('click', (e) => {
                if (e.target === mobileHintsModal) {
                    this.closeMobileHintsModal();
                }
            });
        }

        // Global pointer drag listeners for connecting letters
        const wheel = container.querySelector('#hc-wheel');
        if (wheel) {
            wheel.addEventListener('pointermove', this._handlePointerMove);
        }
        document.addEventListener('pointerup', this._handlePointerUp);
        document.addEventListener('pointercancel', this._handlePointerUp);
        document.addEventListener('scoreUpdated', this._handleScoreUpdate);
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('scoreUpdated', this._handleScoreUpdate);
        }

        // Window & Container resize listener to recompute grid fit without clipping
        if (!this._resizeHandler) {
            let resizeTimeout = null;
            this._resizeHandler = () => {
                if (resizeTimeout) clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(() => {
                    if (this.words && this.words.length > 0) {
                        this.renderGrid();
                        this.renderWheel();
                    }
                }, 100);
            };
            window.addEventListener('resize', this._resizeHandler);
        }

        // Track analytics events
        if (window.analytics) {
            window.analytics.trackPuzzleStarted({ category: this.category, level: this.levelNumber, isDaily: this.isDaily });
            window.analytics.trackGameStarted({ mode: 'hidden-clue', category: this.category, level: this.levelNumber });
        }
    }

    renderGrid() {
        const boardEl = this.container ? this.container.querySelector('#hc-grid-board') : document.getElementById('hc-grid-board');
        if (!boardEl) return;

        // Calculate tight bounding box containing all puzzle words to remove extra empty space/padding
        let minR = this.gridSize, maxR = 0, minC = this.gridSize, maxC = 0;
        this.words.forEach(w => {
            minR = Math.min(minR, w.row);
            minC = Math.min(minC, w.col);
            if (w.direction === 'horizontal') {
                maxR = Math.max(maxR, w.row);
                maxC = Math.max(maxC, w.col + w.length - 1);
            } else {
                maxR = Math.max(maxR, w.row + w.length - 1);
                maxC = Math.max(maxC, w.col);
            }
        });

        if (minR > maxR) { minR = 0; maxR = this.gridSize - 1; }
        if (minC > maxC) { minC = 0; maxC = this.gridSize - 1; }

        const numRows = maxR - minR + 1;
        const numCols = maxC - minC + 1;

        const pane = boardEl.closest('.hc-grid-pane') || boardEl.parentElement;
        const rect = pane ? pane.getBoundingClientRect() : null;
        const paneW = (rect && rect.width > 0) ? rect.width : (pane && pane.clientWidth > 0 ? pane.clientWidth : 360);
        const paneH = (rect && rect.height > 0) ? rect.height : (pane && pane.clientHeight > 0 ? pane.clientHeight : 290);

        const isMobile = (typeof window !== 'undefined' && window.innerWidth <= 900);
        
        // Generous safety buffers so grid cells never touch or overlap container borders or corners
        const safetyMarginH = isMobile ? 24 : 36;
        const safetyMarginV = isMobile ? 20 : 36;
        const availWidth = Math.max(80, paneW - safetyMarginH);
        const availHeight = Math.max(80, paneH - safetyMarginV);

        const actualGap = (numCols > 7 || numRows > 7) ? 2 : 3;
        const maxCellByW = Math.floor((availWidth - (numCols - 1) * actualGap) / numCols);
        const maxCellByH = Math.floor((availHeight - (numRows - 1) * actualGap) / numRows);

        // Strict maximum fit that prevents ANY edge overflow
        const maxFit = Math.max(18, Math.min(maxCellByW, maxCellByH));

        // Target comfortable common size (Desktop: 38px, Mobile: 32px)
        const targetCommonSize = isMobile ? 32 : 38;

        // If the pattern doesn't fit comfortably, change the pattern of the grid box!
        if (maxFit < (isMobile ? 26 : 32) && !this._hasAttemptedCompactRearrange && typeof this.rearrangeCompactPattern === 'function') {
            this._hasAttemptedCompactRearrange = true;
            this.rearrangeCompactPattern();
            return;
        }
        this._hasAttemptedCompactRearrange = false;

        // Cell size STRICTLY capped to maxFit so it NEVER overflows the grid area
        const cellSize = Math.min(maxFit, targetCommonSize);

        boardEl.style.gridTemplateColumns = `repeat(${numCols}, ${cellSize}px)`;
        boardEl.style.gridTemplateRows = `repeat(${numRows}, ${cellSize}px)`;
        boardEl.style.gap = `${actualGap}px`;
        boardEl.style.width = 'fit-content';
        boardEl.style.height = 'fit-content';
        boardEl.style.maxWidth = '100%';
        boardEl.style.maxHeight = '100%';
        boardEl.style.boxSizing = 'border-box';
        boardEl.innerHTML = '';

        this.cellElements = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));

        for (let r = minR; r <= maxR; r++) {
            for (let c = minC; c <= maxC; c++) {
                const targetChar = this.grid[r][c];
                const cell = document.createElement('div');
                cell.className = 'hc-cell' + (targetChar ? '' : ' blocked');
                cell.dataset.row = r;
                cell.dataset.col = c;

                if (targetChar) {
                    const letterSpan = document.createElement('span');
                    letterSpan.className = 'hc-cell-letter';
                    letterSpan.textContent = '';
                    cell.appendChild(letterSpan);

                    cell.style.cursor = 'pointer';
                    cell.addEventListener('click', () => {
                        const wordsAtCell = this.words.filter(w => {
                            for (let i = 0; i < w.length; i++) {
                                const wr = w.direction === 'horizontal' ? w.row : w.row + i;
                                const wc = w.direction === 'horizontal' ? w.col + i : w.col;
                                if (wr === r && wc === c) return true;
                            }
                            return false;
                        });
                        if (wordsAtCell.length > 0) {
                            let targetWord = wordsAtCell.find(w => !w.isSolved) || wordsAtCell[0];
                            if (wordsAtCell.length > 1 && wordsAtCell.some(w => w.id === this.activeWordId)) {
                                const other = wordsAtCell.find(w => w.id !== this.activeWordId);
                                if (other) targetWord = other;
                            }
                            this.selectWordForClue(targetWord.id);
                        }
                    });
                }

                this.cellElements[r][c] = cell;
                boardEl.appendChild(cell);
            }
        }

        // Render starter scaffolding letters for first 5 levels
        if (Array.isArray(this.starterLetters) && this.starterLetters.length > 0) {
            this.starterLetters.forEach((st) => {
                const cell = this.cellElements[st.row] && this.cellElements[st.row][st.col];
                if (cell) {
                    const letterSpan = cell.querySelector('.hc-cell-letter');
                    if (letterSpan && !letterSpan.textContent) {
                        letterSpan.textContent = st.letter;
                        cell.classList.add('hc-starter-letter');
                        if (st.isIntersection) {
                            cell.classList.add('hc-intersection-starter');
                            cell.title = `Starter clue: Intersecting letter '${st.letter}'`;
                        } else {
                            cell.title = `Starter clue: '${st.letter}'`;
                        }
                    }
                }
            });
        }

        // Add starting number badges for words
        this.words.forEach((w) => {
            const startCell = this.cellElements[w.row][w.col];
            if (startCell && !startCell.querySelector('.hc-cell-number')) {
                const numEl = document.createElement('span');
                numEl.className = 'hc-cell-number';
                numEl.textContent = w.wordNumber;
                startCell.appendChild(numEl);
                startCell.classList.add('has-number');
            }
        });

        // Ensure butterfly is placed ONLY in an active, non-blocked grid box belonging to an unsolved word
        if (this.levelButterfly && !this.levelButterfly.isReleased) {
            const bfWord = this.words.find(w => w.id === this.levelButterfly.wordId);
            if (!bfWord || bfWord.isSolved) {
                this.levelButterfly.isReleased = true;
            } else {
                // Synchronize row and col with the current word position
                const cIdx = (typeof this.levelButterfly.charIndex === 'number' && this.levelButterfly.charIndex < bfWord.length)
                    ? this.levelButterfly.charIndex
                    : 1;
                this.levelButterfly.charIndex = cIdx;
                this.levelButterfly.row = bfWord.direction === 'horizontal' ? bfWord.row : bfWord.row + cIdx;
                this.levelButterfly.col = bfWord.direction === 'horizontal' ? bfWord.col + cIdx : bfWord.col;

                let bfCell = this.cellElements[this.levelButterfly.row] && this.cellElements[this.levelButterfly.row][this.levelButterfly.col];

                // If bfCell is missing or blocked, relocate to a guaranteed valid empty box of an unsolved word
                if (!bfCell || bfCell.classList.contains('blocked') || !this.grid[this.levelButterfly.row] || !this.grid[this.levelButterfly.row][this.levelButterfly.col]) {
                    this.relocateButterflyToEmptyBox();
                    if (this.levelButterfly) {
                        bfCell = this.cellElements[this.levelButterfly.row] && this.cellElements[this.levelButterfly.row][this.levelButterfly.col];
                    }
                }

                // Never hide a starter clue or revealed letter
                const isStarter = bfCell && (bfCell.classList.contains('hc-starter-letter') || (bfCell.querySelector('.hc-cell-letter') && bfCell.querySelector('.hc-cell-letter').textContent.trim().length > 0));
                if (isStarter) {
                    this.relocateButterflyToEmptyBox();
                    if (this.levelButterfly) {
                        bfCell = this.cellElements[this.levelButterfly.row] && this.cellElements[this.levelButterfly.row][this.levelButterfly.col];
                    }
                }

                // Strictly place butterfly ONLY in an active, non-blocked letter cell of an unsolved word
                if (bfCell && !bfCell.classList.contains('blocked') && !bfWord.isSolved && !bfCell.querySelector('.hc-cell-butterfly')) {
                    const bfSpan = document.createElement('span');
                    bfSpan.className = 'hc-cell-butterfly';
                    bfSpan.textContent = '🦋';
                    bfSpan.title = `Trapped Butterfly! Complete '${bfWord.displayTerm || 'this word'}' to set it free!`;
                    bfCell.appendChild(bfSpan);
                    bfCell.classList.add('has-butterfly');
                }
            }
        }

        // Restore any already solved words
        this.words.forEach(w => {
            if (w.isSolved) {
                this.fillWordOnGrid(w, false);
            }
        });

        this.updateProgressUI();
        this.updateWordsOverview();
    }

    fillWordOnGrid(word, animate = true) {
        for (let i = 0; i < word.length; i++) {
            const r = word.direction === 'horizontal' ? word.row : word.row + i;
            const c = word.direction === 'horizontal' ? word.col + i : word.col;
            const cell = this.cellElements[r] && this.cellElements[r][c];
            if (cell && !cell.classList.contains('blocked')) {
                const letterSpan = cell.querySelector('.hc-cell-letter');
                if (letterSpan) {
                    letterSpan.textContent = word.answer[i];
                }
                cell.classList.add('solved');
                if (animate) {
                    cell.style.animation = 'none';
                    cell.offsetHeight; // Reflow
                    cell.style.animation = 'hcSolvePop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                }
            }
        }
    }

    updateWordsOverview() {
        const listEl = this.container ? this.container.querySelector('#hc-words-list') : document.getElementById('hc-words-list');
        if (!listEl) return;

        listEl.innerHTML = this.words.map((w, idx) => {
            const isSelected = w.id === this.activeWordId;
            const statusBadge = w.isSolved 
                ? '<span class="text-emerald-700 font-black text-[10px]">✓ Solved</span>' 
                : '<span class="text-[#5A7184] font-bold text-[10px]">Unsolved</span>';
            
            let clueSnippet = (w.clue || w.definition || '').trim();
            if (clueSnippet.length > 40) {
                clueSnippet = clueSnippet.substring(0, 40) + '...';
            }

            return `
                <div class="hc-word-chip ${isSelected ? 'selected' : ''} ${w.isSolved ? 'solved' : ''}" onclick="window.hiddenClueUI.selectWordForClue('${w.id}', false)">
                    <div class="flex flex-col gap-0.5 text-left flex-1 min-w-0">
                        <div class="flex items-center gap-1.5">
                            <span class="text-[11px] font-black text-[#005A7A]">${idx + 1}.</span>
                            <span class="text-[11px] font-bold ${w.isSolved ? 'text-emerald-700' : 'text-[#005A7A]'} truncate">${w.isSolved ? w.answer : `${w.length} Letters`}</span>
                            <span class="text-[9px] uppercase font-bold text-[#5A7184] bg-[#EAF7FB] px-1 py-0.2 rounded border border-[#D6EDF5]">(${w.direction === 'horizontal' ? 'Across' : 'Down'})</span>
                        </div>
                        ${w.isSolved ? `<span class="text-[10px] text-[#5A7184] truncate italic pl-3.5">"${clueSnippet}"</span>` : ''}
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        ${statusBadge}
                        <span class="text-[#008BCB] text-xs">🔍</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    selectWordForClue(wordId, openPopup = false) {
        this.activeBonusWord = null;
        const word = this.words.find(w => w.id === wordId);
        if (!word) return;
        this.activeWordId = word.id;
        this.renderCluePanel(word);
        this.renderWheel();
        this.updateWordsOverview();

        // Keep clue box showing this word's clue if it is unsolved
        if (!word.isSolved) {
            this.updateHintRain(word);
        }

        if (openPopup) {
            this.openFancyClueModal(word);
        }
    }

    updateActiveWord(wordId, direction) {
        const word = this.words.find(w => w.id === wordId);
        if (word) {
            this.activeWordId = word.id;
            this.activeDirection = direction || word.direction;
            this.renderCluePanel(word);
            if (!word.isSolved) {
                this.updateHintRain(word);
            }
        }
        this.renderWheel();
        this.updateWordsOverview();
    }

    /**
     * Generate letters for the active word plus rich extra letters to form multiple hidden bonus words
     */
    /**
     * Generate deduplicated unique letters across ALL words in the puzzle so any grid word can be formed
     */
    getLettersForActiveWheel() {
        if (this.cachedLevelWheelLetters && this.cachedLevelWheelLetters.levelNumber === this.levelNumber && this.cachedLevelWheelLetters.category === this.category) {
            return this.cachedLevelWheelLetters.letters;
        }

        let pool = [];
        if (this.puzzleData && Array.isArray(this.puzzleData.letterPool) && this.puzzleData.letterPool.length > 0) {
            pool = [...this.puzzleData.letterPool];
        } else if (this.puzzleData && Array.isArray(this.puzzleData.letter_pool) && this.puzzleData.letter_pool.length > 0) {
            pool = [...this.puzzleData.letter_pool];
        } else if (window.dataLoader && typeof window.dataLoader.getLevel === 'function') {
            const lvlObj = window.dataLoader.getLevel(this.levelNumber);
            if (lvlObj && Array.isArray(lvlObj.letter_pool)) {
                pool = [...lvlObj.letter_pool];
            }
        }

        if (pool.length === 0) {
            const counts = {};
            (this.words || []).forEach(w => {
                const raw = (w.answer || w.normalizedTerm || '').toUpperCase().trim();
                const wordCounts = {};
                for (const ch of raw) {
                    if (ch >= 'A' && ch <= 'Z') {
                        wordCounts[ch] = (wordCounts[ch] || 0) + 1;
                    }
                }
                for (const [ch, cnt] of Object.entries(wordCounts)) {
                    if (!counts[ch] || cnt > counts[ch]) {
                        counts[ch] = cnt;
                    }
                }
            });
            const multiset = [];
            for (const [ch, cnt] of Object.entries(counts)) {
                for (let i = 0; i < cnt; i++) {
                    multiset.push(ch);
                }
            }
            pool = multiset.sort();
        }

        this.cachedLevelWheelLetters = {
            levelNumber: this.levelNumber,
            category: this.category,
            letters: pool
        };
        return pool;
    }

    /**
     * Render the circular drag-and-connect letter wheel with dynamic scaling and generous spacing
     */
    renderWheel() {
        const nodesContainer = this.container ? this.container.querySelector('#hc-nodes-container') : document.getElementById('hc-nodes-container');
        if (!nodesContainer) return;

        nodesContainer.innerHTML = '';
        const letters = this.getLettersForActiveWheel();
        if (!letters || letters.length === 0) return;

        const count = letters.length;
        if (count === 0) return;

        const wheel = this.container ? this.container.querySelector('#hc-wheel') : document.getElementById('hc-wheel');
        const isMobile = (typeof window !== 'undefined' && window.innerWidth <= 900);

        // 1. DYNAMICALLY INCREASE WHEEL STRUCTURE SIZE AS LETTER COUNT INCREASES
        let wheelSize = 220;
        if (!isMobile) {
            // Desktop: scale wheel structure comfortably within the suggestion box without overflowing
            if (count >= 14) wheelSize = 240;
            else if (count >= 12) wheelSize = 230;
            else if (count >= 9) wheelSize = 220;
            else wheelSize = 210;
            // Mobile: comfortable wheel size with natural scrollable layout
            const vw = (typeof window !== 'undefined') ? window.innerWidth : 360;
            const maxMobileDim = Math.min(215, vw - 36);
            if (count >= 14) wheelSize = Math.max(175, maxMobileDim);
            else if (count >= 12) wheelSize = Math.max(170, maxMobileDim);
            else if (count >= 9) wheelSize = Math.max(165, maxMobileDim);
            else wheelSize = Math.max(160, maxMobileDim);
        }

        if (wheel) {
            wheel.style.width = `${wheelSize}px`;
            wheel.style.height = `${wheelSize}px`;
        }

        // 2. MATHEMATICAL CHORD & RADIUS SIZING (STRICT ZERO OVERLAP GUARANTEE)
        const halfW = wheelSize / 2;
        let baseNodeSize = 46;
        if (count >= 16) baseNodeSize = 26;
        else if (count >= 14) baseNodeSize = 29;
        else if (count >= 12) baseNodeSize = 32;
        else if (count >= 10) baseNodeSize = 36;
        else if (count >= 8) baseNodeSize = 40;

        // Radius in pixels keeps circles 5px inside outer edge of wheel structure
        let radiusPx = halfW - (baseNodeSize / 2) - 5;
        let chordDist = 2 * radiusPx * Math.sin(Math.PI / count);

        // Enforce safe gap so adjacent letter nodes NEVER overlap or touch
        let safeNodeSize = Math.min(baseNodeSize, Math.floor(chordDist - 4));
        safeNodeSize = Math.max(24, safeNodeSize);

        // Recompute radius with final safeNodeSize
        radiusPx = halfW - (safeNodeSize / 2) - 5;
        const percentRadius = (radiusPx / wheelSize) * 100;
        const fontSizePx = Math.max(11, Math.floor(safeNodeSize * 0.46));

        const angleStep = (2 * Math.PI) / count;
        let angle = -Math.PI / 2; // Start from top

        letters.forEach((char, idx) => {
            const node = document.createElement('div');
            node.className = 'hc-letter-node';
            node.textContent = char;
            node.dataset.char = char;
            node.dataset.index = idx;
            node.title = `Tap or drag to connect '${char}'`;

            node.style.width = `${safeNodeSize}px`;
            node.style.height = `${safeNodeSize}px`;
            node.style.fontSize = `${fontSizePx}px`;
            node.style.color = '#01375e';

            const leftPct = 50 + percentRadius * Math.cos(angle);
            const topPct = 50 + percentRadius * Math.sin(angle);

            node.style.left = `${leftPct}%`;
            node.style.top = `${topPct}%`;

            node.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                this.handleNodePointerDown(e, node);
            });

            nodesContainer.appendChild(node);
            angle += angleStep;
        });

        let shuffleBtn = wheel ? wheel.querySelector('#hc-shuffle-btn') : null;
        if (wheel && !shuffleBtn) {
            wheel.insertAdjacentHTML('beforeend', `
                <button type="button" id="hc-shuffle-btn" class="hc-shuffle-btn" title="Shuffle suggestion letters" aria-label="Shuffle letters">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="16 3 21 3 21 8"></polyline>
                        <line x1="4" y1="20" x2="21" y2="3"></line>
                        <polyline points="21 16 21 21 16 21"></polyline>
                        <line x1="15" y1="15" x2="21" y2="21"></line>
                        <line x1="4" y1="4" x2="9" y2="9"></line>
                    </svg>
                </button>
            `);
            shuffleBtn = wheel.querySelector('#hc-shuffle-btn');
        }
        if (shuffleBtn && !shuffleBtn._hasSetupListener) {
            shuffleBtn._hasSetupListener = true;
            shuffleBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.shuffleWheelLetters();
            });
            shuffleBtn.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
            });
            shuffleBtn.addEventListener('touchstart', (e) => {
                e.stopPropagation();
            }, { passive: false });
        }

        this.svgEl = this.container ? this.container.querySelector('#hc-connect-svg') : document.getElementById('hc-connect-svg');
        this.updateLines();
    }

    shuffleWheelLetters() {
        if (!this.cachedLevelWheelLetters || !this.cachedLevelWheelLetters.letters) return;
        const letters = this.cachedLevelWheelLetters.letters;
        if (letters.length <= 1) return;

        // Remember currently selected letter sequence to preserve active word formation attempt
        const currentlySelectedChars = (this.selectedNodes && Array.isArray(this.selectedNodes))
            ? this.selectedNodes.map(n => n.dataset.char)
            : [];

        // Fisher-Yates shuffle with permutation guarantee
        const originalOrder = [...letters];
        for (let attempt = 0; attempt < 10; attempt++) {
            for (let i = letters.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [letters[i], letters[j]] = [letters[j], letters[i]];
            }
            if (letters.some((c, idx) => c !== originalOrder[idx])) {
                break;
            }
        }

        // Re-render wheel
        this.renderWheel();

        // Restore active nodes and connection lines for any in-progress word attempt
        if (currentlySelectedChars.length > 0) {
            const nodesContainer = this.container ? this.container.querySelector('#hc-nodes-container') : document.getElementById('hc-nodes-container');
            if (nodesContainer) {
                const allNodes = Array.from(nodesContainer.querySelectorAll('.hc-letter-node'));
                const newSelectedNodes = [];
                const usedIndices = new Set();
                for (const char of currentlySelectedChars) {
                    const matchIdx = allNodes.findIndex((n, idx) => n.dataset.char === char && !usedIndices.has(idx));
                    if (matchIdx !== -1) {
                        usedIndices.add(matchIdx);
                        const matchedNode = allNodes[matchIdx];
                        matchedNode.classList.add('active');
                        newSelectedNodes.push(matchedNode);
                    }
                }
                this.selectedNodes = newSelectedNodes;
                this.updateLines();
            }
        }
    }

    /* -------------------------------------------------------------
     * Drag & Connect + Reusable Letter Selection Mechanics (No undo beyond full-word reset)
     * ------------------------------------------------------------- */
    handleNodePointerDown(e, node) {
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.isPointerDown = true;
        this.hasDragged = false;
        this.pointerDownNode = node;
        this.isSwiping = true;
        this.currentHoveredNode = node;

        this.addNodeToSwipe(node);
    }

    addNodeToSwipe(node) {
        if (!node || !node.dataset || !node.dataset.char) return;

        // Rule: Within a single word, each pool tile may be used at most once
        if (this.selectedNodes.includes(node)) return;

        this.selectedNodes.push(node);
        node.classList.add('active');
        this.currentConnectedWord += node.dataset.char;

        if (window.analytics && typeof window.analytics.trackLetterSelected === 'function') {
            window.analytics.trackLetterSelected({ letter: node.dataset.char });
        }

        this.updateFormedWordDisplay();
        this.updateLines();
    }

    handlePointerMove(e) {
        if (!this.isPointerDown && !this.isSwiping) return;

        if (!this.hasDragged && this.pointerDownPos) {
            const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
            if (dist > 8) {
                this.hasDragged = true;
                this.isSwiping = true;
            }
        }

        if (this.hasDragged) {
            const elUnderPointer = document.elementFromPoint(e.clientX, e.clientY);
            if (elUnderPointer) {
                const node = elUnderPointer.closest('.hc-letter-node');
                if (node) {
                    if (this.currentHoveredNode !== node) {
                        this.currentHoveredNode = node;
                        // Natural word-connect undo: dragging back to predecessor node
                        if (this.selectedNodes.length >= 2 && this.selectedNodes[this.selectedNodes.length - 2] === node) {
                            const lastNode = this.selectedNodes.pop();
                            lastNode.classList.remove('active');
                            this.currentConnectedWord = this.currentConnectedWord.slice(0, -1);
                            this.updateFormedWordDisplay();
                        } else if (!this.selectedNodes.includes(node)) {
                            this.addNodeToSwipe(node);
                        }
                    }
                } else {
                    this.currentHoveredNode = null;
                }
            } else {
                this.currentHoveredNode = null;
            }
            this.updateLines(e.clientX, e.clientY);
        }
    }

    handlePointerUp(e) {
        if (!this.isPointerDown && !this.isSwiping) return;
        this.isPointerDown = false;
        this.currentHoveredNode = null;

        if (this.hasDragged) {
            // Drag gesture completed: submit word immediately if candidate formed
            this.isSwiping = false;
            this.hasDragged = false;
            const wordFormed = this.currentConnectedWord;
            if (wordFormed && wordFormed.length >= 2) {
                this.checkConnectedWord(wordFormed);
            } else {
                this.resetCurrentWordAttempt();
            }
        } else {
            // Tap gesture completed: letter was added on pointerdown, word remains active for next tap
            this.isSwiping = false;
            this.updateLines();
        }
    }

    resetCurrentWordAttempt() {
        this.isSwiping = false;
        this.hasDragged = false;
        this.isPointerDown = false;
        this.currentHoveredNode = null;
        this.currentConnectedWord = "";
        this.selectedNodes = [];
        const wheelNodes = this.container ? this.container.querySelectorAll('.hc-letter-node') : (typeof document !== 'undefined' && document.querySelectorAll ? document.querySelectorAll('.hc-letter-node') : []);
        wheelNodes.forEach(node => node.classList.remove('active'));
        const display = this.container ? this.container.querySelector('#hc-formed-word') : document.getElementById('hc-formed-word');
        if (display) {
            display.textContent = "";
            display.classList.remove('shake', 'pop', 'wrong', 'correct');
        }
        this.updateLines();
    }

    updateFormedWordDisplay() {
        const display = this.container ? this.container.querySelector('#hc-formed-word') : document.getElementById('hc-formed-word');
        if (display) {
            display.textContent = this.currentConnectedWord;
            display.classList.remove('shake', 'pop');
        }
    }

    updateLines(mouseX = null, mouseY = null) {
        if (!this.svgEl) return;

        const wheel = this.container ? this.container.querySelector('#hc-wheel') : document.getElementById('hc-wheel');
        if (!wheel) return;

        const wheelRect = wheel.getBoundingClientRect();
        let svgHtml = '';

        // Draw lines between connected nodes
        for (let i = 0; i < this.selectedNodes.length - 1; i++) {
            const n1 = this.selectedNodes[i];
            const n2 = this.selectedNodes[i + 1];

            const r1 = n1.getBoundingClientRect();
            const r2 = n2.getBoundingClientRect();

            const x1 = r1.left + r1.width / 2 - wheelRect.left;
            const y1 = r1.top + r1.height / 2 - wheelRect.top;
            const x2 = r2.left + r2.width / 2 - wheelRect.left;
            const y2 = r2.top + r2.height / 2 - wheelRect.top;

            svgHtml += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="hc-connect-line" />`;
        }

        // Draw rubberband line to current mouse / touch position
        if (this.isSwiping && mouseX !== null && this.selectedNodes.length > 0) {
            const lastNode = this.selectedNodes[this.selectedNodes.length - 1];
            const lr = lastNode.getBoundingClientRect();
            const x1 = lr.left + lr.width / 2 - wheelRect.left;
            const y1 = lr.top + lr.height / 2 - wheelRect.top;

            const x2 = mouseX - wheelRect.left;
            const y2 = mouseY - wheelRect.top;

            svgHtml += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="hc-connect-line" />`;
        }

        this.svgEl.innerHTML = svgHtml;
    }

    /**
     * Validate connected word against puzzle words & medical database
     */
    checkConnectedWord(wordStr) {
        const display = this.container ? this.container.querySelector('#hc-formed-word') : document.getElementById('hc-formed-word');
        const formedBox = this.container ? this.container.querySelector('.hc-formed-word-container') : document.querySelector('.hc-formed-word-container');

        const cleanStr = wordStr.toUpperCase().trim();

        if (window.analytics && typeof window.analytics.trackWordSubmitted === 'function') {
            window.analytics.trackWordSubmitted({ word: cleanStr });
        }

        // 1. Check if it matches an unsolved word in this puzzle
        const matchedWord = this.words.find(w => w.answer.toUpperCase() === cleanStr && !w.isSolved);

        if (matchedWord) {
            // SUCCESS: Solved puzzle word! Automatically fills into its exact grid position
            this.fillWordOnGrid(matchedWord, true);
            matchedWord.isSolved = true;
            matchedWord.userAnswer = matchedWord.answer;
            this.activeWordId = matchedWord.id;

            // Check if this solved word frees a trapped butterfly
            this.checkAndReleaseButterfly(matchedWord);

            // CHANGE 2: Pure CSS celebration burst (8-12 thumbs-up)
            this.spawnCelebrationBurst(matchedWord, false);

            // Immediately transition clue box to the next unsolved word
            const remainingUnsolved = this.words.filter(w => !w.isSolved && w.id !== matchedWord.id);
            if (remainingUnsolved.length > 0) {
                const currentIdx = this.words.findIndex(w => w.id === matchedWord.id);
                let nextTarget = null;
                for (let step = 1; step <= this.words.length; step++) {
                    const cand = this.words[(currentIdx + step) % this.words.length];
                    if (cand && !cand.isSolved && cand.id !== matchedWord.id) {
                        nextTarget = cand;
                        break;
                    }
                }
                if (!nextTarget) nextTarget = remainingUnsolved[0];
                this.updateHintRain(nextTarget);
            } else {
                this.destroyHintRain();
            }

            if (window.analytics && typeof window.analytics.trackWordCompleted === 'function') {
                window.analytics.trackWordCompleted({ word: cleanStr, length: matchedWord.length });
            }
            if (matchedWord.difficulty === 'Expert' || matchedWord.difficulty === 'Advanced') {
                if (window.analytics && typeof window.analytics.trackExpertWordFound === 'function') {
                    window.analytics.trackExpertWordFound({ word: cleanStr });
                }
            }

            if (display) {
                display.textContent = '✓ CORRECT!';
                display.classList.remove('shake', 'wrong');
                display.classList.add('pop', 'correct');
            }
            if (formedBox) {
                formedBox.classList.remove('wrong-match');
                formedBox.classList.add('correct-match');
            }
            if (window.audioManager && window.audioManager.playSound) {
                window.audioManager.playSound('wordComplete');
            }

            if (!this.scoredWordIds) this.scoredWordIds = new Set();
            if (!this.scoredWordIds.has(matchedWord.id)) {
                this.scoredWordIds.add(matchedWord.id);
                const pts = window.scoring ? window.scoring.calculateWordScore(matchedWord.length) : 30;
                if (window.scoring) window.scoring.addScore(pts);
                this.scoreAdded += pts;
            }

            // Check for row completion scoring (+25 XP)
            this.checkRowCompletions();

            // Immediately update and display its clinical meaning/description on the right panel!
            this.renderCluePanel(matchedWord);
            this.updateProgressUI();
            this.updateWordsOverview();

            // Clear any pending double-advance timer
            if (this._autoAdvanceTimer) {
                clearTimeout(this._autoAdvanceTimer);
                this._autoAdvanceTimer = null;
            }

            const allSolved = this.words.every(w => w.isSolved);
            if (allSolved && !this.isCompleted) {
                // When every word is complete, hint rain stops
                this.destroyHintRain();
                setTimeout(() => this.puzzleCompleted(), 400);
            } else if (!allSolved && !this.isCompleted) {
                // Auto-advance after ~1100ms celebration delay
                this._autoAdvanceTimer = setTimeout(() => {
                    this._autoAdvanceTimer = null;
                    this.advanceToNextWord();
                }, 1100);
            }

            setTimeout(() => {
                this.resetCurrentWordAttempt();
                if (formedBox) formedBox.classList.remove('correct-match');
            }, 750);
            this._saveState();
            return;
        }

        // 2. Check if it is already solved on the grid
        const alreadySolved = this.words.find(w => w.answer.toUpperCase() === cleanStr && w.isSolved);
        if (alreadySolved) {
            if (display) {
                display.textContent = 'ALREADY SOLVED';
                display.classList.remove('pop', 'correct');
                display.classList.add('shake');
            }
            setTimeout(() => {
                this.resetCurrentWordAttempt();
            }, 800);
            return;
        }

        // 3. Check if valid medical bonus word in any category of the dataset
        let dbTerm = null;
        if (window.dataLoader && window.dataLoader.terms) {
            dbTerm = window.dataLoader.terms.find(t => {
                const norm = (t.normalizedTerm || t.term || '').toUpperCase().replace(/[\s-]/g, '');
                return norm === cleanStr;
            });
        }

        // Fallback: check recognized clinical dataset terms/abbreviations
        if (!dbTerm && this.isValidBonusWord(cleanStr)) {
            const fallbackDef = this.getBonusTermDefinition(cleanStr);
            if (fallbackDef) {
                dbTerm = {
                    displayTerm: cleanStr,
                    normalizedTerm: cleanStr,
                    term: cleanStr,
                    definition: fallbackDef.definition,
                    category: fallbackDef.category || 'Medical Term',
                    medindiaUrl: fallbackDef.medindiaUrl || `https://www.medindia.net/glossary/${cleanStr.toLowerCase()}.htm`
                };
            }
        }

        if (dbTerm) {
            if (this.bonusWordsFound.has(cleanStr)) {
                if (display) {
                    display.textContent = 'THIS BONUS WORD IS ALREADY MAPPED.';
                    display.classList.remove('pop', 'correct');
                    display.classList.add('shake', 'wrong');
                    if (formedBox) {
                        formedBox.classList.remove('correct-match');
                        formedBox.classList.add('wrong-match');
                    }
                    setTimeout(() => {
                        this.resetCurrentWordAttempt();
                        if (formedBox) formedBox.classList.remove('wrong-match');
                    }, 1100);
                }
                if (window.notifications && typeof window.notifications.show === 'function') {
                    window.notifications.show('This bonus word is already mapped.', 'warning');
                }
                if (window.audioManager && window.audioManager.playSound) {
                    window.audioManager.playSound('error');
                }
                return;
            }

            // New Bonus Word Discovered in this level!
            this.bonusWordsFound.add(cleanStr);

            if (window.analytics && typeof window.analytics.trackBonusWordFound === 'function') {
                window.analytics.trackBonusWordFound({ word: cleanStr });
            }

            const bonusPts = window.scoring ? window.scoring.calculateBonusScore() : 100;

            if (window.scoring) window.scoring.addScore(bonusPts);
            this.scoreAdded += bonusPts;
            this.updateXPDisplay();

            const bonusCountEl = this.container ? this.container.querySelector('#hc-bonus-count') : document.getElementById('hc-bonus-count');
            if (bonusCountEl) bonusCountEl.textContent = this.bonusWordsFound.size;

            if (window.audioManager && window.audioManager.playSound) {
                window.audioManager.playSound('scoreUp');
            }

            if (display) {
                display.textContent = `BONUS WORD: ${dbTerm.displayTerm || cleanStr}`;
                display.classList.remove('shake', 'wrong');
                display.classList.add('pop', 'correct');
                if (formedBox) formedBox.classList.add('correct-match');
            }

            if (window.notifications) {
                window.notifications.show(`Bonus Word Discovered: "${dbTerm.displayTerm || cleanStr}"`, 'success');
            }

            const bonusObj = {
                id: `bonus_${cleanStr}`,
                answer: dbTerm.displayTerm || cleanStr,
                displayTerm: dbTerm.displayTerm || cleanStr,
                clue: dbTerm.definition,
                definition: dbTerm.definition,
                category: dbTerm.category || 'Medical Concept',
                medindiaUrl: dbTerm.medindiaUrl || `https://www.medindia.net/glossary/${cleanStr.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`,
                isSolved: true,
                isBonus: true,
                length: cleanStr.length,
                direction: 'BONUS'
            };
            this.activeBonusWord = bonusObj;

            // Display the Bonus Word in a dedicated, page-like popup/overlay with the existing animation and Continue button
            this.showBonusWordModal(bonusObj, bonusPts, () => {
                this.resetCurrentWordAttempt();
                if (formedBox) formedBox.classList.remove('correct-match');
                this.renderCluePanel(bonusObj);
                this._saveState();
            });
            return;
        }

        // 4. Not in puzzle and not in bonus words list -> Incorrect word
        if (display) {
            display.textContent = '❌ NOT IN PUZZLE';
            display.classList.remove('pop', 'correct');
            display.classList.add('shake', 'wrong');
        }
        if (formedBox) {
            formedBox.classList.remove('correct-match');
            formedBox.classList.add('wrong-match');
        }
        if (window.audioManager && window.audioManager.playSound) {
            window.audioManager.playSound('error');
        }
        if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
            document.dispatchEvent(new CustomEvent('hc:incorrect_word', { detail: { word: cleanStr } }));
        }
        setTimeout(() => {
            this.resetCurrentWordAttempt();
            if (formedBox) formedBox.classList.remove('wrong-match');
        }, 850);
    }

    /**
     * Strictly medical terms & general medical abbreviations dictionary.
     * Non-medical English words are never recognized.
     */
    isValidBonusWord(word) {
        if (!word || word.length < 2) return false;
        
        // 1. Check full medical dictionary database
        if (window.dataLoader && window.dataLoader.terms) {
            const hasTerm = window.dataLoader.terms.some(t => {
                const norm = (t.normalizedTerm || t.term || '').toUpperCase().replace(/[\s-]/g, '');
                return norm === word;
            });
            if (hasTerm) return true;
        }

        // 2. Check general medical abbreviations and clinical terms dictionary
        return !!this.getBonusTermDefinition(word);
    }

    getBonusTermDefinition(word) {
        const medicalDict = {
            // Diagnostic & Imaging Abbr
            "CT": { definition: "Computed tomography scan, a specialized diagnostic imaging procedure utilizing computer-processed X-rays.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/ct-scan.htm" },
            "MRI": { definition: "Magnetic resonance imaging, non-invasive imaging utilizing magnetic fields and radiofrequency waves.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/mri.htm" },
            "MR": { definition: "Magnetic Resonance or Mitral Regurgitation, a diagnostic modality or valvular condition.", category: "Medical Abbreviation" },
            "PET": { definition: "Positron emission tomography, functional nuclear imaging examining cellular metabolic processes.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/pet_scan.htm" },
            "USG": { definition: "Ultrasonography, non-invasive diagnostic imaging using reflected high-frequency sound waves.", category: "Medical Abbreviation" },
            "ECG": { definition: "Electrocardiogram, clinical recording of the electrical conduction activity of the myocardium.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/ecg.htm" },
            "EKG": { definition: "Elektrokardiogramm (ECG), transthoracic recording of heart electrical impulses.", category: "Medical Abbreviation" },
            "EEG": { definition: "Electroencephalogram, measurement and recording of electrical activity across the brain.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/eeg.htm" },
            "EMG": { definition: "Electromyogram, diagnostic electrophysiological evaluation of skeletal muscle electrical conduction.", category: "Medical Abbreviation" },
            "ECHO": { definition: "Echocardiogram, ultrasonic diagnostic assessment of cardiac chambers and valves.", category: "Medical Abbreviation" },
            "CXR": { definition: "Chest X-Ray, standard diagnostic projection radiograph of the thorax.", category: "Medical Abbreviation" },
            "PFT": { definition: "Pulmonary Function Test, spirometric measurement of ventilatory lung volumes and capacities.", category: "Medical Abbreviation" },

            // Clinical & Emergency Care Abbr
            "CPR": { definition: "Cardiopulmonary resuscitation, an emergency lifesaving chest compression procedure performed during cardiac arrest.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/cpr.htm" },
            "ER": { definition: "Emergency Room, hospital department equipped for rapid intervention in acute emergencies.", category: "Medical Abbreviation" },
            "ED": { definition: "Emergency Department, specialized medical facility providing acute triage and care.", category: "Medical Abbreviation" },
            "OR": { definition: "Operating Room, sterile clinical surgical suite for operative interventions.", category: "Medical Abbreviation" },
            "OT": { definition: "Operation Theatre, sterile surgical environment for procedural intervention.", category: "Medical Abbreviation" },
            "ICU": { definition: "Intensive Care Unit, specialized hospital department providing advanced life support to critically ill patients.", category: "Medical Abbreviation" },
            "CCU": { definition: "Coronary Care Unit or Critical Care Unit, specialized unit for cardiac emergencies.", category: "Medical Abbreviation" },
            "NICU": { definition: "Neonatal Intensive Care Unit, specialized intensive care nursery for ill or premature infants.", category: "Medical Abbreviation" },
            "PICU": { definition: "Pediatric Intensive Care Unit, critical care unit for infants and children.", category: "Medical Abbreviation" },
            "OPD": { definition: "Outpatient Department, clinical area providing medical consultation without overnight admission.", category: "Medical Abbreviation" },
            "IPD": { definition: "Inpatient Department, hospital sector for hospitalized overnight medical patients.", category: "Medical Abbreviation" },
            "BLS": { definition: "Basic Life Support, initial emergency resuscitation and airway management maneuvers.", category: "Medical Abbreviation" },
            "ACLS": { definition: "Advanced Cardiovascular Life Support, evidence-based algorithmic resuscitation protocols.", category: "Medical Abbreviation" },
            "ATLS": { definition: "Advanced Trauma Life Support, systematic guideline for immediate stabilization of trauma victims.", category: "Medical Abbreviation" },
            "PALS": { definition: "Pediatric Advanced Life Support, systematic resuscitation algorithms for pediatric emergencies.", category: "Medical Abbreviation" },
            "AED": { definition: "Automated External Defibrillator, computerized medical shock device treating cardiac arrest.", category: "Medical Abbreviation" },
            "DNR": { definition: "Do Not Resuscitate, binding clinical order to withhold CPR in cardiopulmonary arrest.", category: "Medical Abbreviation" },
            "DOA": { definition: "Dead On Arrival, clinical declaration of death prior to reaching hospital care.", category: "Medical Abbreviation" },

            // Vitals & Clinical Metrics
            "BP": { definition: "Blood Pressure, hemodynamic pressure exerted by circulating blood against vascular walls.", category: "Medical Abbreviation" },
            "HR": { definition: "Heart Rate, number of cardiac contractions per minute.", category: "Medical Abbreviation" },
            "PR": { definition: "Pulse Rate, palpable rhythmic arterial expansions generated by ventricular systole.", category: "Medical Abbreviation" },
            "RR": { definition: "Respiratory Rate, frequency of breathing inhalation and exhalation cycles per minute.", category: "Medical Abbreviation" },
            "BMI": { definition: "Body Mass Index, anthropometric index measuring body fat based on height and weight.", category: "Medical Abbreviation" },
            "BMR": { definition: "Basal Metabolic Rate, minimum energy expenditure required to sustain vital organ homeostasis.", category: "Medical Abbreviation" },
            "MAP": { definition: "Mean Arterial Pressure, average vascular perfusion pressure across single cardiac cycle.", category: "Medical Abbreviation" },
            "ICP": { definition: "Intracranial Pressure, hydrostatic pressure exerted by cerebrospinal fluid inside cranium.", category: "Medical Abbreviation" },
            "IOP": { definition: "Intraocular Pressure, fluid tension within anterior chamber of ocular globe.", category: "Medical Abbreviation" },
            "GCS": { definition: "Glasgow Coma Scale, objective clinical metric assessing conscious neurologic state.", category: "Medical Abbreviation" },
            "O2": { definition: "Oxygen, vital diatomic gas essential for mitochondrial aerobic cellular respiration.", category: "Medical Abbreviation" },
            "CO2": { definition: "Carbon Dioxide, respiratory metabolic end product exhaled through lungs.", category: "Medical Abbreviation" },

            // Laboratory, Genetics & Biomarkers
            "CBC": { definition: "Complete blood count, diagnostic hematologic panel evaluating red cells, white cells, and platelets.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/cbc.htm" },
            "CSF": { definition: "Cerebrospinal fluid, clear physiological fluid cushioning brain and spinal cord within subarachnoid space.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/csf.htm" },
            "DNA": { definition: "Deoxyribonucleic acid, hereditary helical molecule carrying genetic instructions in living organisms.", category: "Genetics", medindiaUrl: "https://www.medindia.net/glossary/dna.htm" },
            "RNA": { definition: "Ribonucleic acid, essential nucleic acid mediating gene expression and protein translation.", category: "Genetics", medindiaUrl: "https://www.medindia.net/glossary/rna.htm" },
            "ATP": { definition: "Adenosine triphosphate, universal intracellular chemical carrier of metabolic cellular energy.", category: "Biochemistry" },
            "BUN": { definition: "Blood Urea Nitrogen, biochemical blood parameter assessing renal excretory capacity.", category: "Medical Abbreviation" },
            "WBC": { definition: "White Blood Cells (leukocytes), immune cells defending the body against pathogens.", category: "Hematology" },
            "RBC": { definition: "Red Blood Cells (erythrocytes), oxygen-carrying biconcave discoid cells containing hemoglobin.", category: "Hematology" },
            "HB": { definition: "Hemoglobin, iron-containing metalloprotein transporting oxygen within red blood cells.", category: "Hematology" },
            "HGB": { definition: "Hemoglobin concentration measured in complete blood count.", category: "Hematology" },
            "HCT": { definition: "Hematocrit, volume proportion of blood composed of erythrocytes.", category: "Hematology" },
            "MCV": { definition: "Mean Corpuscular Volume, average red blood cell size measurement.", category: "Hematology" },
            "MCH": { definition: "Mean Corpuscular Hemoglobin, average quantity of hemoglobin in an erythrocyte.", category: "Hematology" },
            "ESR": { definition: "Erythrocyte Sedimentation Rate, hematologic indicator of systemic inflammatory activity.", category: "Medical Abbreviation" },
            "CRP": { definition: "C-Reactive Protein, hepatic acute-phase reactant synthesized during inflammatory injury.", category: "Medical Abbreviation" },
            "ABG": { definition: "Arterial Blood Gas, point-of-care laboratory test assessing blood pH, PaO2, and PaCO2.", category: "Medical Abbreviation" },
            "FBS": { definition: "Fasting Blood Sugar, glycemic test performed following 8 hours of overnight fasting.", category: "Medical Abbreviation" },
            "RBS": { definition: "Random Blood Sugar, blood glucose measurement taken at any time regardless of meals.", category: "Medical Abbreviation" },
            "INR": { definition: "International Normalized Ratio, standardized measurement assessing coagulation cascade prothrombin time.", category: "Medical Abbreviation" },
            "PT": { definition: "Prothrombin Time, coagulation assay monitoring extrinsic clotting pathway.", category: "Medical Abbreviation" },
            "PTT": { definition: "Partial Thromboplastin Time, assay assessing integrity of intrinsic coagulation cascade.", category: "Medical Abbreviation" },
            "TSH": { definition: "Thyroid Stimulating Hormone, pituitary glycoprotein hormone stimulating thyroid thyroxine secretion.", category: "Endocrinology" },
            "HDL": { definition: "High-Density Lipoprotein, beneficial cardioprotective lipoprotein removing peripheral cholesterol.", category: "Biochemistry" },
            "LDL": { definition: "Low-Density Lipoprotein, atherogenic lipoprotein transporting cholesterol to arterial tissues.", category: "Biochemistry" },
            "VDRL": { definition: "Venereal Disease Research Laboratory, diagnostic serologic flocculation screening test for syphilis.", category: "Medical Abbreviation" },
            "ALT": { definition: "Alanine Aminotransferase, liver intracellular enzyme serving as marker for hepatocyte damage.", category: "Medical Abbreviation" },
            "AST": { definition: "Aspartate Aminotransferase, transaminase enzyme present in hepatocytes and myocardium.", category: "Medical Abbreviation" },
            "ALP": { definition: "Alkaline Phosphatase, enzyme elevated in biliary tract obstruction and bone disorders.", category: "Medical Abbreviation" },
            "GGT": { definition: "Gamma-Glutamyl Transferase, enzyme indicator sensitive for hepatobiliary pathology.", category: "Medical Abbreviation" },
            "LDH": { definition: "Lactate Dehydrogenase, cellular metabolic enzyme released during tissue necrosis.", category: "Medical Abbreviation" },
            "CPK": { definition: "Creatine Phosphokinase, enzyme found in striated muscle and myocardium.", category: "Medical Abbreviation" },
            "PSA": { definition: "Prostate-Specific Antigen, serine protease glycoprotein marker for prostatic health.", category: "Medical Abbreviation" },
            "CEA": { definition: "Carcinoembryonic Antigen, oncofetal tumor marker tracking neoplastic disease progression.", category: "Medical Abbreviation" },
            "AFP": { definition: "Alpha-Fetoprotein, oncologic biomarker elevated in hepatocellular and germ cell tumors.", category: "Medical Abbreviation" },
            "GFR": { definition: "Glomerular Filtration Rate, total fluid volume filtered by renal nephrons per minute.", category: "Medical Abbreviation" },

            // Specialties & Systems Abbr
            "ENT": { definition: "Ear, Nose, and Throat, the medical surgical subspecialty of otolaryngology.", category: "Medical Abbreviation", medindiaUrl: "https://www.medindia.net/glossary/ent.htm" },
            "GI": { definition: "Gastrointestinal, relating to stomach, intestines, and digestive accessory glands.", category: "Medical Abbreviation" },
            "GU": { definition: "Genitourinary, pertaining to organs of reproduction and urinary excretion.", category: "Medical Abbreviation" },
            "CNS": { definition: "Central Nervous System, primary integrative center consisting of brain and spinal cord.", category: "Anatomy" },
            "PNS": { definition: "Peripheral Nervous System, sensory and motor nerves outside cranial vault and spinal column.", category: "Anatomy" },
            "ANS": { definition: "Autonomic Nervous System, division controlling involuntary visceral bodily processes.", category: "Anatomy" },
            "CVS": { definition: "Cardiovascular System, circulatory system of heart and blood vessels.", category: "Anatomy" },
            "OB": { definition: "Obstetrics, medical specialty caring for pregnancy, labor, and puerperium.", category: "Medical Abbreviation" },
            "GYN": { definition: "Gynecology, medical specialty dealing with female reproductive health.", category: "Medical Abbreviation" },

            // Conditions & Diseases Abbr
            "TB": { definition: "Tuberculosis, contagious chronic infection caused by Mycobacterium tuberculosis.", category: "Medical Abbreviation" },
            "HIV": { definition: "Human Immunodeficiency Virus, retrovirus attacking CD4+ helper T cells.", category: "Medical Abbreviation" },
            "AIDS": { definition: "Acquired Immunodeficiency Syndrome, severe late immunologic collapse caused by HIV.", category: "Medical Abbreviation" },
            "STD": { definition: "Sexually Transmitted Disease, venereal infectious disorder spread via intimate contact.", category: "Medical Abbreviation" },
            "STI": { definition: "Sexually Transmitted Infection, infectious pathogens targeting genital tract.", category: "Medical Abbreviation" },
            "UTI": { definition: "Urinary Tract Infection, bacterial colonization of kidneys, ureters, or bladder.", category: "Medical Abbreviation" },
            "URI": { definition: "Upper Respiratory Infection, acute viral or bacterial inflammation of nasopharynx and larynx.", category: "Medical Abbreviation" },
            "COPD": { definition: "Chronic Obstructive Pulmonary Disease, progressive airflow limitation and alveolar damage.", category: "Medical Abbreviation" },
            "CHF": { definition: "Congestive Heart Failure, impaired cardiac pumping causing systemic circulatory congestion.", category: "Medical Abbreviation" },
            "CAD": { definition: "Coronary Artery Disease, atheromatous vascular plaque obstructing coronary arteries.", category: "Medical Abbreviation" },
            "DVT": { definition: "Deep Vein Thrombosis, pathological blood clot formation in deep venous system.", category: "Medical Abbreviation" },
            "PE": { definition: "Pulmonary Embolism, occlusion of pulmonary arterial tree by dislodged venous clot.", category: "Medical Abbreviation" },
            "MI": { definition: "Myocardial Infarction, necrotic cardiac ischemic injury (heart attack).", category: "Medical Abbreviation" },
            "CVA": { definition: "Cerebrovascular Accident, acute neurological deficit resulting from stroke.", category: "Medical Abbreviation" },
            "TIA": { definition: "Transient Ischemic Attack, temporary focal cerebral ischemia resolving without permanent infarct.", category: "Medical Abbreviation" },
            "DM": { definition: "Diabetes Mellitus, metabolic endocrine disorder characterized by chronic hyperglycemia.", category: "Medical Abbreviation" },
            "RA": { definition: "Rheumatoid Arthritis, systemic chronic autoimmune inflammation of joint synovium.", category: "Medical Abbreviation" },
            "OA": { definition: "Osteoarthritis, degenerative non-inflammatory wear-and-tear disorder of articular cartilage.", category: "Medical Abbreviation" },
            "MS": { definition: "Multiple Sclerosis, demyelinating neuroinflammatory disease of central nervous pathways.", category: "Medical Abbreviation" },
            "ALS": { definition: "Amyotrophic Lateral Sclerosis, neurodegenerative disease affecting motor neurons in spinal cord and brain.", category: "Medical Abbreviation" },
            "PCOS": { definition: "Polycystic Ovary Syndrome, endocrine disorder causing hyperandrogenism and multiple ovarian cysts.", category: "Medical Abbreviation" },
            "PCOD": { definition: "Polycystic Ovarian Disease, ovarian condition marked by immature eggs and hormonal imbalance.", category: "Medical Abbreviation" },
            "BPH": { definition: "Benign Prostatic Hyperplasia, non-malignant adenomatous enlargement of prostatic gland.", category: "Medical Abbreviation" },
            "PID": { definition: "Pelvic Inflammatory Disease, ascending microbial infection of upper female reproductive tract.", category: "Medical Abbreviation" },
            "ARDS": { definition: "Acute Respiratory Distress Syndrome, diffuse inflammatory injury to pulmonary alveolar membrane.", category: "Medical Abbreviation" },
            "SIRS": { definition: "Systemic Inflammatory Response Syndrome, clinical inflammatory cascade triggered by insult or infection.", category: "Medical Abbreviation" },

            // Pharmacology & Prescription Shorthand
            "RX": { definition: "Recipe / Prescription, physician written directive for pharmaceutical therapy.", category: "Medical Abbreviation" },
            "DX": { definition: "Diagnosis, formal medical identification of clinical nature and cause of an illness.", category: "Medical Abbreviation" },
            "TX": { definition: "Treatment / Therapy, clinical management and remediation of a disease state.", category: "Medical Abbreviation" },
            "HX": { definition: "History, comprehensive medical, social, and family health chronology.", category: "Medical Abbreviation" },
            "SX": { definition: "Symptoms, subjective physical sensations or complaints reported by a patient.", category: "Medical Abbreviation" },
            "FX": { definition: "Fracture, discontinuity or structural break in mineralized osseous bone tissue.", category: "Medical Abbreviation" },
            "BX": { definition: "Biopsy, clinical excision of tissue specimen for histological examination.", category: "Medical Abbreviation" },
            "IV": { definition: "Intravenous, administration of solutions or therapeutic agents directly into venous circulation.", category: "Medical Abbreviation" },
            "IM": { definition: "Intramuscular, injection of pharmacological agents deep into vascularized muscle.", category: "Medical Abbreviation" },
            "SC": { definition: "Subcutaneous, therapeutic needle injection into adipose tissue beneath dermal layer.", category: "Medical Abbreviation" },
            "PO": { definition: "Per Os (by mouth), oral route of drug administration.", category: "Medical Abbreviation" },
            "SL": { definition: "Sublingual, drug administration under the tongue for rapid absorption into systemic capillaries.", category: "Medical Abbreviation" },
            "PR": { definition: "Per Rectum, administration of pharmaceutical suppositories or enemas via rectum.", category: "Medical Abbreviation" },
            "QD": { definition: "Quaque Die, pharmacological Latin instruction for once daily administration.", category: "Medical Abbreviation" },
            "BID": { definition: "Bis In Die, prescription instruction signifying twice daily administration.", category: "Medical Abbreviation" },
            "TID": { definition: "Ter In Die, prescription directive signifying three times daily dosing.", category: "Medical Abbreviation" },
            "QID": { definition: "Quater In Die, pharmaceutical direction instructing four times daily intake.", category: "Medical Abbreviation" },
            "QHS": { definition: "Quaque Hora Somni, clinical prescription direction for bedtime administration.", category: "Medical Abbreviation" },
            "STAT": { definition: "Statim, urgent physician order indicating immediate pharmacological administration.", category: "Medical Abbreviation" },
            "NPO": { definition: "Nil Per Os, hospital dietary clinical instruction strictly withholding food and fluid intake.", category: "Medical Abbreviation" },
            "PRN": { definition: "Pro Re Nata, prescription instruction authorizing medication as circumstances require.", category: "Medical Abbreviation" },
            "OTC": { definition: "Over-The-Counter, pharmacological preparations available without prescription.", category: "Medical Abbreviation" },
            "SOS": { definition: "Si Opus Sit, Latin medical directive to administer medication if emergency arises.", category: "Medical Abbreviation" },
            "TDS": { definition: "Ter Die Sumendum, clinical prescription notation signifying three times a day.", category: "Medical Abbreviation" },
            "ACE": { definition: "Angiotensin-Converting Enzyme, target enzyme inhibited by cardiovascular antihypertensives.", category: "Medical Abbreviation" },
            "ARB": { definition: "Angiotensin Receptor Blocker, cardiovascular medication reducing arterial vasoconstriction.", category: "Medical Abbreviation" },
            "CCB": { definition: "Calcium Channel Blocker, cardiovascular vasodilator relaxing vascular smooth muscle.", category: "Medical Abbreviation" },
            "PPI": { definition: "Proton Pump Inhibitor, drug class blocking gastric parietal hydrogen potassium ATPase.", category: "Medical Abbreviation" },

            // Procedures & Equipment
            "CABG": { definition: "Coronary Artery Bypass Graft, surgical vascular revascularization of myocardium.", category: "Medical Abbreviation" },
            "PTCA": { definition: "Percutaneous Transluminal Coronary Angioplasty, catheter balloon dilation of stenotic coronary artery.", category: "Medical Abbreviation" },
            "IVF": { definition: "In Vitro Fertilization or Intravenous Fluids, reproductive therapy or fluid resuscitation.", category: "Medical Abbreviation" },
            "IUD": { definition: "Intrauterine Device, contraceptive apparatus inserted into uterine cavity.", category: "Medical Abbreviation" },
            "NGT": { definition: "Nasogastric Tube, clinical tube introduced through nose into gastric lumen.", category: "Medical Abbreviation" },
            "PEG": { definition: "Percutaneous Endoscopic Gastrostomy, enteral nutrition tube placed directly into stomach.", category: "Medical Abbreviation" },
            "PICC": { definition: "Peripherally Inserted Central Catheter, vascular access line threaded into superior vena cava.", category: "Medical Abbreviation" },
            "CVP": { definition: "Central Venous Pressure, intravascular pressure measured within right atrium.", category: "Medical Abbreviation" },
            "JVP": { definition: "Jugular Venous Pressure, clinical metric observed in internal jugular vein oscillations.", category: "Medical Abbreviation" },
            "CPAP": { definition: "Continuous Positive Airway Pressure, non-invasive ventilation splinting upper airway.", category: "Medical Abbreviation" },
            "PEEP": { definition: "Positive End-Expiratory Pressure, airway pressure maintained above atmospheric at end of expiration.", category: "Medical Abbreviation" },

            // Core Clinical & Anatomical Terms
            "ARM": { definition: "Upper limb anatomical extremity between shoulder and elbow joints.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/arm.htm" },
            "EAR": { definition: "Sensory organ responsible for auditory reception and vestibular equilibrium.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/ear.htm" },
            "EYE": { definition: "Sensory photoreceptor organ focused on optical visual perception.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/eye.htm" },
            "HIP": { definition: "Ball-and-socket synovial joint between acetabulum and femoral head.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/hip.htm" },
            "LEG": { definition: "Lower extremity extremity extending from knee joint to ankle.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/leg.htm" },
            "LIP": { definition: "Prominent fleshy folds bordering anterior orifice of the oral cavity.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/lip.htm" },
            "RIB": { definition: "One of twelve pairs of curved bones forming the protective thoracic cage.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/rib.htm" },
            "TOE": { definition: "One of five digits at the distal terminus of the human foot.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/toe.htm" },
            "JAW": { definition: "Bony structure bearing teeth, consisting of maxilla and movable mandible.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/jaw.htm" },
            "GUM": { definition: "Gingival mucous membrane and fibrous tissue covering the alveolar processes.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/gum.htm" },
            "GUT": { definition: "Gastrointestinal tract, the alimentary canal extending from esophagus to rectum.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/gut.htm" },
            "BONE": { definition: "Rigid organ constituting part of the skeleton that protects organs and anchors muscles.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/bone.htm" },
            "VEIN": { definition: "Blood vessel carrying deoxygenated blood from bodily tissues back toward the heart.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/vein.htm" },
            "CELL": { definition: "The basic structural, functional, and biological unit of all known living organisms.", category: "Physiology", medindiaUrl: "https://www.medindia.net/glossary/cell.htm" },
            "SKIN": { definition: "Cutaneous integumentary organ protecting internal tissues from microbial invasion.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/skin.htm" },
            "LUNG": { definition: "Essential paired respiratory organ facilitating gas exchange between air and bloodstream.", category: "Anatomy", medindiaUrl: "https://www.medindia.net/glossary/lung.htm" },
            "GENE": { definition: "Basic physical and functional unit of heredity composed of DNA sequences.", category: "Genetics", medindiaUrl: "https://www.medindia.net/glossary/gene.htm" },
            "CYST": { definition: "Closed sac-like capsule containing fluid, air, or semi-solid material within tissue.", category: "Pathology", medindiaUrl: "https://www.medindia.net/glossary/cyst.htm" },
            "PAIN": { definition: "Distressing sensory and emotional feeling elicited by intense or damaging stimuli.", category: "Symptoms", medindiaUrl: "https://www.medindia.net/glossary/pain.htm" },
            "SCAR": { definition: "Fibrous biological tissue replacing normal skin after an injury or surgical incision.", category: "Pathology", medindiaUrl: "https://www.medindia.net/glossary/scar.htm" },
            "GERM": { definition: "Microorganism capable of producing pathological infection or disease.", category: "Microbiology" },
            "HEAL": { definition: "Biological restorative cellular process of tissue repair and regeneration.", category: "Physiology" },
            "HORN": { definition: "Anatomical projection or horn-shaped cornu in biological structures.", category: "Anatomy" },
            "KNEE": { definition: "Large complex hinge synovial joint connecting femur to tibia.", category: "Anatomy" },
            "NOSE": { definition: "Prominent facial olfactory organ and superior conduit of respiratory tract.", category: "Anatomy" },
            "PILL": { definition: "Solid pharmaceutical dosage form containing active therapeutic drug.", category: "Pharmacology" },
            "PORE": { definition: "Minute epidermal opening of dermal sweat or sebaceous glands.", category: "Anatomy" },
            "PULP": { definition: "Soft vascular and neurosensory tissue residing in dental tooth cavity.", category: "Anatomy" },
            "RASH": { definition: "Temporary cutaneous eruption or discoloration indicative of dermatitis.", category: "Pathology" },
            "SICK": { definition: "Affected by clinical disease, physical illness, or pathological ailment.", category: "Clinical" },
            "VENT": { definition: "Mechanical ventilator or opening providing supportive respiratory airflow.", category: "Equipment" },
            "WOMB": { definition: "Uterus, pear-shaped muscular female reproductive organ housing gestation.", category: "Anatomy" },
            "AORTA": { definition: "Main arterial trunk carrying oxygenated blood from left ventricle.", category: "Anatomy" },
            "BLOOD": { definition: "Circulating transport fluid comprising plasma and cellular formed elements.", category: "Physiology" },
            "CHEST": { definition: "Thoracic cage enclosing heart, lungs, and mediastinal structures.", category: "Anatomy" },
            "COLON": { definition: "Large intestine section reabsorbing water and electrolytes from chyme.", category: "Anatomy" },
            "DECAY": { definition: "Pathological decomposition or caries breakdown of tissue or enamel.", category: "Pathology" },
            "FEVER": { definition: "Pyrexia, elevation of body temperature above normal hypothalamic set point.", category: "Symptoms" },
            "FLUID": { definition: "Bodily aqueous solutions transporting electrolytes, hormones, and metabolites.", category: "Physiology" },
            "GLAND": { definition: "Organ of epithelial secretion releasing hormones, enzymes, or sweat.", category: "Anatomy" },
            "HEART": { definition: "Muscular pump propelling blood throughout pulmonary and systemic circulations.", category: "Anatomy" },
            "HUMAN": { definition: "Homo sapiens biological organism.", category: "Biology" },
            "JOINT": { definition: "Articulation point where two or more skeletal bones meet.", category: "Anatomy" },
            "LIVER": { definition: "Massive metabolic organ responsible for detoxification and bile secretion.", category: "Anatomy" },
            "MOUTH": { definition: "Oral cavity receiving food, facilitating mastication and speech phonation.", category: "Anatomy" },
            "NERVE": { definition: "Cordlike bundle of peripheral axons transmitting electrochemical impulses.", category: "Anatomy" },
            "NURSE": { definition: "Healthcare professional delivering holistic clinical care and therapy.", category: "Clinical" },
            "ORGAN": { definition: "Differentiated macroscopic body structure composed of specialized tissues.", category: "Anatomy" },
            "PULSE": { definition: "Arterial pressure wave palpated synchronously with left ventricular systole.", category: "Physiology" },
            "RENAL": { definition: "Relating to the kidneys, nephrons, or urinary filtration apparatus.", category: "Anatomy" },
            "SERUM": { definition: "Clear yellowish blood fluid remaining after complete clotting and fibrin removal.", category: "Physiology" },
            "SINUS": { definition: "Air-filled mucosal cavity within facial skull bones, or vascular channel.", category: "Anatomy" },
            "SKULL": { definition: "Cranium and facial osseous framework protecting the cerebrum.", category: "Anatomy" },
            "SPINE": { definition: "Vertebral column providing axial support and protecting the spinal cord.", category: "Anatomy" },
            "STOOL": { definition: "Feces, digestive waste discharged through the anal sphincter.", category: "Physiology" },
            "TEETH": { definition: "Calcified hard structures embedded in jaws for biting and mastication.", category: "Anatomy" },
            "TUMOR": { definition: "Neoplasm, abnormal proliferation of cellular tissue forming a discrete mass.", category: "Oncology" },
            "ULCER": { definition: "Erosive inflammatory lesion characterized by sloughing of necrotic tissue.", category: "Pathology" },
            "URINE": { definition: "Liquid excretory filtrate containing urea produced by renal glomeruli.", category: "Physiology" },
            "VIRAL": { definition: "Pertaining to, caused by, or characteristic of a virus infection.", category: "Microbiology" },
            "VIRUS": { definition: "Submicroscopic obligate intracellular infectious agent containing DNA or RNA.", category: "Microbiology" },
            "WRIST": { definition: "Carpal joint complex connecting forearm bones to metacarpals.", category: "Anatomy" },
            "GAIT": { definition: "Manner, pattern, and neuromuscular locomotion of human walking.", category: "Physiology" },
            "COMA": { definition: "State of profound unarousable unconsciousness with absent cognitive response.", category: "Neurology" },
            "GOUT": { definition: "Metabolic arthritic disease caused by hyperuricemia and urate crystal deposition.", category: "Rheumatology" },
            "ACNE": { definition: "Chronic inflammatory disorder of pilosebaceous units producing comedones.", category: "Dermatology" },
            "ACID": { definition: "Chemical substance donating hydrogen ions, lowering physiological pH.", category: "Biochemistry" },
            "BASE": { definition: "Chemical compound accepting protons, such as bicarbonate buffer.", category: "Biochemistry" },
            "RATE": { definition: "Frequency of physiological events measured per unit time.", category: "Physiology" },
            "FIBER": { definition: "Elongated biological threadlike structural cell or dietary roughage.", category: "Nutrition" },
            "SHIN": { definition: "Anterior subcutaneous border and surface of the tibial bone.", category: "Anatomy" },
            "HEEL": { definition: "Posterior rounded projection of human foot formed by calcaneus.", category: "Anatomy" },
            "CHIN": { definition: "Mental protuberance forming anterior prominence of the lower jaw.", category: "Anatomy" },
            "PALM": { definition: "Volar concavity of the hand between wrist and digits.", category: "Anatomy" },
            "SOLE": { definition: "Plantar inferior surface of human foot contacting ground.", category: "Anatomy" },
            "NAIL": { definition: "Keratinized protective plate covering dorsal surface of terminal digits.", category: "Anatomy" },
            "DOSE": { definition: "Measured therapeutic quantity of pharmaceutical agent administered at one time.", category: "Pharmacology" },
            "DRUG": { definition: "Substance recognized in pharmacopeia intended for diagnosis, cure, or mitigation of disease.", category: "Pharmacology" }
        };

        const upper = (word || '').toUpperCase().trim();
        if (medicalDict[upper]) {
            const item = medicalDict[upper];
            return {
                definition: item.definition,
                category: item.category || 'Medical Abbreviation',
                medindiaUrl: item.medindiaUrl || `https://www.medindia.net/glossary/${upper.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`
            };
        }

        if (window.dataLoader && window.dataLoader.terms) {
            const found = window.dataLoader.terms.find(t => {
                const norm = (t.normalizedTerm || t.term || '').toUpperCase().replace(/[\s-]/g, '');
                return norm === upper;
            });
            if (found) {
                return {
                    definition: found.definition || found.clue || 'Standard verified medical term.',
                    category: found.category || 'Medical Term',
                    medindiaUrl: found.medindiaUrl || `https://www.medindia.net/glossary/${upper.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`
                };
            }
        }

        return null;
    }

    /* -------------------------------------------------------------
     * Clue & Meaning Panel
     * ------------------------------------------------------------- */
    renderCluePanel(word) {
        const clueBox = this.container ? this.container.querySelector('#hc-clue-box') : document.getElementById('hc-clue-box');
        const revealBtn = this.container ? this.container.querySelector('#btn-reveal-clue') : document.getElementById('btn-reveal-clue');
        const revealAnswerBtn = this.container ? this.container.querySelector('#btn-reveal-answer') : document.getElementById('btn-reveal-answer');
        const dirBadge = this.container ? this.container.querySelector('#hc-active-dir-badge') : document.getElementById('hc-active-dir-badge');
        const lenBadge = this.container ? this.container.querySelector('#hc-active-len-badge') : document.getElementById('hc-active-len-badge');
        const activeWordBar = this.container ? this.container.querySelector('#hc-active-word-bar') : document.getElementById('hc-active-word-bar');
        const activeClueCard = this.container ? this.container.querySelector('#hc-active-clue-card') : document.getElementById('hc-active-clue-card');
        const footerRow = this.container ? this.container.querySelector('#hc-clue-footer-row') : document.getElementById('hc-clue-footer-row');

        if (!clueBox) return;

        if (!word) {
            // Default state: hide active bar and clue box
            if (activeWordBar) activeWordBar.style.display = 'none';
            if (clueBox) {
                clueBox.style.display = 'none';
                clueBox.innerHTML = '';
            }
            if (revealBtn) revealBtn.style.display = 'none';
            if (revealAnswerBtn) revealAnswerBtn.style.display = 'none';
            if (footerRow) footerRow.style.display = 'none';
            return;
        }

        const cost = window.GAME_CONFIG?.HIDDEN_CLUE?.CLUE_REVEAL_COST ?? 0;
        const category = word.category || this.category || (this.puzzleData ? this.puzzleData.category : 'General');
        if (dirBadge) dirBadge.textContent = word.direction ? (word.direction === 'horizontal' ? 'ACROSS' : 'DOWN') : 'TERM';
        if (lenBadge) lenBadge.textContent = `${word.answer ? word.answer.length : word.length} Letters`;

        if (word.isSolved || word.isBonus) {
            // Solved: revealed clue, Medindia educational link
            if (activeWordBar) activeWordBar.style.display = 'none';
            if (clueBox) clueBox.style.display = 'flex';
            if (revealBtn) revealBtn.style.display = 'none';
            if (revealAnswerBtn) revealAnswerBtn.style.display = 'none';
            if (footerRow) footerRow.style.display = 'none';
            if (activeClueCard) {
                activeClueCard.style.cursor = 'pointer';
                activeClueCard.title = 'Click to pop up full clue details';
            }

            let displayClue = (word.clue || word.definition || '').trim();
            let dbTerm = null;
            if (window.dataLoader && window.dataLoader.terms) {
                const rawAnswer = (word.answer || word.normalizedTerm || word.displayTerm || '').toUpperCase().trim();
                const cleanNorm = rawAnswer.replace(/[\s-]/g, '');
                dbTerm = window.dataLoader.terms.find(t => {
                    const tNorm = (t.normalizedTerm || '').toUpperCase();
                    const tDisp = (t.displayTerm || '').toUpperCase().trim();
                    return tNorm === cleanNorm || tDisp === rawAnswer || tNorm === rawAnswer;
                });
                if (dbTerm && dbTerm.definition && !displayClue) {
                    displayClue = dbTerm.definition.trim();
                }
            }

            const dashMatch = displayClue.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
            if (dashMatch && dashMatch[1] && dashMatch[1].trim().length > 3) {
                displayClue = dashMatch[1].trim();
            }
            if (displayClue.length > 0) {
                displayClue = displayClue.charAt(0).toUpperCase() + displayClue.slice(1);
            }

            const termName = (dbTerm ? dbTerm.displayTerm : null) || word.displayTerm || word.answer || word.normalizedTerm || '';
            const medindiaUrl = (dbTerm && dbTerm.medindiaUrl) || word.medindiaUrl || `https://www.medindia.net/glossary/${termName.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`;

            clueBox.className = 'hc-clue-box revealed';
            clueBox.innerHTML = `
                <div class="flex flex-col gap-1 text-left w-full">
                    <div class="flex justify-between items-center">
                        <span class="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                            <span>✓</span> <span>${word.isBonus ? 'Bonus Term' : 'Discovered Term'}</span>
                        </span>
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF7FB] text-[#008BCB] uppercase border border-[#D6EDF5]">${category}</span>
                    </div>
                    <h3 class="text-sm sm:text-base font-heading font-black text-white tracking-tight leading-tight">${termName}</h3>
                    <div class="p-2 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg">
                        <p class="text-xs font-semibold text-[#333333] leading-relaxed">"${displayClue || 'Essential medical anatomical and clinical term.'}"</p>
                        <div class="mt-1.5 pt-1.5 border-t border-[#A7F3D0]/70 flex items-center justify-between">
                            <a href="${medindiaUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-xs font-bold text-[#008BCB] hover:text-[#006F9E] hover:underline transition-all" title="View ${termName} on Medindia">
                                <span>Click here to know more &rarr;</span>
                            </a>
                        </div>
                    </div>
                </div>
            `;
            if (activeWordBar) activeWordBar.style.display = 'none';
            if (clueBox) clueBox.style.display = 'none';
            if (activeClueCard) activeClueCard.style.display = 'none';
            if (revealBtn) revealBtn.style.display = 'none';
            if (revealAnswerBtn) revealAnswerBtn.style.display = 'none';
            if (footerRow) footerRow.style.display = 'none';
        } else if (word.clueRevealed) {
            if (activeWordBar) activeWordBar.style.display = 'none';
            if (clueBox) clueBox.style.display = 'none';
            if (activeClueCard) activeClueCard.style.display = 'none';
            if (revealBtn) revealBtn.style.display = 'none';
            if (revealAnswerBtn) revealAnswerBtn.style.display = 'none';
            if (footerRow) footerRow.style.display = 'none';
        } else {
            // Unsolved word: clues flow in the hint rain down the right side!
            if (activeWordBar) activeWordBar.style.display = 'none';
            if (clueBox) clueBox.style.display = 'none';
            if (activeClueCard) activeClueCard.style.display = 'none';
            if (footerRow) footerRow.style.display = 'none';
            if (revealBtn) revealBtn.style.display = 'none';
            if (revealAnswerBtn) revealAnswerBtn.style.display = 'none';
        }

        const cluesCountEl = document.getElementById('hc-clues-count');
        const totalCluesEl = document.getElementById('hc-total-clues-count');
        const solvedCount = this.words ? this.words.filter(w => w.isSolved).length : 0;
        if (cluesCountEl) {
            cluesCountEl.textContent = solvedCount;
        }
        if (totalCluesEl) {
            totalCluesEl.textContent = this.words.length;
        }
        const progressFill = document.getElementById('hc-clues-progress-fill');
        if (progressFill && this.words && this.words.length > 0) {
            progressFill.style.width = Math.round((solvedCount / this.words.length) * 100) + '%';
        }
    }

    handleRevealClue() {
        if (this.isProcessingReveal) return;
        this.isProcessingReveal = true;

        try {
            const word = this.words.find(w => w.id === this.activeWordId);
            if (!word) {
                if (window.notifications) window.notifications.show("Please select a word first.", "info");
                return;
            }

            if (word.clueRevealed || word.isSolved) {
                this.renderCluePanel(word);
                return;
            }

            // Hints are automatically available
            word.clueRevealed = true;
            this.cluesRevealedCount++;

            if (window.notifications) {
                window.notifications.show("Clue revealed!", "info");
            }

            if (window.analytics && typeof window.analytics.trackHintUsed === 'function') {
                window.analytics.trackHintUsed({ type: 'clue_reveal', word: word.answer });
            }

            this.renderCluePanel(word);
            this.updateWordsOverview();
            this._saveState();
        } finally {
            this.isProcessingReveal = false;
        }
    }

    /**
     * Reveal Answer for current active word (or next unsolved word) - Strictly 1 per level
     */
    handleRevealCurrentWord() {
        if (this.revealUsed) {
            if (window.notifications) {
                window.notifications.show("Only 1 reveal allowed per level!", "warning");
            }
            return;
        }

        let word = this.words.find(w => w.id === this.activeWordId && !w.isSolved);
        if (!word) {
            word = this.words.find(w => !w.isSolved);
        }
        if (!word) {
            if (window.notifications) {
                window.notifications.show("All words in this puzzle are already solved!", "info");
            }
            return;
        }

        // Mark reveal as used for this level and update button UI
        this.revealUsed = true;
        this.updateRevealButtonState();

        // 1. Reveal clue flag so definition and Medindia link are unlocked
        word.clueRevealed = true;

        // 2. Mark word as solved
        word.isSolved = true;
        word.userAnswer = word.answer;
        this.activeWordId = word.id;

        // 3. Fill the letters into the grid cells with animation
        this.fillWordOnGrid(word, true);

        // Check if revealing this word frees a trapped butterfly
        this.checkAndReleaseButterfly(word);

        // 4. Play audio effect
        if (window.audioManager && window.audioManager.playSound) {
            window.audioManager.playSound('wordComplete');
        }

        // 5. Score handling
        if (!this.scoredWordIds) this.scoredWordIds = new Set();
        if (!this.scoredWordIds.has(word.id)) {
            this.scoredWordIds.add(word.id);
            const pts = window.scoring ? window.scoring.calculateWordScore(word.length) : 30;
            if (window.scoring) window.scoring.addScore(pts);
            this.scoreAdded += pts;
        }

        // 6. Check row completions
        this.checkRowCompletions();

        // 7. Update UI panels
        this.renderCluePanel(word);
        this.updateProgressUI();
        this.updateWordsOverview();
        this._saveState();

        if (window.notifications) {
            window.notifications.show(`✓ Answer Revealed: ${word.answer}`, "success");
        }

        // 8. Mascot reaction
        if (window.app && typeof window.app.setMascotState === 'function') {
            window.app.setMascotState('happy');
            setTimeout(() => window.app.setMascotState('idle'), 2000);
        }

        // 9. If all words are solved, complete puzzle!
        const allSolved = this.words.every(w => w.isSolved);
        if (allSolved && !this.isCompleted) {
            this.destroyHintRain();
            setTimeout(() => this.puzzleCompleted(), 400);
        } else if (!allSolved && !this.isCompleted) {
            this.advanceToNextWord();
        }
    }

    handleRevealAnswer() {
        this.handleRevealCurrentWord();
    }

    updateRevealButtonState() {
        const btn = this.container ? this.container.querySelector('#btn-reveal-word-hc') : document.getElementById('btn-reveal-word-hc');
        if (!btn) return;
        if (this.revealUsed) {
            btn.disabled = true;
            btn.setAttribute('aria-disabled', 'true');
            btn.title = 'Reveal already used for this level';
            btn.innerHTML = '<span>Revealed (0 left)</span>';
            btn.classList.add('disabled');
        } else {
            btn.disabled = false;
            btn.removeAttribute('aria-disabled');
            btn.title = 'Reveal current word (1 reveal per level)';
            btn.innerHTML = '<span>Reveal Word</span>';
            btn.classList.remove('disabled');
        }
    }

    /* -------------------------------------------------------------
     * Fancy Substack Clue Popup Modal ("A Fancy Thing")
     * ------------------------------------------------------------- */
    openFancyClueModal(word = null) {
        if (!word) {
            word = this.activeBonusWord || this.words.find(w => w.id === this.activeWordId);
        }
        if (!word || (!word.clueRevealed && !word.isSolved)) return;

        let modalOverlay = this.container ? this.container.querySelector('#hc-fancy-modal-overlay') : document.getElementById('hc-fancy-modal-overlay');
        if (!modalOverlay) {
            modalOverlay = document.createElement('div');
            modalOverlay.id = 'hc-fancy-modal-overlay';
            modalOverlay.className = 'hc-fancy-modal-overlay hidden';
            (this.container || document.body).appendChild(modalOverlay);
        }

        const category = word.category || this.category || (this.puzzleData ? this.puzzleData.category : 'General');
        const direction = word.isBonus ? 'BONUS' : (word.direction === 'horizontal' ? 'ACROSS' : 'DOWN');
        const length = word.length || (word.answer ? word.answer.length : 5);

        let displayClue = (word.clue || word.definition || '').trim();
        let dbTerm = null;
        if (window.dataLoader && window.dataLoader.terms) {
            const rawAnswer = (word.answer || word.normalizedTerm || word.displayTerm || '').toUpperCase().trim();
            const cleanNorm = rawAnswer.replace(/[\s-]/g, '');
            dbTerm = window.dataLoader.terms.find(t => {
                const tNorm = (t.normalizedTerm || '').toUpperCase();
                const tDisp = (t.displayTerm || '').toUpperCase().trim();
                return tNorm === cleanNorm || tDisp === rawAnswer || tNorm === rawAnswer;
            });
            if (dbTerm && dbTerm.definition && !displayClue) {
                displayClue = dbTerm.definition.trim();
            }
        }

        const dashMatch = displayClue.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
        if (dashMatch && dashMatch[1] && dashMatch[1].trim().length > 3) {
            displayClue = dashMatch[1].trim();
        }
        if (displayClue.length > 0) {
            displayClue = displayClue.charAt(0).toUpperCase() + displayClue.slice(1);
        }

        const termName = (dbTerm ? dbTerm.displayTerm : null) || word.displayTerm || word.answer || word.normalizedTerm || '';
        const medindiaUrl = (dbTerm && dbTerm.medindiaUrl) || word.medindiaUrl || `https://www.medindia.net/glossary/${termName.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`;

        // Build letter boxes row showing current revealed/intersecting letters
        let lettersHtml = '';
        for (let i = 0; i < length; i++) {
            let currentFilled = '';
            if (word.row !== undefined && this.cellElements) {
                const r = word.direction === 'horizontal' ? word.row : word.row + i;
                const c = word.direction === 'horizontal' ? word.col + i : word.col;
                const cell = this.cellElements[r] && this.cellElements[r][c];
                const letterSpan = cell ? cell.querySelector('.hc-cell-letter') : null;
                currentFilled = letterSpan && letterSpan.textContent ? letterSpan.textContent : (word.isSolved ? word.answer[i] : '');
            } else {
                currentFilled = word.answer ? word.answer[i] : '';
            }
            
            lettersHtml += `
                <div class="hc-modal-letter-box ${currentFilled ? 'filled' : ''} ${word.isSolved ? 'solved' : ''}">
                    ${currentFilled || ''}
                </div>
            `;
        }

        modalOverlay.innerHTML = `
            <div class="hc-fancy-modal-card">
                <!-- Modal Header -->
                <div class="hc-fancy-modal-header">
                    <div class="flex items-center gap-2">
                        <span class="hc-dir-badge">${direction}</span>
                        <span class="hc-len-badge">${length} Letters</span>
                        <span class="hc-cat-badge">${category}</span>
                    </div>
                    <button class="hc-fancy-modal-close" onclick="window.hiddenClueUI.closeFancyClueModal()" title="Close">&times;</button>
                </div>

                <!-- Modal Body -->
                <div class="hc-fancy-modal-body">
                    <div class="flex items-center justify-between gap-3">
                        <h3 class="hc-fancy-modal-term">${word.isBonus ? `${termName} (Bonus)` : (word.isSolved ? termName : `${direction} Hint`)}</h3>
                        ${word.isBonus 
                            ? '<span class="hc-badge-solved">✓ Bonus (+100 Extra XP)</span>' 
                            : (word.isSolved 
                                ? '<span class="hc-badge-solved">✓ Solved</span>' 
                                : (word.clueRevealed ? '<span class="hc-badge-revealed">Clue Revealed</span>' : '<span class="hc-badge-hidden">Hidden</span>'))}
                    </div>

                    <!-- Letters Progress Boxes -->
                    <div class="hc-modal-letters-row">
                        ${lettersHtml}
                    </div>

                    <!-- Substack Quote Box: Definition & Meaning -->
                    <div class="hc-fancy-modal-quote">
                        <div class="hc-quote-label">CLINICAL CLUE & DEFINITION</div>
                        <p class="hc-quote-text">"${(word.isSolved || word.clueRevealed) ? (displayClue || 'Essential medical anatomical and clinical term.') : 'Clue is currently hidden. Connect the letters on the dial or reveal below.'}"</p>
                    </div>

                    <!-- Medindia Educational Link -->
                    ${(word.isSolved || word.isBonus) ? `
                        <div class="hc-fancy-modal-link-box">
                            <a href="${medindiaUrl}" target="_blank" rel="noopener noreferrer" class="hc-fancy-medindia-link" title="View ${termName} on Medindia">
                                <span>Click here to know more &rarr;</span>
                            </a>
                        </div>
                    ` : ''}
                </div>

                <!-- Footer Actions -->
                <div class="hc-fancy-modal-footer">
                    <button class="hc-btn-modal-close ml-auto" onclick="window.hiddenClueUI.closeFancyClueModal()">
                        <span>Got It</span>
                    </button>
                </div>
            </div>
        `;

        modalOverlay.classList.remove('hidden');
        modalOverlay.onclick = (e) => {
            if (e.target === modalOverlay) {
                this.closeFancyClueModal();
            }
        };
    }

    closeFancyClueModal() {
        const modalOverlay = this.container ? this.container.querySelector('#hc-fancy-modal-overlay') : document.getElementById('hc-fancy-modal-overlay');
        if (modalOverlay) {
            modalOverlay.classList.add('hidden');
        }
    }



    onWordSolved(word) {
        word.isSolved = true;
        word.userAnswer = word.answer;

        // Check if solving this word frees a trapped butterfly
        this.checkAndReleaseButterfly(word);

        for (let i = 0; i < word.length; i++) {
            const r = word.direction === 'horizontal' ? word.row : word.row + i;
            const c = word.direction === 'horizontal' ? word.col + i : word.col;
            const cell = this.cellElements[r][c];
            if (cell) {
                cell.classList.add('solved');
                cell.onclick = () => {
                    if (window.modalUI && window.modalUI.showDefinition) {
                        window.modalUI.showDefinition({
                            displayTerm: word.answer,
                            definition: word.clue,
                            category: this.puzzleData.category,
                            difficulty: this.puzzleData.difficulty || 'Medium'
                        });
                    }
                };
            }
        }

        if (!this.scoredWordIds) this.scoredWordIds = new Set();
        if (!this.scoredWordIds.has(word.id)) {
            this.scoredWordIds.add(word.id);
            const pts = window.scoring ? window.scoring.calculateWordScore(word.length) : 30;
            if (window.scoring) window.scoring.addScore(pts);
            this.scoreAdded += pts;
        }

        this.checkRowCompletions();
        this.updateProgressUI();
        this.updateWordsOverview();

        if (window.app && window.app.setMascotState) {
            window.app.setMascotState('happy');
            setTimeout(() => window.app.setMascotState('idle'), 2000);
        }

        const allSolved = this.words.every(w => w.isSolved);
        if (allSolved && !this.isCompleted) {
            setTimeout(() => this.puzzleCompleted(), 400);
        }
    }

    checkRowCompletions() {
        if (!this.scoredRowIndices) this.scoredRowIndices = new Set();
        if (!this.cellElements || !Array.isArray(this.cellElements)) return;
        for (let r = 0; r < this.cellElements.length; r++) {
            if (this.scoredRowIndices.has(r)) continue;
            let hasCells = false;
            let allSolved = true;
            for (let c = 0; c < (this.cellElements[r] ? this.cellElements[r].length : 0); c++) {
                const cell = this.cellElements[r] && this.cellElements[r][c];
                if (cell && !cell.classList.contains('blocked')) {
                    hasCells = true;
                    if (!cell.classList.contains('solved')) {
                        allSolved = false;
                        break;
                    }
                }
            }
            if (hasCells && allSolved) {
                this.scoredRowIndices.add(r);
                const rowPts = (window.scoring && typeof window.scoring.calculateRowScore === 'function') ? window.scoring.calculateRowScore() : 25;
                if (window.scoring && typeof window.scoring.addScore === 'function') window.scoring.addScore(rowPts);
                this.scoreAdded += rowPts;
            }
        }
    }

    updateProgressUI() {
        const totalWords = this.words.length;
        const solvedCount = this.words.filter(w => w.isSolved).length;
        const progressPct = Math.round((solvedCount / totalWords) * 100);

        const textEl = this.container ? this.container.querySelector('#hc-progress-text') : document.getElementById('hc-progress-text');
        const barEl = this.container ? this.container.querySelector('#hc-progress-bar') : document.getElementById('hc-progress-bar');

        if (textEl) textEl.textContent = `${solvedCount} / ${totalWords} Words Solved`;
        if (barEl) barEl.style.width = `${progressPct}%`;

        const cluesCountEl = this.container ? this.container.querySelector('#hc-clues-count') : document.getElementById('hc-clues-count');
        const totalCluesEl = this.container ? this.container.querySelector('#hc-total-clues-count') : document.getElementById('hc-total-clues-count');
        if (cluesCountEl) cluesCountEl.textContent = solvedCount;
        if (totalCluesEl) totalCluesEl.textContent = totalWords;
        const progressFill = this.container ? this.container.querySelector('#hc-clues-progress-fill') : document.getElementById('hc-clues-progress-fill');
        if (progressFill) progressFill.style.width = `${progressPct}%`;
    }

    /* -------------------------------------------------------------
     * Puzzle Completion & Modal
     * ------------------------------------------------------------- */
    puzzleCompleted() {
        if (this.isCompleted) return;
        this.isCompleted = true;

        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        const category = (this.puzzleData && this.puzzleData.category) || this.category || 'Anatomy';
        const levelNum = (this.puzzleData && this.puzzleData.levelNumber) || this.levelNumber || 1;

        if (window.analytics) {
            if (typeof window.analytics.trackPuzzleCompleted === 'function') {
                window.analytics.trackPuzzleCompleted({ category, level: levelNum, isDaily: this.isDaily });
            }
            if (typeof window.analytics.trackLevelCompleted === 'function') {
                window.analytics.trackLevelCompleted({ category, level: levelNum });
            }
        }

        // Persist level progress in standard storage
        try {
            if (window.levelProgress && typeof window.levelProgress.recordCompletion === 'function') {
                const userId = window.levelProgress.getCurrentUserId();
                window.levelProgress.recordCompletion(userId, category, levelNum, 'hidden_clue');
            } else {
                const completedLevels = window.storage.get(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, {}) || {};
                completedLevels[`${category}_${levelNum}_hidden-clue`] = true;
                completedLevels[`${category}_${levelNum}_hidden_clue`] = true;
                completedLevels[`${category}_${levelNum}`] = true;
                window.storage.set(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, completedLevels);
            }
            
            // Clear current in-progress puzzle state
            window.storage.remove(window.GAME_CONFIG.STORAGE_KEYS.HIDDEN_CLUE_STATE);
            if (window.storage && typeof window.storage.set === 'function') {
                window.storage.set('mwq_initial_puzzle_completed', true);
                window.storage.set('mwq_initial_puzzle_completed_date', new Date().toISOString());
            }
        } catch (e) {
            console.warn("Could not save completed level:", e);
        }

        // Complete daily challenge & update streak if daily puzzle
        if (this.isDaily) {
            if (window.streakManager && typeof window.streakManager.completeDailyChallenge === 'function') {
                window.streakManager.completeDailyChallenge();
            }
        } else if (window.streakManager && typeof window.streakManager.recordActivity === 'function') {
            window.streakManager.recordActivity();
        }

        // Award completion score bonus (+200 XP - Idempotent)
        let puzzleBonus = (window.scoring && typeof window.scoring.calculatePuzzleCompletionScore === 'function') ? window.scoring.calculatePuzzleCompletionScore() : 200;
        if (!this.puzzleCompletionAwarded) {
            this.puzzleCompletionAwarded = true;
            if (window.scoring) {
                window.scoring.addScore(puzzleBonus);
            }
            this.scoreAdded += puzzleBonus;
            this.updateXPDisplay();
        }

        // Learn terms in dictionary
        if (window.dictionary) {
            this.words.forEach(w => {
                if (w.normalizedTerm) {
                    window.dictionary.learnTerm(w.normalizedTerm, category);
                }
            });
        }

        // Name and age are in Settings. After the first level only one box is shown: sign up or keep playing (game-ads.js).
        // Trigger Achievement Engine
        let unlockedAchievements = [];
        try {
            if (window.achievementEngine && !this.isDaily) {
                unlockedAchievements = window.achievementEngine.onLevelCompleted(category, levelNum, 'hidden_clue', this.cluesRevealedCount === 0);
            }
        } catch (err) {
            console.error("Achievement hook error in hidden-clue:", err);
        }

        // Display results modal
        this.showLevelCompleteModal(category, levelNum, puzzleBonus, unlockedAchievements);
    }

    renderCategoryCompleteView(container, category) {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        container.innerHTML = `
            <div class="max-w-2xl mx-auto my-12 p-8 bg-white rounded-3xl border border-slate-200 shadow-xl text-center font-calibri">
                <div class="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 text-[#0084ff] flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <h2 class="text-2xl font-black text-slate-900 mb-2 font-heading">Category Complete</h2>
                <p class="text-sm text-slate-600 mb-6">All available levels in ${category} have been completed.</p>
                <div class="flex items-center justify-center gap-4">
                    <button class="px-6 py-3 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors" onclick="window.app.navigate('dashboard')">Dashboard</button>
                    <button class="px-6 py-3 rounded-xl font-bold text-sm bg-[#0084ff] hover:bg-[#0070db] text-white transition-colors" onclick="const t = window.app.getNextLevelTarget('${category}', 4); window.app.navigate('hidden-clue', { category: t.category, level: t.level })">Next Category</button>
                </div>
            </div>
        `;
    }

    renderGameCompleteView(container) {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        const badge = (window.achievementEngine && typeof window.achievementEngine.getAllBadges === 'function')
            ? (window.achievementEngine.getAllBadges().find(b => b.id === 'game_master') || { id: 'game_master', isEarned: true, tier: 'legendary' })
            : { id: 'game_master', isEarned: true, tier: 'legendary' };
        const badgeVisual = (window.achievementModals && typeof window.achievementModals.renderCircularCompletionBadge === 'function')
            ? window.achievementModals.renderCircularCompletionBadge(badge)
            : ((window.achievementModals && typeof window.achievementModals.renderBadgeSVG === 'function')
                ? window.achievementModals.renderBadgeSVG(badge, 'large mb-2')
                : '');

        if (window.modalUI && window.modalUI.fireConfetti) {
            window.modalUI.fireConfetti();
        }

        container.innerHTML = `
            <div class="max-w-xl mx-auto my-8 p-8 bg-white rounded-3xl border border-slate-200 shadow-2xl text-center font-calibri animate-scale-up">
                <div class="mb-5 flex flex-col items-center justify-center">
                    ${badgeVisual}
                </div>
                <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-6 text-center">
                    <p class="text-sm font-semibold text-slate-700 leading-relaxed">
                        Congratulations! You have completed all 16 levels across the clinical curriculum and mastered the entire Medical Word Quest!
                    </p>
                    <div class="mt-3 pt-3 border-t border-slate-200 flex items-center justify-around text-xs font-black text-slate-600">
                        <div><span class="text-slate-400 block text-[10px] uppercase font-bold">TOTAL LEVELS</span>16 / 16</div>
                        <div class="h-6 w-px bg-slate-200"></div>
                        <div><span class="text-slate-400 block text-[10px] uppercase font-bold">MASTERY</span>100% COMPLETE</div>
                        <div class="h-6 w-px bg-slate-200"></div>
                        <div><span class="text-slate-400 block text-[10px] uppercase font-bold">BADGE</span>GAME MASTER</div>
                    </div>
                </div>
                <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button class="w-full sm:flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-colors" onclick="window.app.navigate('dashboard')">
                        Dashboard
                    </button>
                    <button class="w-full sm:flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-1.5 transition-all transform hover:-translate-y-0.5 cursor-pointer" onclick="window.openAchievementDetail('game_master')">
                        <span>Share</span>
                    </button>
                </div>
            </div>
        `;
    }

    showLevelCompleteModal(category, levelNum, puzzleBonus, unlockedAchievements = []) {
        const finalElapsedSeconds = this.elapsedSeconds;
        const mins = Math.floor(finalElapsedSeconds / 60).toString().padStart(2, '0');
        const secs = (finalElapsedSeconds % 60).toString().padStart(2, '0');

        const container = document.createElement('div');
        container.id = 'hc-level-complete-modal';
        container.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4';

        const termsHtml = this.words.map(w => {
            const termName = w.displayTerm || w.normalizedTerm || w.term || w.answer || '';
            const safeDef = (w.definition || w.clue || '').replace(/"/g, '&quot;');
            
            // Resolve Medindia URL
            let medindiaUrl = w.medindiaUrl;
            if (!medindiaUrl && window.dataLoader && window.dataLoader.terms) {
                const cleanNorm = termName.toUpperCase().replace(/[\s-]/g, '');
                const dbTerm = window.dataLoader.terms.find(t => {
                    const tNorm = (t.normalizedTerm || '').toUpperCase().replace(/[\s-]/g, '');
                    const tDisp = (t.displayTerm || t.term || '').toUpperCase().replace(/[\s-]/g, '');
                    return tNorm === cleanNorm || tDisp === cleanNorm;
                });
                if (dbTerm && dbTerm.medindiaUrl) {
                    medindiaUrl = dbTerm.medindiaUrl;
                }
            }
            if (!medindiaUrl) {
                const slug = termName.toLowerCase().replace(/[^a-z0-9]/g, '');
                medindiaUrl = `https://www.medindia.net/glossary/${slug}.htm`;
            }

            return `
            <div class="p-3 bg-white border border-slate-200/90 rounded-2xl text-xs space-y-1.5 shadow-xs hover:border-[#0084ff]/40 hover:shadow-sm transition-all border-l-4 border-l-[#0084ff]">
                <div class="flex items-start justify-between gap-3">
                    <span class="font-extrabold text-slate-900 shrink-0 select-none uppercase tracking-wide text-xs">${termName}</span>
                    <div class="text-slate-600 italic flex-1 min-w-0 text-right text-[11px] leading-relaxed" title="${safeDef}">
                        <span>${w.definition || w.clue || ''}</span>
                    </div>
                </div>
                <div class="flex items-center justify-end pt-1 border-t border-slate-100">
                    <a href="${medindiaUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-[11px] font-bold text-[#0084ff] hover:text-[#0066cc] hover:underline transition-all cursor-pointer" title="Learn more about ${termName} on Medindia">
                        <span>Click here to know more</span>
                        <span class="text-xs">&rarr;</span>
                    </a>
                </div>
            </div>
        `;
        }).join('');

        const lvl = parseInt(levelNum || this.levelNumber || 1, 10);
        const difficulty = (this.puzzleData && this.puzzleData.difficulty && this.puzzleData.difficulty !== 'Daily Challenge')
            ? this.puzzleData.difficulty
            : (lvl <= 10 ? 'Easy' : (lvl <= 16 ? 'Intermediate' : (lvl <= 21 ? 'Advanced' : 'Expert')));

        container.innerHTML = `
            <div class="bg-white rounded-3xl p-5 sm:p-7 max-w-sm sm:max-w-md w-full shadow-2xl border border-slate-100/90 animate-scale-up font-calibri text-slate-900 mx-auto">
                <div class="text-center mb-4">
                    <div class="relative w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-2.5 flex items-center justify-center">
                        <div class="absolute inset-0 rounded-2xl bg-emerald-400/20 animate-ping opacity-60"></div>
                        <div class="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 text-2xl sm:text-3xl font-black">
                            ✓
                        </div>
                    </div>
                    <h2 class="text-2xl sm:text-3xl font-black text-slate-900 font-heading tracking-tight mb-2">Level Complete!</h2>
                    
                    <!-- Clean wrap-safe metadata badges for mobile & desktop -->
                    <div class="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-full mb-3 px-1">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/90 text-slate-700 text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap">${category}</span>
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-[#0084ff] text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap">Level ${levelNum}</span>
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap">${difficulty}</span>
                        ${this.isDaily ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap">${window.dailyPuzzleManager ? window.dailyPuzzleManager.getFormattedDate() : ''}</span>` : ''}
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2.5 sm:gap-3 mb-4">
                    <div class="p-3 sm:p-3.5 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/90 to-sky-100/80 text-center shadow-xs">
                        <span class="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider block mb-0.5">★ XP EARNED</span>
                        <span class="text-lg sm:text-xl font-black text-blue-900">+${this.scoreAdded} XP</span>
                    </div>
                    <div class="p-3 sm:p-3.5 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-green-100/80 text-center shadow-xs">
                        <span class="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider block mb-0.5">⏱ TIME TAKEN</span>
                        <span class="text-lg sm:text-xl font-black text-emerald-900">${mins}:${secs}</span>
                    </div>
                </div>

                <div class="mb-4 max-h-48 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                    <div class="flex items-center justify-between mb-1.5 px-1">
                        <span class="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">LEARNED CONCEPTS</span>
                        <span class="text-[10px] font-bold text-slate-400">${this.words.length} Terms</span>
                    </div>
                    ${termsHtml}
                </div>

                <div class="space-y-2.5 w-full">
                    <button id="btn-hc-next-level" class="w-full py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-[#0084ff] to-[#0066cc] hover:from-[#0070db] hover:to-[#0055b3] active:scale-[0.99] text-white font-extrabold text-sm sm:text-base shadow-xl shadow-blue-500/25 transition-all text-center cursor-pointer flex items-center justify-center gap-2">
                        <span>Next Level</span>
                        <span class="text-lg">&rarr;</span>
                    </button>
                    
                    <div class="grid grid-cols-2 gap-2">
                        <button id="btn-hc-leaderboard" type="button" class="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 active:scale-98 text-amber-800 border border-amber-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs" title="View Clinical Leaderboard">
                            <span>🏆 Leaderboard</span>
                        </button>
                        <button id="btn-hc-share-challenge" type="button" class="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 border border-slate-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs" title="Challenge Friends by Copying Game URL">
                            <span class="share-icon">🔗</span>
                            <span class="share-label">Challenge Friend</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(container);

        if (window.modalUI && window.modalUI.fireConfetti) {
            window.modalUI.fireConfetti();
        }

        // Leaderboard & Challenge Friends listeners
        const btnLb = container.querySelector('#btn-hc-leaderboard');
        if (btnLb) {
            btnLb.onclick = () => {
                if (window.leaderboardUI && typeof window.leaderboardUI.showLeaderboard === 'function') {
                    window.leaderboardUI.showLeaderboard();
                }
            };
        }

        const btnShare = container.querySelector('#btn-hc-share-challenge');
        if (btnShare) {
            btnShare.onclick = () => {
                const challengeMsg = `🧠 Medical Word Challenge! I just completed Level ${levelNum} (${category}) with +${this.scoreAdded} XP in ${mins}:${secs} on MedWord! Can you beat my clinical score? Play here: ${window.location.origin || 'https://www.medindia.net'}`;
                if (window.leaderboardUI && typeof window.leaderboardUI.copyGameUrl === 'function') {
                    window.leaderboardUI.copyGameUrl(challengeMsg);
                }
                const lbl = btnShare.querySelector('.share-label');
                const ico = btnShare.querySelector('.share-icon');
                if (lbl) lbl.textContent = '✓ Copied!';
                if (ico) ico.textContent = '✅';
                btnShare.classList.remove('bg-slate-100', 'text-slate-700');
                btnShare.classList.add('bg-emerald-50', 'text-emerald-700', 'border-emerald-300');
                setTimeout(() => {
                    if (lbl) lbl.textContent = 'Challenge Friend';
                    if (ico) ico.textContent = '🔗';
                    btnShare.classList.remove('bg-emerald-50', 'text-emerald-700', 'border-emerald-300');
                    btnShare.classList.add('bg-slate-100', 'text-slate-700');
                }, 2500);
            };
        }

        const currentCat = this.category || (this.puzzleData ? this.puzzleData.category : 'Anatomy');
        const currentLvl = parseInt(this.levelNumber, 10) || 1;

        const btnNext = container.querySelector('#btn-hc-next-level');
        if (btnNext) {
            btnNext.addEventListener('click', () => {
                container.remove();
                try {
                    localStorage.setItem('mwq_mobile_play_started', 'true');
                    sessionStorage.setItem('mwq_mobile_play_started', 'true');
                } catch(e) {}

                if (window.storage && typeof window.storage.set === 'function') {
                    window.storage.set('mwq_initial_puzzle_completed', true);
                    window.storage.set('mwq_initial_puzzle_completed_date', new Date().toISOString());
                }

                if (this.isDaily) {
                    if (window.streakManager && typeof window.streakManager.completeDailyPuzzle === 'function') {
                        window.streakManager.completeDailyPuzzle();
                    }
                }

                // Sequential level progression: Next sequential level
                const nextTarget = (window.app && typeof window.app.getNextOrderedTarget === 'function')
                    ? window.app.getNextOrderedTarget()
                    : (window.levelProgress && typeof window.levelProgress.getNextOrderedTarget === 'function')
                        ? window.levelProgress.getNextOrderedTarget()
                        : { category: currentCat, level: currentLvl + 1, levelNumber: currentLvl + 1 };

                if (nextTarget.isGameComplete) {
                    this.renderGameCompleteView(this.container);
                    return;
                }

                const nextLvl = nextTarget.level || (currentLvl + 1);
                const nextCat = nextTarget.category || (window.dataLoader && window.dataLoader.getLevel(nextLvl) ? window.dataLoader.getLevel(nextLvl).theme : currentCat);

                window.app.navigate('hidden-clue', { category: nextCat, level: nextLvl, levelNumber: nextLvl, isDaily: false, reload: true });
            });
        }
    }

    showBonusWordModal(bonusObj, bonusPts, onContinue) {
        const oldModal = document.getElementById('hc-bonus-word-modal');
        if (oldModal) oldModal.remove();

        const modalOverlay = document.createElement('div');
        modalOverlay.id = 'hc-bonus-word-modal';
        modalOverlay.className = 'fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto font-calibri select-none';

        const termDisplay = bonusObj.displayTerm || bonusObj.answer || '';
        const definition = bonusObj.definition || bonusObj.clue || 'A recognized clinical medical term outside the main grid.';
        const category = bonusObj.category || 'Medical Concept';
        const medUrl = bonusObj.medindiaUrl || `https://www.medindia.net/glossary/${termDisplay.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`;

        modalOverlay.innerHTML = `
            <div id="hc-bonus-card" class="bg-white rounded-3xl p-6 sm:p-8 max-w-sm sm:max-w-md w-full shadow-2xl border border-slate-100 animate-scale-up font-calibri text-slate-900 mx-auto text-center relative pointer-events-auto">
                <!-- Celebratory Icon Badge -->
                <div class="relative w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 flex items-center justify-center">
                    <div class="absolute inset-0 rounded-3xl bg-amber-400/25 animate-ping opacity-60"></div>
                    <div class="relative w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-500 text-white flex items-center justify-center shadow-xl shadow-amber-500/35 text-3xl sm:text-4xl font-black">
                        ⭐
                    </div>
                </div>

                <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-black uppercase tracking-wider mb-2.5">
                    <span>BONUS WORD DISCOVERED</span>
                </div>

                <!-- Prominent Bonus Word -->
                <h2 class="text-2xl sm:text-3xl font-black text-slate-900 font-heading tracking-tight mb-2 uppercase break-words">
                    ${termDisplay}
                </h2>

                <!-- XP Reward Pill -->
                <div class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black uppercase mb-4 shadow-2xs">
                    <span>★ +${bonusPts} BONUS XP</span>
                </div>

                <!-- Medical Concept Clue / Definition Card -->
                <div class="p-4 bg-slate-50/90 rounded-2xl border border-slate-200/80 mb-5 text-left">
                    <div class="flex items-center justify-between mb-1.5">
                        <span class="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">${category}</span>
                        <span class="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">Medical Term</span>
                    </div>
                    <p class="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                        ${definition}
                    </p>
                    <div class="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-end">
                        <a href="${medUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-[11px] font-bold text-[#0084ff] hover:text-[#0066cc] hover:underline cursor-pointer" title="Learn more on Medindia">
                            <span>Read Medindia Glossary</span>
                            <span class="text-xs">&rarr;</span>
                        </a>
                    </div>
                </div>

                <!-- Continue Button -->
                <button id="btn-bonus-word-continue" type="button" class="w-full py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-[#0084ff] to-[#0066cc] hover:from-[#0070db] hover:to-[#0055b3] active:scale-[0.99] text-white font-extrabold text-sm sm:text-base shadow-xl shadow-blue-500/25 transition-all text-center cursor-pointer flex items-center justify-center gap-2">
                    <span>Continue</span>
                    <span class="text-lg">&rarr;</span>
                </button>
            </div>
        `;

        document.body.appendChild(modalOverlay);

        const cardEl = modalOverlay.querySelector('#hc-bonus-card');
        this.spawnCelebrationBurst(cardEl || modalOverlay, true);

        if (window.modalUI && typeof window.modalUI.fireConfetti === 'function') {
            window.modalUI.fireConfetti();
        }

        const continueBtn = modalOverlay.querySelector('#btn-bonus-word-continue');
        let isHandled = false;
        if (continueBtn) {
            continueBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isHandled) return;
                isHandled = true;
                modalOverlay.remove();
                if (typeof onContinue === 'function') {
                    onContinue();
                }
            });
        }
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        const timerEl = document.getElementById('hc-timer');

        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
            if (timerEl) {
                const m = Math.floor(this.elapsedSeconds / 60).toString().padStart(2, '0');
                const s = (this.elapsedSeconds % 60).toString().padStart(2, '0');
                timerEl.textContent = `${m}:${s}`;
            }
        }, 1000);
    }

    _handleScoreUpdate(e) {
        const score = e && e.detail && typeof e.detail.score === 'number'
            ? e.detail.score
            : (window.scoring ? window.scoring.getScore() : 0);
        this.updateXPDisplay(score);

        const activeWord = this.words ? this.words.find(w => w.id === this.activeWordId) : null;
        if (activeWord) {
            this.renderCluePanel(activeWord);
        }
    }

    updateXPDisplay(score = null) {
        const currentXP = typeof score === 'number'
            ? score
            : (window.scoring ? window.scoring.getScore() : 0);

        const valEl = document.getElementById('hc-xp-val');
        if (valEl) {
            valEl.textContent = currentXP;
            const chip = (typeof valEl.closest === 'function' ? valEl.closest('.hc-xp-badge') : null) || valEl.parentElement;
            if (chip && chip.classList) {
                chip.classList.add('pulse');
                setTimeout(() => chip.classList.remove('pulse'), 400);
            }
        }

        const navScoreEl = document.getElementById('nav-user-score') || document.getElementById('nav-user-xp');
        if (navScoreEl) {
            navScoreEl.textContent = `${currentXP}`;
        }
    }

    updateCreditsDisplay(balance = null) {
        this.updateXPDisplay();
    }

    _saveState() {
        if (!this.puzzleData || this.isCompleted) return;

        const state = {
            version: '20260917_v20_letterwheel',
            puzzleId: this.puzzleData.id,
            category: this.puzzleData.category,
            levelNumber: this.puzzleData.levelNumber || 1,
            elapsedSeconds: this.elapsedSeconds,
            cluesRevealedCount: this.cluesRevealedCount,
            revealUsed: !!this.revealUsed,
            activeWordId: this.activeWordId,
            activeDirection: this.activeDirection,
            bonusWordsFound: this.bonusWordsFound ? Array.from(this.bonusWordsFound) : [],
            words: this.words.map(w => ({
                id: w.id,
                userAnswer: w.userAnswer || '',
                clueRevealed: w.clueRevealed,
                isSolved: w.isSolved
            }))
        };

        window.storage.set(window.GAME_CONFIG.STORAGE_KEYS.HIDDEN_CLUE_STATE, state);
    }

    _loadSavedState() {
        const saved = window.storage.get(window.GAME_CONFIG.STORAGE_KEYS.HIDDEN_CLUE_STATE, null);
        if (!saved || saved.version !== '20260917_v20_letterwheel' || saved.puzzleId !== this.puzzleData.id) return;

        this.elapsedSeconds = saved.elapsedSeconds || 0;
        this.cluesRevealedCount = saved.cluesRevealedCount || 0;
        if (saved.revealUsed !== undefined) this.revealUsed = !!saved.revealUsed;
        if (saved.activeWordId) this.activeWordId = saved.activeWordId;
        if (saved.activeDirection) this.activeDirection = saved.activeDirection;
        if (Array.isArray(saved.bonusWordsFound)) {
            this.bonusWordsFound = new Set(saved.bonusWordsFound);
        }

        if (Array.isArray(saved.words)) {
            saved.words.forEach(sw => {
                const w = this.words.find(item => item.id === sw.id);
                if (w) {
                    w.userAnswer = sw.userAnswer || '';
                    w.clueRevealed = !!sw.clueRevealed;
                    w.isSolved = !!sw.isSolved;
                }
            });
        }
    }

    changeCategoryRandomly() {
        const allCats = window.dataLoader ? window.dataLoader.getAllCategories() : [];
        if (!allCats || allCats.length <= 1) return;
        
        const otherCats = allCats.filter(c => c !== this.category);
        const nextCat = otherCats[Math.floor(Math.random() * otherCats.length)];
        
        window.app.navigate('hidden-clue', { category: nextCat, level: 1 });
    }

    showChangeCategoryModal() {
        const allCats = window.dataLoader ? window.dataLoader.getAllCategories() : [];
        if (!allCats || allCats.length === 0) return;

        const categoryMeta = {
            'Abbreviations': { icon: '' },
            'Anatomy': { icon: '' },
            'Diseases': { icon: '' },
            'Drugs': { icon: '' },
            'Genetics': { icon: '' },
            'Human Body': { icon: '' },
            'Investigations': { icon: '' },
            'Medical Conditions': { icon: '' },
            'Microbiology': { icon: '' },
            'Nutrition': { icon: '' },
            'Pathology': { icon: '' },
            'Physiology': { icon: '' },
            'Procedures': { icon: '' },
            'Symptoms': { icon: '' }
        };

        const existingModal = document.getElementById('hc-change-cat-modal');
        if (existingModal) existingModal.remove();

        const modalOverlay = document.createElement('div');
        modalOverlay.id = 'hc-change-cat-modal';
        modalOverlay.className = 'fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-fade-in';
        
        modalOverlay.innerHTML = `
            <div class="bg-surface rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-surface-variant shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <h3 class="text-xl sm:text-2xl font-heading font-black text-on-surface">Change Medical Specialty</h3>
                    </div>
                    <button id="hc-close-cat-modal" class="w-8 h-8 rounded-full bg-surface-variant/80 hover:bg-surface-variant flex items-center justify-center text-on-surface font-black text-base cursor-pointer">✕</button>
                </div>

                <!-- Instant Random Roll Action -->
                <button id="hc-random-cat-btn" class="w-full bg-gradient-to-r from-primary to-secondary text-white py-3.5 px-4 rounded-2xl font-black text-sm hover:opacity-95 shadow-md flex items-center justify-center gap-2 transform active:scale-95 transition-all cursor-pointer">
                    <span>Roll Random Specialty</span>
                </button>

                <div class="flex items-center gap-3">
                    <div class="flex-1 h-px bg-surface-variant"></div>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Or Select Specialty</span>
                    <div class="flex-1 h-px bg-surface-variant"></div>
                </div>

                <!-- Grid of All 14 Categories -->
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    ${allCats.map(cat => {
                        const isCurrent = cat === this.category;
                        return `
                            <button class="hc-cat-select-btn p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${isCurrent ? 'bg-primary/10 border-primary text-primary font-black ring-2 ring-primary/20' : 'bg-background hover:bg-surface-variant/50 border-surface-variant text-on-surface font-bold'}"
                                    data-category="${cat}">
                                <span class="text-xs truncate font-bold">${cat}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        document.body.appendChild(modalOverlay);

        const closeBtn = modalOverlay.querySelector('#hc-close-cat-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => modalOverlay.remove());
        }

        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) modalOverlay.remove();
        });

        const randomBtn = modalOverlay.querySelector('#hc-random-cat-btn');
        if (randomBtn) {
            randomBtn.addEventListener('click', () => {
                modalOverlay.remove();
                this.changeCategoryRandomly();
            });
        }

        const catBtns = modalOverlay.querySelectorAll('.hc-cat-select-btn');
        catBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const selectedCat = btn.dataset.category;
                modalOverlay.remove();
                if (selectedCat !== this.category) {
                    window.app.navigate('hidden-clue', { category: selectedCat, level: 1 });
                }
            });
        });
    }

    /* -------------------------------------------------------------
     * CHANGE 1: Auto-advance & Manual Skip (Skipping Solved Words)
     * ------------------------------------------------------------- */
    advanceToNextWord() {
        if (this._autoAdvanceTimer) {
            clearTimeout(this._autoAdvanceTimer);
            this._autoAdvanceTimer = null;
        }
        if (!this.words || this.words.length === 0) return;

        const currentIdx = this.words.findIndex(w => w.id === this.activeWordId);
        let nextWord = null;
        // Search next words in circular order, skipping solved words
        for (let step = 1; step <= this.words.length; step++) {
            const candidate = this.words[(currentIdx + step) % this.words.length];
            if (candidate && !candidate.isSolved) {
                nextWord = candidate;
                break;
            }
        }
        if (!nextWord) {
            nextWord = this.words.find(w => !w.isSolved);
        }

        if (nextWord) {
            this.selectWordForClue(nextWord.id);
            this.focusActiveWordInput();
        }
    }

    focusActiveWordInput() {
        const input = document.getElementById('hc-keyboard-input');
        if (input) {
            try {
                input.focus();
            } catch (e) {}
        }
    }

    /* -------------------------------------------------------------
     * CHANGE 2: Pure CSS Emoji Celebration Bursts
     * ------------------------------------------------------------- */
    spawnCelebrationBurst(anchorElOrWord, isBonus = false) {
        let container = document.getElementById('hc-emoji-burst-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'hc-emoji-burst-container';
            container.setAttribute('aria-hidden', 'true');
            document.body.appendChild(container);
        }

        // Cap total on-screen particles at ~30; drop oldest if exceeding
        const count = isBonus ? Math.floor(Math.random() * 5) + 14 : Math.floor(Math.random() * 5) + 8; // 8-12 regular, 14-18 bonus
        const currentParticles = Array.from(container.querySelectorAll('.hc-burst-particle'));
        if (currentParticles.length + count > 30) {
            const removeCount = (currentParticles.length + count) - 30;
            for (let i = 0; i < removeCount && i < currentParticles.length; i++) {
                if (currentParticles[i].parentNode) {
                    currentParticles[i].parentNode.removeChild(currentParticles[i]);
                }
            }
        }

        // Determine anchor area bounds: modal card if provided, otherwise grid area
        let minX = window.innerWidth * 0.15;
        let maxX = window.innerWidth * 0.85;
        let minY = window.innerHeight * 0.15;
        let maxY = window.innerHeight * 0.55;

        if (anchorElOrWord && anchorElOrWord.nodeType === 1 && typeof anchorElOrWord.getBoundingClientRect === 'function') {
            const elRect = anchorElOrWord.getBoundingClientRect();
            if (elRect.width > 20 && elRect.height > 20) {
                minX = Math.max(10, elRect.left + 10);
                maxX = Math.min(window.innerWidth - 10, elRect.right - 10);
                minY = Math.max(10, elRect.top + 10);
                maxY = Math.min(window.innerHeight - 10, elRect.bottom - 10);
            }
        } else {
            const gridBoard = document.getElementById('hc-grid-board') || document.querySelector('.hc-grid-pane');
            let gridRect = gridBoard ? gridBoard.getBoundingClientRect() : null;
            if (gridRect && gridRect.width > 50 && gridRect.height > 50) {
                minX = gridRect.left + 16;
                maxX = gridRect.right - 16;
                minY = gridRect.top + 16;
                maxY = gridRect.bottom - 16;
            }
        }

        const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (isReducedMotion) {
            const singleEmoji = document.createElement('span');
            singleEmoji.className = `hc-burst-particle ${isBonus ? 'bonus' : ''}`;
            singleEmoji.textContent = isBonus ? '⭐' : '👍';
            singleEmoji.style.left = `${Math.round((minX + maxX) / 2)}px`;
            singleEmoji.style.top = `${Math.round((minY + maxY) / 2)}px`;
            if (isBonus) singleEmoji.style.fontSize = '2.4rem';
            container.appendChild(singleEmoji);
            setTimeout(() => {
                if (singleEmoji.parentNode) singleEmoji.parentNode.removeChild(singleEmoji);
            }, isBonus ? 1600 : 1100);
            return;
        }

        const bonusEmojiPool = ['💥', '⭐', '✨', '🏆', '🎉'];

        for (let i = 0; i < count; i++) {
            const p = document.createElement('span');
            p.className = `hc-burst-particle ${isBonus ? 'bonus' : ''}`;
            p.textContent = isBonus ? bonusEmojiPool[Math.floor(Math.random() * bonusEmojiPool.length)] : '👍';
            if (isBonus) p.style.fontSize = '2.4rem';

            // Random position distributed all over the grid area
            const spawnX = Math.random() * (maxX - minX) + minX;
            const spawnY = Math.random() * (maxY - minY) + minY;

            const maxSpreadX = isBonus ? 180 : 100;
            const maxSpreadY = isBonus ? -190 : -120;
            const randX = (Math.random() * 2 - 1) * maxSpreadX;
            const randY = (Math.random() * 0.7 + 0.3) * maxSpreadY;
            const randRot = (Math.random() * 2 - 1) * (isBonus ? 55 : 40);
            const duration = isBonus ? (Math.random() * 300 + 1700) : (Math.random() * 400 + 1000);
            const delay = Math.random() * 160;

            p.style.left = `${Math.round(spawnX)}px`;
            p.style.top = `${Math.round(spawnY)}px`;
            p.style.setProperty('--x', `${Math.round(randX)}px`);
            p.style.setProperty('--y', `${Math.round(randY)}px`);
            p.style.setProperty('--rot', `${Math.round(randRot)}deg`);
            p.style.setProperty('--duration', `${Math.round(duration)}ms`);
            p.style.setProperty('--delay', `${Math.round(delay)}ms`);

            p.addEventListener('animationend', () => {
                if (p.parentNode) p.parentNode.removeChild(p);
            });
            setTimeout(() => {
                if (p.parentNode) p.parentNode.removeChild(p);
            }, duration + delay + 200);

            container.appendChild(p);
        }
    }

    /* -------------------------------------------------------------
     * DESKTOP 12-SECOND RAIN FLOW STREAM & MOBILE 5-LIFELINE SYSTEM
     * ------------------------------------------------------------- */
    initHintRain() {
        this.destroyHintRain();
        this.renderHintRainStream();
    }

    renderHintRainStream() {
        const track = document.getElementById('hc-rain-track');
        if (!track) return;

        const unsolvedWords = this.words ? this.words.filter(w => !w.isSolved) : [];
        if (unsolvedWords.length === 0) {
            track.innerHTML = `
                <div class="hc-rain-all-solved">
                    <span class="hc-solved-icon">🩺✨</span>
                    <span class="hc-solved-title">All Diagnostic Clues Solved!</span>
                    <span class="hc-solved-subtitle">Incredible medical vocabulary mastery.</span>
                </div>
            `;
            track.style.animation = 'none';
            return;
        }

        const renderCardHtml = (word, index) => {
            let cleanClue = (word.clue || word.definition || word.hint || '').trim();
            if (typeof window.cleanClueText === 'function') cleanClue = window.cleanClueText(cleanClue);
            const dashMatch = cleanClue.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
            if (dashMatch && dashMatch[1] && dashMatch[1].trim().length > 3) cleanClue = dashMatch[1].trim();
            if (cleanClue.length > 0) cleanClue = cleanClue.charAt(0).toUpperCase() + cleanClue.slice(1);
            if (!cleanClue) cleanClue = 'Clinical medical diagnostic terminology clue.';

            const dir = word.direction === 'vertical' ? 'DOWN' : 'ACROSS';
            const len = `${word.length || (word.answer ? word.answer.length : 5)} Letters`;

            return `
                <div class="hc-rain-card" data-word-id="${word.id}" title="Click to select this word on the grid">
                    <div class="hc-rain-card-header">
                        <span class="hc-rain-card-bulb">💡</span>
                        <span class="hc-rain-card-num">${word.wordNumber || (index + 1)}</span>
                        <span class="hc-rain-card-dir ${dir.toLowerCase()}">${dir}</span>
                        <span class="hc-rain-card-len">${len}</span>
                    </div>
                    <div class="hc-rain-card-clue" title="${cleanClue.replace(/"/g, '&quot;')}">"${cleanClue}"</div>
                </div>
            `;
        };

        // The stream is two equal halves that loop. One half must be at least as tall as the panel, otherwise the
        // clues stop short of the bottom (that happened with few clues, and got worse after every found word).
        const oneSet = unsolvedWords.map(renderCardHtml).join('');
        track.style.animation = 'none';
        track.innerHTML = `<div class="hc-rain-half">${oneSet}</div>`;
        const viewport = track.parentElement;
        const half = track.firstElementChild;
        const setHeight = half.offsetHeight;
        this._rainVisible = setHeight > 0;
        const repeats = setHeight > 0 ? Math.max(1, Math.ceil((viewport.clientHeight + 12) / setHeight)) : 1;
        half.innerHTML = oneSet.repeat(repeats);
        const clone = half.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);

        // Same speed for any number of clues, and always moving again after a word is found.
        const distance = half.offsetHeight || 480;
        void track.offsetWidth;
        track.style.animation = `hcRainCascade ${Math.max(8, distance / 34).toFixed(1)}s linear infinite`;
        track.style.animationPlayState = '';

        // Refit when the panel changes size (rotation, window resize, a hidden panel that becomes visible)
        if (!this._rainObserver && window.ResizeObserver) {
            let lastHeight = viewport.clientHeight;
            this._rainObserver = new ResizeObserver(() => {
                if (Math.abs(viewport.clientHeight - lastHeight) < 8 && this._rainVisible) return;
                lastHeight = viewport.clientHeight;
                if (lastHeight > 0) this.renderHintRainStream();
            });
            this._rainObserver.observe(viewport);
        }

        if (!track._clueClicks) {
            track._clueClicks = true;
            track.addEventListener('click', (e) => {
                const card = e.target.closest('.hc-rain-card');
                const wId = card && card.getAttribute('data-word-id');
                if (wId) this.selectWordForClue(wId, false);
            });
        }
    }

    updateHintRain(targetWord = null) {
        this.renderHintRainStream();
    }

    /* -------------------------------------------------------------
     * MOBILE FLOATING 💡 BUTTON & 5-LIFELINE HINT MODAL
     * ------------------------------------------------------------- */
    handleMobileHintFabClick() {
        if (this.hintLifelines > 0) {
            this.hintLifelines--;
            this.updateMobileHintFabUI();
            this.openMobileHintsModal(false);
        } else {
            this.openMobileHintsModal(true); // 0 lifelines remaining (depleted state)
        }
    }

    updateMobileHintFabUI() {
        const countEl = document.getElementById('hc-fab-lifeline-count');
        if (countEl) {
            countEl.textContent = this.hintLifelines;
        }
        const fabBtn = document.getElementById('hc-mobile-hint-fab');
        if (fabBtn) {
            if (this.hintLifelines === 0) {
                fabBtn.classList.add('depleted');
                fabBtn.setAttribute('title', 'Hint Lifelines Depleted (0/5)');
            } else {
                fabBtn.classList.remove('depleted');
                fabBtn.setAttribute('title', `Reveal Hints (${this.hintLifelines} Lifelines Left)`);
            }
        }
    }

    openMobileHintsModal(isDepleted = false) {
        const modal = document.getElementById('hc-mobile-hints-modal');
        if (!modal) return;
        const body = document.getElementById('hc-mobile-hints-body');
        const heartsEl = document.getElementById('hc-modal-hearts');
        const textEl = document.getElementById('hc-modal-lifelines-text');

        // Render hearts: e.g. ❤️❤️❤️❤️🖤
        const currentHearts = Math.max(0, this.hintLifelines);
        const lostHearts = Math.max(0, 5 - currentHearts);
        const heartsStr = '❤️'.repeat(currentHearts) + '🖤'.repeat(lostHearts);
        if (heartsEl) heartsEl.textContent = heartsStr;
        if (textEl) textEl.textContent = `${this.hintLifelines}/5 Left`;

        if (!body) return;

        if (isDepleted || this.hintLifelines < 0) {
            body.innerHTML = `
                <div class="hc-mobile-depleted-state">
                    <div class="hc-depleted-icon">💔</div>
                    <h4 class="hc-depleted-title">Lifelines Depleted (0/5)</h4>
                    <p class="hc-depleted-msg">You have used all 5 hint chances for this level! Lifelines are depleted, so no more hints can be revealed. Use your medical knowledge to crack the remaining puzzle words!</p>
                    <button type="button" class="btn btn-primary hc-depleted-btn" id="btn-more-hints">🎁 Get 2 more hints</button>
                    <button type="button" class="hc-depleted-link" id="btn-close-depleted-hints">No thanks, keep playing</button>
                </div>
            `;
            const closeBtn = body.querySelector('#btn-close-depleted-hints');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => this.closeMobileHintsModal());
            }
            // Out of hints: a short rewarded ad gives 2 more. When no ad is available they are free, once per level.
            const moreBtn = body.querySelector('#btn-more-hints');
            if (moreBtn) {
                const canGive = () => (window.MiGameAds && window.MiGameAds.ready()) || this._freeHintsLevel !== this.levelNumber;
                moreBtn.hidden = !canGive();
                moreBtn.addEventListener('click', () => {
                    const give = () => { this.hintLifelines = 2; this.closeMobileHintsModal(); this.handleMobileHintFabClick(); };
                    const free = () => { if (this._freeHintsLevel === this.levelNumber) return; this._freeHintsLevel = this.levelNumber; give(); };
                    if (window.MiGameAds) window.MiGameAds.offerReward({ name: 'extra_hints', title: 'Need more hints?', text: 'Watch a short ad to get 2 more hints for this level.', button: '▶ Watch ad, get 2 hints', onReward: give, onDecline() {}, onNoAd: free });
                    else free();
                });
            }
        } else {
            const allWords = this.words || [];
            let html = `
                <div class="hc-mobile-hints-notice">
                    <span class="hc-notice-tag">💡 HINT REVEALED</span>
                    <span class="hc-notice-text">1 Lifeline used (${this.hintLifelines} remaining). All level hints:</span>
                </div>
                <div class="hc-mobile-hints-list">
            `;

            allWords.forEach((w, idx) => {
                let cleanClue = (w.clue || w.definition || w.hint || '').trim();
                if (typeof window.cleanClueText === 'function') cleanClue = window.cleanClueText(cleanClue);
                const dashMatch = cleanClue.match(/^(?:.*?)(?:[\u2014\u2013]|--|\s+-\s+)(.*)$/);
                if (dashMatch && dashMatch[1] && dashMatch[1].trim().length > 3) cleanClue = dashMatch[1].trim();
                if (cleanClue.length > 0) cleanClue = cleanClue.charAt(0).toUpperCase() + cleanClue.slice(1);
                if (!cleanClue) cleanClue = 'Clinical medical terminology clue.';

                const dir = w.direction === 'vertical' ? 'DOWN' : 'ACROSS';
                const len = `${w.length || (w.answer ? w.answer.length : 5)} Letters`;
                const isSolved = !!w.isSolved;
                html += `
                    <div class="hc-mobile-hint-card ${isSolved ? 'solved' : ''}" data-word-id="${w.id}">
                        <div class="hc-mobile-hint-top">
                            <span class="hc-mobile-hint-num">${w.wordNumber || (idx + 1)}</span>
                            <span class="hc-mobile-hint-dir ${dir.toLowerCase()}">${dir}</span>
                            <span class="hc-mobile-hint-len">${len}</span>
                            ${isSolved ? '<span class="hc-mobile-hint-solved-badge">✓ SOLVED</span>' : ''}
                        </div>
                        <div class="hc-mobile-hint-clue">"${cleanClue}"</div>
                        ${isSolved ? `<div class="hc-mobile-hint-answer">Answer: <strong>${w.answer}</strong></div>` : ''}
                    </div>
                `;
            });

            html += `</div>`;
            body.innerHTML = html;

            body.querySelectorAll('.hc-mobile-hint-card').forEach(card => {
                card.addEventListener('click', () => {
                    const wId = card.getAttribute('data-word-id');
                    if (wId) {
                        this.selectWordForClue(wId, false);
                        this.closeMobileHintsModal();
                    }
                });
            });
        }

        // Moving the sheet to <body> keeps it inside the screen: an animated or transformed parent would shift it down.
        if (modal.parentElement !== document.body) document.body.appendChild(modal);
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
        body.scrollTop = 0;
    }

    closeMobileHintsModal() {
        const modal = document.getElementById('hc-mobile-hints-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
        }
    }

    destroyHintRain() {
        if (this._hintInterval) {
            clearInterval(this._hintInterval);
            this._hintInterval = null;
        }
        if (this._rainObserver) {
            this._rainObserver.disconnect();
            this._rainObserver = null;
        }
    }

    /* -------------------------------------------------------------
     * BUTTERFLY 🦋 BONANZA SYSTEM (5 BUTTERFLIES = +500 BONUS XP)
     * ------------------------------------------------------------- */
    initLevelButterfly() {
        try {
            this.butterflyCount = parseInt(localStorage.getItem('mwq_butterflies_collected') || '0', 10);
            if (isNaN(this.butterflyCount)) this.butterflyCount = 0;
        } catch(e) {
            this.butterflyCount = 0;
        }

        let lastBfLevel = -999;
        try {
            lastBfLevel = parseInt(localStorage.getItem('mwq_last_butterfly_level') || '-999', 10);
        } catch(e) {}

        const currLevel = this.levelNumber || 1;

        // Rule: each level has at most 1 butterfly, no consecutive levels can have a butterfly, and appears in random levels
        let hasButterfly = false;
        if (currLevel !== lastBfLevel + 1) {
            if (currLevel === 1) {
                hasButterfly = true; // Level 1 always introduces the butterfly
            } else {
                hasButterfly = Math.random() < 0.6; // Random level appearance
            }
        }

        if (hasButterfly && this.words && this.words.length > 0) {
            const unsolved = this.words.filter(w => !w.isSolved);
            const wordsPool = unsolved.length > 0 ? unsolved : this.words;

            // Collect all starter letter coordinates so butterfly NEVER hides a starter/hint letter
            const forbiddenCoords = new Set();
            if (Array.isArray(this.starterLetters)) {
                this.starterLetters.forEach(st => forbiddenCoords.add(`${st.row},${st.col}`));
            }

            // Find all eligible unrevealed, non-blocked cells on the grid
            const candidates = [];
            wordsPool.forEach(w => {
                for (let i = 0; i < w.length; i++) {
                    const r = w.direction === 'horizontal' ? w.row : w.row + i;
                    const c = w.direction === 'horizontal' ? w.col + i : w.col;
                    const key = `${r},${c}`;
                    if (forbiddenCoords.has(key)) continue;

                    // Must strictly be an active letter cell on the grid
                    if (!this.grid || !this.grid[r] || !this.grid[r][c]) continue;

                    // Check if another word intersects this cell
                    const isIntersection = this.words.filter(ow => {
                        for (let j = 0; j < ow.length; j++) {
                            const or = ow.direction === 'horizontal' ? ow.row : ow.row + j;
                            const oc = ow.direction === 'horizontal' ? ow.col + j : ow.col;
                            if (or === r && oc === c) return true;
                        }
                        return false;
                    }).length > 1;

                    const isWordStart = (i === 0) || this.words.some(ow => ow.row === r && ow.col === c);
                    candidates.push({
                        wordId: w.id,
                        charIndex: i,
                        row: r,
                        col: c,
                        isWordStart,
                        isIntersection
                    });
                }
            });

            // Priority: Non-intersecting and non-start cell (so butterfly box belongs strictly to this particular word)
            const p1 = candidates.filter(cand => !cand.isIntersection && !cand.isWordStart);
            const p2 = candidates.filter(cand => !cand.isIntersection);
            const p3 = candidates.filter(cand => !cand.isWordStart);
            const finalCandidates = p1.length > 0 ? p1 : (p2.length > 0 ? p2 : (p3.length > 0 ? p3 : candidates));

            if (finalCandidates.length > 0) {
                const chosen = finalCandidates[Math.floor(Math.random() * finalCandidates.length)];
                this.levelButterfly = {
                    wordId: chosen.wordId,
                    charIndex: chosen.charIndex,
                    row: chosen.row,
                    col: chosen.col,
                    isReleased: false
                };
                try {
                    localStorage.setItem('mwq_last_butterfly_level', String(currLevel));
                } catch(e) {}
            } else {
                this.levelButterfly = null;
            }
        } else {
            this.levelButterfly = null;
        }
    }

    relocateButterflyToEmptyBox() {
        if (!this.levelButterfly || this.levelButterfly.isReleased || !this.words) return;
        const unsolved = this.words.filter(w => !w.isSolved);
        const wordsPool = unsolved.length > 0 ? unsolved : this.words;

        const forbiddenCoords = new Set();
        if (Array.isArray(this.starterLetters)) {
            this.starterLetters.forEach(st => forbiddenCoords.add(`${st.row},${st.col}`));
        }

        const candidates = [];
        wordsPool.forEach(w => {
            for (let i = 0; i < w.length; i++) {
                const r = w.direction === 'horizontal' ? w.row : w.row + i;
                const c = w.direction === 'horizontal' ? w.col + i : w.col;
                if (forbiddenCoords.has(`${r},${c}`)) continue;

                // Must be a valid letter box in the grid
                if (!this.grid || !this.grid[r] || !this.grid[r][c]) continue;

                const cell = this.cellElements && this.cellElements[r] && this.cellElements[r][c];
                if (cell) {
                    if (cell.classList.contains('blocked')) continue;
                    const letter = cell.querySelector('.hc-cell-letter')?.textContent;
                    if (letter && letter.trim().length > 0) continue;
                }

                const isIntersection = this.words.filter(ow => {
                    for (let j = 0; j < ow.length; j++) {
                        const or = ow.direction === 'horizontal' ? ow.row : ow.row + j;
                        const oc = ow.direction === 'horizontal' ? ow.col + j : ow.col;
                        if (or === r && oc === c) return true;
                    }
                    return false;
                }).length > 1;

                const isStart = (i === 0) || this.words.some(ow => ow.row === r && ow.col === c);
                candidates.push({ wordId: w.id, charIndex: i, row: r, col: c, isStart, isIntersection });
            }
        });

        const p1 = candidates.filter(c => !c.isIntersection && !c.isStart);
        const p2 = candidates.filter(c => !c.isIntersection);
        const p3 = candidates.filter(c => !c.isStart);
        const finalPool = p1.length > 0 ? p1 : (p2.length > 0 ? p2 : (p3.length > 0 ? p3 : candidates));

        if (finalPool.length > 0) {
            const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
            this.levelButterfly.wordId = chosen.wordId;
            this.levelButterfly.charIndex = chosen.charIndex;
            this.levelButterfly.row = chosen.row;
            this.levelButterfly.col = chosen.col;
        } else {
            this.levelButterfly = null;
        }
    }

    rearrangeCompactPattern() {
        if (!window.puzzleGenerator || !this.words || this.words.length === 0) return;
        const rawWords = this.words.map(w => ({
            normalizedTerm: w.answer || w.normalizedTerm,
            displayTerm: w.displayTerm || w.term || w.answer,
            category: w.category,
            hint: w.clue || w.definition,
            definition: w.clue || w.definition,
            length: w.length || (w.answer ? w.answer.length : 5),
            medindiaUrl: w.medindiaUrl
        }));
        const newCrossword = window.puzzleGenerator.generateCrossword(rawWords);
        if (newCrossword && newCrossword.placements && newCrossword.placements.length === rawWords.length) {
            this.grid = newCrossword.grid;
            this.gridSize = newCrossword.grid.length;
            this.words = newCrossword.placements.map((p) => {
                const norm = (p.wordObj.normalizedTerm || p.wordObj.answer || '').toUpperCase().trim();
                const origWord = this.words.find(w => {
                    const wNorm = (w.answer || w.normalizedTerm || '').toUpperCase().trim();
                    return wNorm === norm || (w.id && w.id === p.wordObj.id);
                }) || p.wordObj;
                return {
                    ...origWord,
                    direction: p.direction,
                    row: p.y,
                    col: p.x,
                    x: p.x,
                    y: p.y,
                    length: (origWord.answer || norm).length
                };
            });

            // Re-assign clean 1-based sequential numbers
            let currentNumber = 1;
            const cellNumberMap = new Map();
            this.words.forEach((w) => {
                const cellKey = `${w.row},${w.col}`;
                if (cellNumberMap.has(cellKey)) {
                    w.wordNumber = cellNumberMap.get(cellKey);
                } else {
                    w.wordNumber = currentNumber;
                    cellNumberMap.set(cellKey, currentNumber);
                    currentNumber++;
                }
            });

            // Re-sync starter letters to newly positioned words
            if (Array.isArray(this.starterLetters) && this.starterLetters.length > 0) {
                this.starterLetters = this.starterLetters.map(st => {
                    const matchedWord = this.words.find(w => w.answer.includes(st.letter));
                    if (matchedWord) {
                        const letterIdx = matchedWord.answer.indexOf(st.letter);
                        const newR = matchedWord.direction === 'horizontal' ? matchedWord.row : matchedWord.row + letterIdx;
                        const newC = matchedWord.direction === 'horizontal' ? matchedWord.col + letterIdx : matchedWord.col;
                        return { ...st, row: newR, col: newC };
                    }
                    return st;
                });
            }

            // CRITICAL: Re-sync butterfly position to the new grid coordinates of its word
            if (this.levelButterfly && !this.levelButterfly.isReleased) {
                const bfWord = this.words.find(w => w.id === this.levelButterfly.wordId);
                if (bfWord && !bfWord.isSolved) {
                    const cIdx = (typeof this.levelButterfly.charIndex === 'number' && this.levelButterfly.charIndex < bfWord.length)
                        ? this.levelButterfly.charIndex
                        : 1;
                    this.levelButterfly.charIndex = cIdx;
                    this.levelButterfly.row = bfWord.direction === 'horizontal' ? bfWord.row : bfWord.row + cIdx;
                    this.levelButterfly.col = bfWord.direction === 'horizontal' ? bfWord.col + cIdx : bfWord.col;
                } else {
                    this.initLevelButterfly();
                }
            }

            this.renderGrid();
        }
    }

    checkAndReleaseButterfly(completedWord) {
        if (!this.levelButterfly || this.levelButterfly.isReleased || !completedWord) return;

        // Check if the completed word is the assigned butterfly word OR covers the butterfly's cell
        const isTargetWord = this.levelButterfly.wordId === completedWord.id;
        let coversCell = false;
        if (typeof this.levelButterfly.row === 'number' && typeof this.levelButterfly.col === 'number') {
            for (let i = 0; i < completedWord.length; i++) {
                const wr = completedWord.direction === 'horizontal' ? completedWord.row : completedWord.row + i;
                const wc = completedWord.direction === 'horizontal' ? completedWord.col + i : completedWord.col;
                if (wr === this.levelButterfly.row && wc === this.levelButterfly.col) {
                    coversCell = true;
                    break;
                }
            }
        }

        if (isTargetWord || coversCell) {
            this.levelButterfly.isReleased = true;
            const r = this.levelButterfly.row;
            const c = this.levelButterfly.col;
            let cellEl = this.cellElements && this.cellElements[r] && this.cellElements[r][c];
            if (!cellEl) {
                cellEl = document.querySelector('.has-butterfly') || document.querySelector('.hc-cell-butterfly')?.parentElement;
            }

            if (cellEl) {
                cellEl.classList.remove('has-butterfly');
                this.triggerRealisticButterflyFlight(cellEl);
            } else {
                this.triggerRealisticButterflyFlight(document.getElementById('hc-grid-board') || document.body);
            }

            // Remove any trapped butterfly icons from all cells
            document.querySelectorAll('.hc-cell-butterfly').forEach(el => {
                el.style.opacity = '0';
                setTimeout(() => { try { el.remove(); } catch(e) {} }, 80);
            });
            document.querySelectorAll('.has-butterfly').forEach(el => el.classList.remove('has-butterfly'));

            this.butterflyCount = (this.butterflyCount || 0) + 1;
            try {
                localStorage.setItem('mwq_butterflies_collected', this.butterflyCount);
            } catch(e) {}
            this.updateButterflyUI();

            if (window.notifications && typeof window.notifications.show === 'function') {
                window.notifications.show(`🦋 Butterfly Released! (${this.butterflyCount}/5 Collected)`, 'success');
            }

            if (window.audioManager && typeof window.audioManager.playSound === 'function') {
                window.audioManager.playSound('butterflyRelease');
            }

            if (this.butterflyCount >= 5) {
                const bonusXP = 500;
                if (window.scoring && typeof window.scoring.addScore === 'function') {
                    window.scoring.addScore(bonusXP);
                }
                this.scoreAdded = (this.scoreAdded || 0) + bonusXP;
                this.updateXPDisplay();
                setTimeout(() => {
                    this.showButterflyRewardModal();
                    this.butterflyCount = 0;
                    try {
                        localStorage.setItem('mwq_butterflies_collected', '0');
                    } catch(e) {}
                    this.updateButterflyUI();
                }, 800);
            }
        }
    }

    updateButterflyUI() {
        const mobileCount = document.getElementById('hc-fab-butterfly-count');
        if (mobileCount) {
            mobileCount.textContent = `${this.butterflyCount}/5`;
        }
        const desktopCount = document.getElementById('hc-desktop-butterfly-text');
        if (desktopCount) {
            desktopCount.textContent = `${this.butterflyCount}/5`;
        }
        const fabBtn = document.getElementById('hc-mobile-butterfly-fab');
        if (fabBtn) {
            fabBtn.setAttribute('title', `Butterflies Collected (${this.butterflyCount}/5) - Click to view Bonus Points`);
        }
    }

    triggerRealisticButterflyFlight(cellEl) {
        if (!cellEl) return;
        const rect = cellEl.getBoundingClientRect();
        const startX = rect.left + rect.width / 2;
        const startY = rect.top + rect.height / 2;

        // Remove trapped butterfly from cell immediately
        const trappedBf = cellEl.querySelector('.hc-cell-butterfly');
        if (trappedBf) {
            trappedBf.style.opacity = '0';
            setTimeout(() => {
                try { trappedBf.remove(); } catch(e) {}
            }, 80);
        }

        // Create detached realistic flying butterfly element
        const flyer = document.createElement('div');
        flyer.className = 'hc-realistic-flying-butterfly';
        flyer.style.left = `${startX}px`;
        flyer.style.top = `${startY}px`;

        flyer.innerHTML = `
            <div class="hc-butterfly-wing-wrap">
                <span class="hc-butterfly-emoji">🦋</span>
            </div>
            <div class="hc-butterfly-sparkle-trail">✨</div>
        `;

        document.body.appendChild(flyer);

        // Remove after 3.4 seconds (realistic flight duration)
        setTimeout(() => {
            if (flyer && flyer.parentNode) {
                flyer.remove();
            }
        }, 3500);
    }

    openButterflyModal() {
        const modal = document.getElementById('hc-butterfly-modal');
        if (!modal) return;
        const body = document.getElementById('hc-butterfly-modal-body');
        if (!body) return;

        const count = this.butterflyCount || 0;
        const remaining = Math.max(0, 5 - count);

        let slotsHtml = '';
        for (let i = 0; i < 5; i++) {
            if (i < count) {
                slotsHtml += `
                    <div class="hc-butterfly-slot collected">
                        <span class="hc-slot-icon">🦋</span>
                        <span class="hc-slot-num">${i + 1}</span>
                    </div>
                `;
            } else {
                slotsHtml += `
                    <div class="hc-butterfly-slot empty">
                        <span class="hc-slot-empty-icon">⬜</span>
                        <span class="hc-slot-num">${i + 1}</span>
                    </div>
                `;
            }
        }

        body.innerHTML = `
            <div class="hc-butterfly-sanctuary-content">
                <div class="hc-butterfly-sanctuary-header">
                    <p class="hc-sanctuary-title">Collect 5 butterflies to earn <strong>+500 Bonus XP</strong>!</p>
                </div>

                <div class="hc-butterfly-slots-grid">
                    ${slotsHtml}
                </div>

                <div class="hc-butterfly-progress-bar-wrap">
                    <div class="hc-butterfly-progress-info">
                        <span>${count} / 5 Collected</span>
                        <span>${remaining === 0 ? 'Ready to Claim!' : `${remaining} more needed`}</span>
                    </div>
                    <div class="hc-butterfly-progress-track">
                        <div class="hc-butterfly-progress-fill" style="width: ${(count / 5) * 100}%"></div>
                    </div>
                </div>

                <div class="hc-butterfly-guide">
                    <div class="hc-guide-item">
                        <span class="hc-guide-icon">🦋</span>
                        <span>Find butterflies caught in crossword grid cells.</span>
                    </div>
                    <div class="hc-guide-item">
                        <span class="hc-guide-icon">✨</span>
                        <span>Solve the word to set the butterfly free.</span>
                    </div>
                    <div class="hc-guide-item">
                        <span class="hc-guide-icon">🎁</span>
                        <span>Every 5 butterflies collected awards <strong>+500 Bonus XP</strong>!</span>
                    </div>
                </div>

                <button type="button" class="btn btn-primary w-full hc-sanctuary-close-btn" id="btn-close-sanctuary">Got it, Keep Playing</button>
            </div>
        `;

        const closeBtn = body.querySelector('#btn-close-sanctuary');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeButterflyModal());
        }

        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
    }

    closeButterflyModal() {
        const modal = document.getElementById('hc-butterfly-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
        }
    }

    showButterflyRewardModal() {
        const modal = document.getElementById('hc-butterfly-modal');
        if (!modal) return;
        const body = document.getElementById('hc-butterfly-modal-body');
        if (!body) return;

        body.innerHTML = `
            <div class="hc-butterfly-reward-celebration">
                <div class="hc-reward-sparkles">🦋✨🎉✨🦋</div>
                <h3 class="hc-reward-title">5 Butterflies Collected!</h3>
                <div class="hc-reward-xp-pill">+500 BONUS XP AWARDED!</div>
                <p class="hc-reward-desc">Incredible work! You completed the butterfly cycle and liberated 5 trapped butterflies across clinical puzzles. Your bonus points have been added to your score!</p>
                <button type="button" class="btn btn-primary w-full hc-sanctuary-close-btn" id="btn-claim-butterfly-reward">Awesome!</button>
            </div>
        `;

        const claimBtn = body.querySelector('#btn-claim-butterfly-reward');
        if (claimBtn) {
            claimBtn.addEventListener('click', () => {
                this.closeButterflyModal();
            });
        }

        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');

        if (window.audioManager && window.audioManager.playSound) {
            window.audioManager.playSound('levelComplete');
        }
    }
}

// Global Singleton Instance
window.hiddenClueUI = new HiddenClueUI();
