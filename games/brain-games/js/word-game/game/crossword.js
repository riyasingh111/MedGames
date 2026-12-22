// js/game/crossword.js

class CrosswordUI {
    constructor() {
        this.levelData = null;
        this.puzzleData = null;
        this.gridSize = 15;
        this.cellElements = []; // 2D array of input DOM elements
        this.isDaily = false;
        this.completedMainWords = new Set();
        this.scoreAdded = 0;
        this.activeX = 0;
        this.activeY = 0;
        this.activePlacement = null;
        this.activeClueIndex = 0;
        this.levelNumber = 1;
        this.category = 'General';
        this.timerInterval = null;
        this.elapsedSeconds = 0;
        this.startTime = null;
        this.isCompleted = false;
        this.cachedWordLetters = null;
    }

    render(container, params = {}) {
        this.container = container;
        this.isDaily = !!params.isDaily;
        
        if (this.isDaily) {
            this.puzzleData = window.dailyPuzzleManager.getTodayPuzzle();
            if (this.puzzleData && this.puzzleData.error) {
                container.innerHTML = `<div class="p-8 text-center"><h2 class="text-xl font-black text-error mb-4">Error: ${this.puzzleData.error}</h2><button class="btn btn-primary" onclick="window.app.navigate('dashboard')">Back to Dashboard</button></div>`;
                return;
            }
            this.levelNumber = 5; // Daily puzzle default difficulty level (Intermediate)
            this.category = 'Daily Puzzle';
            window.wordValidator.setLevelContext(
                this.puzzleData.placements.map(p => p.wordObj), 
                this.puzzleData.bonusWords, 
                this.puzzleData.expertWords
            );
        } else {
            const userId = (window.levelProgress && typeof window.levelProgress.getCurrentUserId === 'function')
                ? window.levelProgress.getCurrentUserId()
                : 'player_default';
            this.category = params.category || 'Anatomy';
            let requestedLevel = params.level ? parseInt(params.level, 10) : null;

            // Defensive Level Selection: Filter out completed levels
            if (window.levelProgress) {
                const uncompleted = window.levelProgress.getUncompletedLevelsForCategory(userId, this.category);
                if (uncompleted.length === 0) {
                    if (window.levelProgress.isGameCompleted(userId)) {
                        this.renderGameCompleteView(container);
                    } else {
                        this.renderCategoryCompleteView(container, this.category);
                    }
                    return;
                }

                if (!requestedLevel || window.levelProgress.isLevelCompleted(userId, this.category, requestedLevel)) {
                    this.levelNumber = uncompleted[0];
                } else {
                    this.levelNumber = requestedLevel;
                }
            } else {
                this.levelNumber = requestedLevel || 1;
            }

            this.levelData = window.levelGenerator.generateLevel(this.category, this.levelNumber);
            
            if (this.levelData.error) {
                container.innerHTML = `<div class="p-8 text-center"><h2 class="text-xl font-black text-error mb-4">Error: ${this.levelData.error}</h2><button class="btn btn-primary" onclick="window.app.navigate('level-select')">Back to Levels</button></div>`;
                return;
            }
            
            this.puzzleData = window.puzzleGenerator.generateCrossword(this.levelData.mainWords);
            window.wordValidator.setLevelContext(this.levelData.mainWords, this.levelData.bonusWords, this.levelData.expertWords);
        }

        this.gridSize = this.puzzleData.grid.length;
        this.completedMainWords.clear();
        this.scoreAdded = 0;
        this.isCompleted = false;
        this.startTime = Date.now();
        this.elapsedSeconds = 0;
        this.cachedWordLetters = null;
        
        this.stopTimer();

        this.buildUI(container, params);
        this.renderGrid();
        this.renderCluesList();
        
        // Select first word/placement by default
        if (this.puzzleData.placements && this.puzzleData.placements.length > 0) {
            const firstPlacement = this.puzzleData.placements[0];
            this.selectPlacement(0, firstPlacement.x, firstPlacement.y);
        }

        this.startTimer();
    }

    buildUI(container, params) {
        const title = this.isDaily ? 'DAILY PUZZLE' : `${this.category.toUpperCase()} — LEVEL ${String(this.levelNumber).padStart(2, '0')}`;
        const score = window.scoring ? window.scoring.getScore() : 0;
        const streakInfo = window.streakManager ? window.streakManager.getStreakInfo() : { current: 0 };
        const diffBadge = window.difficultyEngine.getDifficultyBadge(this.levelNumber);
        
        container.innerHTML = `
            <div class="crossword-viewport font-body">
                <!-- 1. FIXED TOP HEADER -->
                <header class="cw-header">
                    <div class="cw-header-left">
                        <div class="cw-level-badge">
                            ${title}
                        </div>
                    </div>
                    
                    <div class="cw-header-center">
                        <div class="text-xs font-black text-primary sm:hidden">${title}</div>
                        <div class="text-[11px] font-bold text-on-surface-variant flex items-center gap-1.5">
                            <span class="text-amber-600 font-extrabold" id="cw-header-score">${score} XP</span>
                        </div>
                    </div>
                    
                    <div class="cw-header-right">
                        <div class="cw-timer-badge">
                            <span id="crossword-timer">00:00</span>
                        </div>
                    </div>
                </header>

                <!-- 2. THIN LEVEL PROGRESS BAR -->
                <div class="cw-progress-strip">
                    <div id="progress-bar-fill" class="cw-progress-fill" style="width: 0%;"></div>
                </div>

                <!-- 3. MAIN GAMEPLAY VIEWPORT (TWO-COLUMN DESKTOP / STACKED MOBILE) -->
                <div class="cw-gameplay-body">
                    
                    <!-- LEFT COLUMN: Grid & Suggested Letters -->
                    <div class="cw-left-pane">
                        <!-- Crossword Grid Board -->
                        <div class="cw-board-wrapper">
                            <div id="crossword-grid" class="cw-grid">
                                <!-- Grid populated by JS -->
                            </div>
                        </div>

                        <!-- Suggested Letters Bank (Stays visible in same viewport) -->
                        <div id="crossword-suggestion-box" class="cw-letter-bank-card">
                            <div class="cw-letter-bank-header">
                                <div class="cw-letter-bank-title">
                                    <span>Suggested Letters</span>
                                    <span class="text-[10px] text-slate-400 font-normal lowercase hidden sm:inline">(tap to fill grid)</span>
                                </div>
                                <div class="cw-letter-bank-actions">
                                    <button id="btn-cw-backspace" class="cw-tile-btn" title="Delete current letter">
                                        <span>⌫</span>
                                    </button>
                                </div>
                            </div>
                            
                            <!-- Suggested Tiles Container -->
                            <div id="crossword-suggested-tiles" class="cw-letter-tiles-container">
                                <!-- Populated dynamically -->
                            </div>
                        </div>
                    </div>

                    <!-- RIGHT COLUMN: Current Clue, Controls & Clue List -->
                    <div class="cw-right-pane">
                        
                        <!-- Prominent Current Clue Card -->
                        <div class="cw-current-clue-card">
                            <div class="cw-current-clue-header">
                                <div id="cw-active-direction" class="cw-current-clue-direction">
                                    <span class="material-symbols-outlined text-[18px]">navigation</span>
                                    <span id="cw-active-clue-title">1 ACROSS</span>
                                </div>
                                <div class="cw-clue-meta-badges">
                                    <span id="cw-diff-badge" class="cw-badge-diff ${diffBadge.colorClass}">${diffBadge.dots} ${diffBadge.label}</span>
                                    <span id="cw-length-badge" class="cw-badge-length">7 Letters</span>
                                </div>
                            </div>

                            <!-- Clue Description Text -->
                            <div id="cw-active-clue-text" class="cw-current-clue-text">
                                Loading clue description...
                            </div>

                            <!-- Clue Quick Navigation Bar -->
                            <div class="cw-clue-nav-bar">
                                <button id="btn-prev-clue" class="cw-clue-nav-btn" title="Previous Clue">
                                    <span>◀ Prev</span>
                                </button>
                                <span id="progress-text" class="text-xs font-bold text-slate-500">0 / ${this.puzzleData.placements.length} Solved</span>
                                <button id="btn-next-clue" class="cw-clue-nav-btn" title="Next Clue">
                                    <span>Next ▶</span>
                                </button>
                            </div>
                        </div>

                        <!-- Action Controls (Hint, Clear) -->
                        <div class="cw-actions-card">
                            <button id="btn-hint" class="cw-btn-hint" title="Reveal next letter (-50 XP)">
                                <span>HINT (-50 XP)</span>
                            </button>
                            <button id="btn-clear-cell" class="cw-btn-clear" title="Clear current cell">
                                <span>CLEAR CELL</span>
                            </button>
                        </div>

                        <!-- All Clues Scrollable List (Compact) -->
                        <div class="cw-clues-list-card">
                            <div class="cw-clues-list-header">
                                <span>All Clues</span>
                                <span>tap to select</span>
                            </div>
                            <div class="cw-clues-scroll-area" id="clues-list">
                                <!-- Populated dynamically -->
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Bottom Right End Game Action Button -->
                <button id="btn-end-game-cw" class="btn-end-game" title="End Game & Check Badge Progress">
                    <span>End Game</span>
                </button>
            </div>
        `;


        const endGameBtn = container.querySelector('#btn-end-game-cw');
        if (endGameBtn) {
            endGameBtn.addEventListener('click', () => {
                const solved = this.completedMainWords ? this.completedMainWords.size : 0;
                const total = this.puzzleData && this.puzzleData.placements ? this.puzzleData.placements.length : 1;
                if (window.modalUI && typeof window.modalUI.handleEndGame === 'function') {
                    window.modalUI.handleEndGame({
                        solvedCount: solved,
                        totalCount: total,
                        gameMode: 'crossword',
                        category: this.category,
                        level: this.levelNumber,
                        isDaily: this.isDaily
                    });
                }
            });
        }

        document.getElementById('btn-hint').addEventListener('click', () => this.useHint());
        document.getElementById('btn-clear-cell').addEventListener('click', () => this.handleSuggestionBackspace());

        const shuffleBtn = container.querySelector('#btn-cw-shuffle');
        if (shuffleBtn) shuffleBtn.addEventListener('click', () => this.shuffleSuggestedLetters());
        
        const bsBtn = container.querySelector('#btn-cw-backspace');
        if (bsBtn) bsBtn.addEventListener('click', () => this.handleSuggestionBackspace());

        const prevClueBtn = container.querySelector('#btn-prev-clue');
        if (prevClueBtn) prevClueBtn.addEventListener('click', () => this.navigateClue(-1));

        const nextClueBtn = container.querySelector('#btn-next-clue');
        if (nextClueBtn) nextClueBtn.addEventListener('click', () => this.navigateClue(1));

        if (!this._resizeHandler) {
            this._resizeHandler = () => {
                if (document.getElementById('crossword-grid')) {
                    this.updateGridCellSize();
                }
            };
            window.addEventListener('resize', this._resizeHandler);
        }

        if (window.analytics) {
            window.analytics.trackPuzzleStarted({ category: this.category, level: this.levelNumber, isDaily: this.isDaily });
            window.analytics.trackGameStarted({ mode: 'crossword', category: this.category, level: this.levelNumber });
        }
    }

    updateGridCellSize() {
        const gridEl = document.getElementById('crossword-grid');
        if (!gridEl || !this.gridSize) return;

        const wrapper = gridEl.closest('.cw-board-wrapper') || gridEl.parentElement;
        const wrapperW = wrapper && wrapper.clientWidth > 0 ? wrapper.clientWidth : 460;
        const wrapperH = wrapper && wrapper.clientHeight > 0 ? wrapper.clientHeight : 380;
        const pad = 12; // padding inside wrapper
        const availW = wrapperW - pad * 2;
        const availH = wrapperH - pad * 2;

        const cols = this.gridSize;
        const rows = this.gridSize;
        const gap = 3;

        const maxCellW = Math.floor((availW - (cols - 1) * gap) / cols);
        const maxCellH = Math.floor((availH - (rows - 1) * gap) / rows);
        const dynamicCellSize = Math.max(18, Math.min(maxCellW, maxCellH, 50));

        gridEl.style.setProperty('--cw-cell-size', `${dynamicCellSize}px`);
        gridEl.style.gridTemplateColumns = `repeat(${this.gridSize}, ${dynamicCellSize}px)`;
        gridEl.style.gridTemplateRows = `repeat(${this.gridSize}, ${dynamicCellSize}px)`;
        gridEl.style.gap = `${gap}px`;
        gridEl.style.width = 'fit-content';
        gridEl.style.height = 'fit-content';
        gridEl.style.margin = 'auto';

        // Scale font to fit inside cells — use ~55-60% of cell size
        const fontSize = Math.max(8, Math.floor(dynamicCellSize * (dynamicCellSize <= 24 ? 0.55 : 0.6)));
        gridEl.style.setProperty('--cw-cell-font', `${fontSize}px`);
        gridEl.querySelectorAll('.cw-cell input').forEach(inp => {
            inp.style.fontSize = `${fontSize}px`;
        });
    }

    renderGrid() {
        const gridEl = document.getElementById('crossword-grid');
        if (!gridEl) return;
        
        this.updateGridCellSize();
        gridEl.innerHTML = '';
        this.cellElements = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));

        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const char = this.puzzleData.grid[y][x];
                
                const cell = document.createElement('div');
                cell.className = 'cw-cell' + (char ? ' active-word' : ' blocked');
                cell.dataset.x = x;
                cell.dataset.y = y;
                
                if (char) {
                    const input = document.createElement('input');
                    input.type = 'text';
                    input.maxLength = 1;
                    input.dataset.x = x;
                    input.dataset.y = y;
                    input.dataset.target = char;
                    input.setAttribute('autocomplete', 'off');
                    input.setAttribute('autocorrect', 'off');
                    input.setAttribute('autocapitalize', 'characters');
                    input.setAttribute('spellcheck', 'false');
                    
                    input.addEventListener('input', (e) => this.handleInput(e, x, y));
                    input.addEventListener('keydown', (e) => this.handleKeydown(e, x, y));
                    input.addEventListener('focus', () => {
                        this.selectCell(x, y);
                    });
                    
                    cell.appendChild(input);
                    this.cellElements[y][x] = input;
                }
                
                gridEl.appendChild(cell);
            }
        }
        
        // Add number labels to initial word placement cells
        this.puzzleData.placements.forEach((p, idx) => {
            if (this.cellElements[p.y] && this.cellElements[p.y][p.x]) {
                const input = this.cellElements[p.y][p.x];
                const wrapper = input.parentElement;
                if (wrapper && typeof wrapper.querySelector === 'function') {
                    if (!wrapper.querySelector('.cw-cell-number')) {
                        const number = document.createElement('span');
                        number.className = 'cw-cell-number';
                        number.textContent = idx + 1;
                        wrapper.appendChild(number);
                    }
                }
            }
        });
    }

    renderCluesList() {
        const listEl = document.getElementById('clues-list');
        if (!listEl) return;

        let html = '';
        this.puzzleData.placements.forEach((p, idx) => {
            const dirLabel = p.direction === 'horizontal' ? 'Across' : 'Down';
            const clueText = window.difficultyEngine.getClueForTerm(p.wordObj, this.levelNumber);
            const isCompleted = this.completedMainWords.has(p.wordObj.id);

            html += `
                <div class="cw-clue-item ${isCompleted ? 'completed' : ''}" id="clue-${idx}" data-idx="${idx}" onclick="window.crosswordUI.selectPlacement(${idx})">
                    <span class="cw-clue-num">${idx + 1}.</span>
                    <div class="cw-clue-text-snippet">
                        <span class="text-[10px] font-bold text-primary uppercase mr-1">${dirLabel}</span>
                        ${clueText}
                        <span class="text-[10px] font-bold text-slate-400 ml-1">(${p.wordObj.length})</span>
                    </div>
                </div>
            `;
        });

        listEl.innerHTML = html;
    }

    selectPlacement(placementIdx, targetX, targetY) {
        if (!this.puzzleData.placements || placementIdx < 0 || placementIdx >= this.puzzleData.placements.length) return;
        
        this.activeClueIndex = placementIdx;
        const p = this.puzzleData.placements[placementIdx];
        this.activePlacement = p;

        const x = targetX !== undefined ? targetX : p.x;
        const y = targetY !== undefined ? targetY : p.y;
        
        this.activeX = x;
        this.activeY = y;

        // Focus grid cell
        const input = this.cellElements[y] && this.cellElements[y][x];
        if (input && document.activeElement !== input) {
            input.focus();
        }

        // Highlight cells belonging to this word
        this.updateHighlights(p, x, y);

        // Update Current Clue Display
        this.updateCurrentClueCard(p, placementIdx);

        // Render Suggested Letters for this word
        this.renderSuggestionBox(p);
    }

    selectCell(x, y) {
        const isSameCell = (this.activeX === x && this.activeY === y);
        this.activeX = x;
        this.activeY = y;

        // Find all placements that contain this cell
        const matchingPlacements = [];
        this.puzzleData.placements.forEach((p, idx) => {
            const match = p.direction === 'horizontal'
                ? (y === p.y && x >= p.x && x < p.x + p.wordObj.length)
                : (x === p.x && y >= p.y && y < p.y + p.wordObj.length);
            if (match) {
                matchingPlacements.push({ placement: p, index: idx });
            }
        });

        if (matchingPlacements.length === 0) return;

        let selected = matchingPlacements[0];

        if (isSameCell && matchingPlacements.length > 1 && this.activePlacement) {
            // Toggle to alternate direction
            const other = matchingPlacements.find(m => m.placement.direction !== this.activePlacement.direction);
            if (other) {
                selected = other;
            }
        } else if (this.activePlacement) {
            const sameDir = matchingPlacements.find(m => m.placement.direction === this.activePlacement.direction);
            if (sameDir) {
                selected = sameDir;
            }
        }

        this.activePlacement = selected.placement;
        this.activeClueIndex = selected.index;
        this.updateHighlights(selected.placement, x, y);
        this.updateCurrentClueCard(selected.placement, selected.index);
        this.renderSuggestionBox(selected.placement);
    }

    updateHighlights(placement, activeX, activeY) {
        // Clear all previous focused & highlighted cells
        document.querySelectorAll('.cw-cell').forEach(c => {
            c.classList.remove('highlighted', 'focused');
        });
        document.querySelectorAll('.cw-clue-item').forEach(c => c.classList.remove('active'));

        // Highlight cells of the active placement
        if (placement) {
            for (let i = 0; i < placement.wordObj.length; i++) {
                let cx = placement.direction === 'horizontal' ? placement.x + i : placement.x;
                let cy = placement.direction === 'horizontal' ? placement.y : placement.y + i;
                const cell = this.cellElements[cy] && this.cellElements[cy][cx] && this.cellElements[cy][cx].parentElement;
                if (cell) cell.classList.add('highlighted');
            }
        }

        // Highlight single focused cell
        if (activeX !== undefined && activeY !== undefined) {
            const singleCell = this.cellElements[activeY] && this.cellElements[activeY][activeX] && this.cellElements[activeY][activeX].parentElement;
            if (singleCell) singleCell.classList.add('focused');
        }

        // Highlight active clue in scrollable list
        const activeClueEl = document.getElementById(`clue-${this.activeClueIndex}`);
        if (activeClueEl) {
            activeClueEl.classList.add('active');
            activeClueEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    updateCurrentClueCard(placement, clueIdx) {
        const titleEl = document.getElementById('cw-active-clue-title');
        const textEl = document.getElementById('cw-active-clue-text');
        const lenEl = document.getElementById('cw-length-badge');
        const diffBadgeEl = document.getElementById('cw-diff-badge');

        if (!placement) return;

        const dirText = placement.direction === 'horizontal' ? 'ACROSS' : 'DOWN';
        const numText = clueIdx + 1;
        if (titleEl) titleEl.textContent = `${numText} ${dirText}`;
        if (lenEl) lenEl.textContent = `${placement.wordObj.length} Letters`;

        // Progressive difficulty medical clue
        const progressiveClue = window.difficultyEngine.getClueForTerm(placement.wordObj, this.levelNumber);
        if (textEl) {
            textEl.innerHTML = `<span class="animate-fade-in">${progressiveClue}</span>`;
        }

        if (diffBadgeEl) {
            const badgeMeta = window.difficultyEngine.getDifficultyBadge(this.levelNumber);
            diffBadgeEl.className = `cw-badge-diff ${badgeMeta.colorClass}`;
            diffBadgeEl.textContent = `${badgeMeta.dots} ${badgeMeta.label}`;
        }
    }

    navigateClue(delta) {
        const total = this.puzzleData.placements.length;
        if (total === 0) return;
        let nextIdx = (this.activeClueIndex + delta + total) % total;
        this.selectPlacement(nextIdx);
    }

    renderSuggestionBox(placement) {
        const tilesContainer = document.getElementById('crossword-suggested-tiles');
        if (!tilesContainer) return;

        if (!placement) {
            tilesContainer.innerHTML = `<span class="text-xs text-slate-400 italic">Select a word in the grid.</span>`;
            return;
        }

        const word = placement.wordObj.normalizedTerm;
        if (!this.cachedWordLetters || this.cachedWordLetters.wordId !== placement.wordObj.id) {
            const wordLetters = word.split('');
            const extraLetters = ['A', 'E', 'I', 'O', 'U', 'R', 'S', 'T', 'L', 'N', 'C', 'P', 'M', 'D'];
            const extraCount = Math.max(2, Math.min(4, 9 - wordLetters.length));
            const decoys = [];
            for (let i = 0; i < extraCount; i++) {
                const randChar = extraLetters[Math.floor(Math.random() * extraLetters.length)];
                decoys.push(randChar);
            }
            const fullPool = [...wordLetters, ...decoys].sort(() => Math.random() - 0.5);
            this.cachedWordLetters = { wordId: placement.wordObj.id, pool: fullPool, placement: placement };
        }

        const pool = this.cachedWordLetters.pool;
        tilesContainer.innerHTML = pool.map((char, idx) => `
            <button class="cw-suggested-tile" data-char="${char}" data-index="${idx}" title="Enter '${char}'">
                ${char}
            </button>
        `).join('');

        tilesContainer.querySelectorAll('.cw-suggested-tile').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const char = btn.dataset.char;
                this.enterSuggestedLetter(char, placement);
            });
        });
    }

    shuffleSuggestedLetters() {
        if (this.cachedWordLetters && this.cachedWordLetters.pool) {
            this.cachedWordLetters.pool.sort(() => Math.random() - 0.5);
            this.renderSuggestionBox(this.cachedWordLetters.placement);
        }
    }

    handleSuggestionBackspace() {
        if (this.activeX !== undefined && this.activeY !== undefined) {
            const input = this.cellElements[this.activeY][this.activeX];
            if (input && input.value) {
                input.value = '';
            } else {
                this.moveToPrevCell(this.activeX, this.activeY);
            }
            this.checkBoard();
        }
    }

    enterSuggestedLetter(char, placement) {
        if (!placement) placement = this.activePlacement;
        if (!placement) return;
        
        const p = placement;
        let targetX = this.activeX;
        let targetY = this.activeY;

        let belongs = false;
        if (targetX !== undefined && targetY !== undefined) {
            if (p.direction === 'horizontal') {
                belongs = targetY === p.y && targetX >= p.x && targetX < p.x + p.wordObj.length;
            } else {
                belongs = targetX === p.x && targetY >= p.y && targetY < p.y + p.wordObj.length;
            }
        }

        // If current active cell is not empty, find next empty cell in word
        if (!belongs || (this.cellElements[targetY] && this.cellElements[targetY][targetX] && this.cellElements[targetY][targetX].value)) {
            for (let i = 0; i < p.wordObj.length; i++) {
                let cx = p.direction === 'horizontal' ? p.x + i : p.x;
                let cy = p.direction === 'horizontal' ? p.y : p.y + i;
                const inp = this.cellElements[cy][cx];
                if (inp && !inp.value) {
                    targetX = cx;
                    targetY = cy;
                    break;
                }
            }
            if (targetX === undefined) {
                targetX = p.x;
                targetY = p.y;
            }
        }

        const input = this.cellElements[targetY] && this.cellElements[targetY][targetX];
        if (input && !input.disabled) {
            input.value = char.toUpperCase();
            this.activeX = targetX;
            this.activeY = targetY;
            this.moveToNextCell(targetX, targetY);
            this.checkBoard();
        }
    }

    handleInput(e, x, y) {
        const input = e.target;
        input.value = input.value.toUpperCase();
        
        if (input.value) {
            this.moveToNextCell(x, y);
            this.checkBoard();
        }
    }

    handleKeydown(e, x, y) {
        if (e.key === 'Backspace' && !e.target.value) {
            this.moveToPrevCell(x, y);
        } else if (e.key === 'ArrowRight') {
            if (x < this.gridSize - 1 && this.cellElements[y][x+1]) this.cellElements[y][x+1].focus();
        } else if (e.key === 'ArrowLeft') {
            if (x > 0 && this.cellElements[y][x-1]) this.cellElements[y][x-1].focus();
        } else if (e.key === 'ArrowDown') {
            if (y < this.gridSize - 1 && this.cellElements[y+1][x]) this.cellElements[y+1][x].focus();
        } else if (e.key === 'ArrowUp') {
            if (y > 0 && this.cellElements[y-1][x]) this.cellElements[y-1][x].focus();
        }
    }

    moveToNextCell(x, y) {
        const p = this.activePlacement;
        if (p) {
            if (p.direction === 'horizontal') {
                if (x + 1 < p.x + p.wordObj.length && this.cellElements[y][x + 1] && !this.cellElements[y][x + 1].disabled) {
                    this.cellElements[y][x + 1].focus();
                    return;
                }
            } else {
                if (y + 1 < p.y + p.wordObj.length && this.cellElements[y + 1][x] && !this.cellElements[y + 1][x].disabled) {
                    this.cellElements[y + 1][x].focus();
                    return;
                }
            }
        }
        // Fallback: check adjacent right or down
        if (x < this.gridSize - 1 && this.cellElements[y][x+1] && !this.cellElements[y][x+1].disabled) {
            this.cellElements[y][x+1].focus();
        } else if (y < this.gridSize - 1 && this.cellElements[y+1][x] && !this.cellElements[y+1][x].disabled) {
            this.cellElements[y+1][x].focus();
        }
    }

    moveToPrevCell(x, y) {
        const p = this.activePlacement;
        if (p) {
            if (p.direction === 'horizontal') {
                if (x - 1 >= p.x && this.cellElements[y][x - 1] && !this.cellElements[y][x - 1].disabled) {
                    this.cellElements[y][x - 1].focus();
                    return;
                }
            } else {
                if (y - 1 >= p.y && this.cellElements[y - 1][x] && !this.cellElements[y - 1][x].disabled) {
                    this.cellElements[y - 1][x].focus();
                    return;
                }
            }
        }
        if (x > 0 && this.cellElements[y][x-1] && !this.cellElements[y][x-1].disabled) {
            this.cellElements[y][x-1].focus();
        } else if (y > 0 && this.cellElements[y-1][x] && !this.cellElements[y-1][x].disabled) {
            this.cellElements[y-1][x].focus();
        }
    }

    /**
     * Checks whether every required crossword placement cell is filled with the exact correct target letter
     */
    allRequiredCellsAreCorrect() {
        if (!this.puzzleData || !this.puzzleData.placements || this.puzzleData.placements.length === 0) return false;
        
        for (const p of this.puzzleData.placements) {
            for (let i = 0; i < p.wordObj.length; i++) {
                let cx = p.direction === 'horizontal' ? p.x + i : p.x;
                let cy = p.direction === 'horizontal' ? p.y : p.y + i;
                const input = this.cellElements[cy] && this.cellElements[cy][cx];
                if (!input) return false;
                
                const val = (input.value || '').toUpperCase().trim();
                const target = (input.dataset.target || '').toUpperCase().trim();
                if (!val || val !== target) {
                    return false;
                }
            }
        }
        return true;
    }

    checkBoard() {
        if (this.isCompleted) return;

        // 1. Check completed individual words
        this.puzzleData.placements.forEach((p, idx) => {
            if (this.completedMainWords.has(p.wordObj.id)) return;
            
            let isComplete = true;
            let currentWord = '';
            
            for (let i = 0; i < p.wordObj.length; i++) {
                let cx = p.direction === 'horizontal' ? p.x + i : p.x;
                let cy = p.direction === 'horizontal' ? p.y : p.y + i;
                const input = this.cellElements[cy] && this.cellElements[cy][cx];
                
                if (!input || (input.value || '').toUpperCase() !== (input.dataset.target || '').toUpperCase()) {
                    isComplete = false;
                    break;
                }
                currentWord += input.value.toUpperCase();
            }
            
            if (isComplete && currentWord === p.wordObj.normalizedTerm) {
                this.wordCompleted(p, idx);
            }
        });

        // 2. Automatically complete level when all required cells are correct
        if (this.allRequiredCellsAreCorrect()) {
            this.completeCurrentLevel();
        }
    }

    wordCompleted(placement, clueIdx) {
        if (this.completedMainWords.has(placement.wordObj.id)) return;
        this.completedMainWords.add(placement.wordObj.id);
        
        const termName = placement.wordObj.displayTerm || placement.wordObj.normalizedTerm;

        if (window.analytics && typeof window.analytics.trackWordCompleted === 'function') {
            window.analytics.trackWordCompleted({ word: termName, length: placement.wordObj.length });
        }
        if (placement.wordObj.difficulty === 'Expert' || placement.wordObj.difficulty === 'Advanced') {
            if (window.analytics && typeof window.analytics.trackExpertWordFound === 'function') {
                window.analytics.trackExpertWordFound({ word: termName });
            }
        }

        // Lock inputs, style cells, and make them tappable for medical definition
        for (let i = 0; i < placement.wordObj.length; i++) {
            let cx = placement.direction === 'horizontal' ? placement.x + i : placement.x;
            let cy = placement.direction === 'horizontal' ? placement.y : placement.y + i;
            const input = this.cellElements[cy] && this.cellElements[cy][cx];
            if (input && input.parentElement) {
                const cell = input.parentElement;
                cell.classList.add('correct', 'solved-word-interactive');
                cell.title = `Tap to learn: ${termName}`;
                cell.onclick = (e) => {
                    if (this.completedMainWords.has(placement.wordObj.id) && window.modalUI && window.modalUI.showDefinition) {
                        window.modalUI.showDefinition(placement.wordObj);
                    }
                };
            }
        }
        
        // Strike clue in list and enable definition tap
        const clueEl = document.getElementById(`clue-${clueIdx}`);
        if (clueEl) {
            clueEl.classList.add('completed');
            clueEl.title = `Tap to learn: ${termName}`;
            clueEl.onclick = (e) => {
                if (window.modalUI && window.modalUI.showDefinition) {
                    window.modalUI.showDefinition(placement.wordObj);
                }
            };
        }

        // Scoring (Idempotent: each word scored once)
        if (!this.scoredWordIds) this.scoredWordIds = new Set();
        if (!this.scoredWordIds.has(placement.wordObj.id)) {
            this.scoredWordIds.add(placement.wordObj.id);
            const isBonus = placement.wordObj.tier === 'bonus';
            const pts = isBonus 
                ? window.scoring.calculateBonusScore() 
                : window.scoring.calculateWordScore(placement.wordObj.length);
            window.scoring.addScore(pts);
            this.scoreAdded += pts;
        }
        
        // Check for row completions (+25 XP)
        this.checkRowCompletions();

        // Update progress bar
        const total = this.puzzleData.placements.length;
        const current = this.completedMainWords.size;
        
        const progressBar = document.getElementById('progress-bar-fill');
        const progressText = document.getElementById('progress-text');
        if (progressBar) progressBar.style.width = `${(current / total) * 100}%`;
        if (progressText) progressText.textContent = `${current} / ${total} Solved`;
    }

    checkRowCompletions() {
        if (!this.scoredRowIndices) this.scoredRowIndices = new Set();
        for (let y = 0; y < this.gridSize; y++) {
            if (this.scoredRowIndices.has(y)) continue;
            let hasCells = false;
            let rowComplete = true;
            for (let x = 0; x < this.gridSize; x++) {
                const char = this.puzzleData.grid[y][x];
                if (char) {
                    hasCells = true;
                    const input = this.cellElements[y] && this.cellElements[y][x];
                    if (!input || (input.value || '').toUpperCase() !== char.toUpperCase()) {
                        rowComplete = false;
                        break;
                    }
                }
            }
            if (hasCells && rowComplete) {
                this.scoredRowIndices.add(y);
                const rowPts = window.scoring.calculateRowScore(); // +25
                window.scoring.addScore(rowPts);
                this.scoreAdded += rowPts;
            }
        }
    }

    useHint() {
        if (this.isCompleted) return;
        
        if (window.scoring.getScore() < 50) {
            if (window.notifications) window.notifications.show("Need 50 XP for a hint", 'error');
            return;
        }

        let found = false;
        for (let p of this.puzzleData.placements) {
            if (this.completedMainWords.has(p.wordObj.id)) continue;
            
            for (let i = 0; i < p.wordObj.length; i++) {
                let cx = p.direction === 'horizontal' ? p.x + i : p.x;
                let cy = p.direction === 'horizontal' ? p.y : p.y + i;
                const input = this.cellElements[cy] && this.cellElements[cy][cx];
                if (!input) continue;
                
                if ((input.value || '').toUpperCase() !== (input.dataset.target || '').toUpperCase()) {
                    input.value = input.dataset.target;
                    
                    const penalty = window.scoring.calculateHintPenalty(); // -50
                    window.scoring.addScore(penalty);
                    this.scoreAdded += penalty;

                    if (window.analytics && typeof window.analytics.trackHintUsed === 'function') {
                        window.analytics.trackHintUsed({ type: 'letter_hint', letter: input.dataset.target });
                    }
                    
                    found = true;
                    this.selectCell(cx, cy);
                    this.checkBoard();
                    break;
                }
            }
            if (found) break;
        }
        
        if (!found && window.notifications) {
            window.notifications.show("No remaining hints available.", 'info');
        }
    }



    startTimer() {
        this.stopTimer();
        const timerEl = document.getElementById('crossword-timer');
        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
            if (timerEl) {
                const mins = Math.floor(this.elapsedSeconds / 60).toString().padStart(2, '0');
                const secs = (this.elapsedSeconds % 60).toString().padStart(2, '0');
                timerEl.textContent = `${mins}:${secs}`;
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    getCurrentElapsedTime() {
        const secs = this.elapsedSeconds || (this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : 0);
        const m = Math.floor(secs / 60).toString().padStart(2, '0');
        const s = (secs % 60).toString().padStart(2, '0');
        return {
            seconds: secs,
            formatted: `${m}:${s}`
        };
    }

    destroy() {
        this.stopTimer();
    }

    /**
     * Authoritative single entry point for completing the current level.
     */
    completeCurrentLevel() {
        if (this.isCompleted) return;
        this.isCompleted = true;

        // 1. Capture exact final completion time FIRST
        const timeData = this.getCurrentElapsedTime();
        const finalElapsedSeconds = timeData.seconds;

        // 2. Stop timer immediately at the exact moment of completion
        this.stopTimer();
        const timerEl = document.getElementById('crossword-timer');
        if (timerEl) timerEl.textContent = timeData.formatted;

        // 3. Lock all grid inputs
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const input = this.cellElements[y] && this.cellElements[y][x];
                if (input) {
                    input.disabled = true;
                    input.readOnly = true;
                    input.style.pointerEvents = 'none';
                    if (input.parentElement) {
                        input.parentElement.classList.add('correct');
                    }
                }
            }
        }

        // Lock suggestion tiles and actions
        const suggestionBox = document.getElementById('crossword-suggestion-box');
        if (suggestionBox) {
            suggestionBox.querySelectorAll('button').forEach(btn => btn.disabled = true);
        }
        const hintBtn = document.getElementById('btn-hint');
        if (hintBtn) hintBtn.disabled = true;

        // 4. Mark all placements as completed
        this.puzzleData.placements.forEach((p, idx) => {
            this.completedMainWords.add(p.wordObj.id);
            const clueEl = document.getElementById(`clue-${idx}`);
            if (clueEl) clueEl.classList.add('completed');
        });

        const total = this.puzzleData.placements.length;
        const progressBar = document.getElementById('progress-bar-fill');
        const progressText = document.getElementById('progress-text');
        if (progressBar) progressBar.style.width = '100%';
        if (progressText) progressText.textContent = `${total} / ${total} Solved`;

        // 5. Score calculation (+200 completion bonus - Idempotent)
        let completionPts = window.scoring ? window.scoring.calculatePuzzleCompletionScore() : 200;
        if (!this.puzzleCompletionAwarded) {
            this.puzzleCompletionAwarded = true;
            if (window.scoring) window.scoring.addScore(completionPts);
            this.scoreAdded += completionPts;
        }

        const currentScoreEl = document.getElementById('cw-header-score');
        if (currentScoreEl) currentScoreEl.textContent = `${window.scoring.getScore()} XP`;

        // 6. Save level completion progress
        const category = this.isDaily ? 'Daily' : (this.levelData ? this.levelData.category : this.category);
        const levelNum = this.isDaily ? 1 : (this.levelData ? this.levelData.levelNumber : this.levelNumber);

        if (window.analytics) {
            window.analytics.trackPuzzleCompleted({ category, level: levelNum, isDaily: this.isDaily });
            window.analytics.trackLevelCompleted({ category, level: levelNum });
        }

        if (this.isDaily) {
            if (window.streakManager) window.streakManager.completeDailyPuzzle();
        } else {
            if (window.levelProgress && typeof window.levelProgress.recordCompletion === 'function') {
                const userId = window.levelProgress.getCurrentUserId();
                window.levelProgress.recordCompletion(userId, category, levelNum, 'crossword');
            } else {
                const completedLevels = window.storage.get(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, {}) || {};
                const keyWithMode = `${category}_${levelNum}_crossword`;
                const keyGeneral = `${category}_${levelNum}`;
                completedLevels[keyWithMode] = true;
                completedLevels[keyGeneral] = true;
                window.storage.set(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, completedLevels);
            }
        }

        // 7. Trigger Achievement Engine
        let unlockedAchievements = [];
        try {
            if (window.achievementEngine && !this.isDaily) {
                unlockedAchievements = window.achievementEngine.onLevelCompleted(category, levelNum, 'crossword', false);
            }
        } catch (err) {
            console.error("Achievement hook error in crossword:", err);
        }

        // 8. Gather learned terms
        const allFound = [];
        if (this.puzzleData && this.puzzleData.placements) {
            this.puzzleData.placements.forEach(p => {
                if (p.wordObj && !allFound.some(t => t.id === p.wordObj.id)) {
                    allFound.push(p.wordObj);
                }
            });
        }

        // 9. Display Level Complete Result Popup
        if (window.modalUI && window.modalUI.defModal) {
            window.modalUI.defModal.classList.add('hidden');
        }

        if (window.modalUI && window.modalUI.showLevelComplete) {
            window.modalUI.showLevelComplete({
                category: category,
                levelNumber: levelNum,
                mode: 'crossword',
                baseScore: this.scoreAdded,
                puzzleBonus: completionPts,
                totalScore: window.scoring.getScore(),
                timeTaken: finalElapsedSeconds,
                terms: allFound,
                unlockedAchievements: unlockedAchievements,
                onNextLevel: () => {
                    this.goToNextLevel(category, levelNum);
                }
            });
        }
    }

    renderCategoryCompleteView(container, category) {
        this.stopTimer();
        container.innerHTML = `
            <div class="max-w-2xl mx-auto my-12 p-8 bg-white rounded-3xl border border-slate-200 shadow-xl text-center font-calibri">
                <div class="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 text-[#0084ff] flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <h2 class="text-2xl font-black text-slate-900 mb-2 font-heading">Category Complete</h2>
                <p class="text-sm text-slate-600 mb-6">All available levels in ${category} have been completed.</p>
                <div class="flex items-center justify-center gap-4">
                    <button class="px-6 py-3 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors" onclick="window.app.navigate('dashboard')">Dashboard</button>
                    <button class="px-6 py-3 rounded-xl font-bold text-sm bg-[#0084ff] hover:bg-[#0070db] text-white transition-colors" onclick="const t = window.app.getNextLevelTarget('${category}', 4); window.app.navigate('crossword', { category: t.category, level: t.level })">Next Category</button>
                </div>
            </div>
        `;
    }

    renderGameCompleteView(container) {
        this.stopTimer();
        const badge = (window.achievementEngine && typeof window.achievementEngine.getAllBadges === 'function')
            ? (window.achievementEngine.getAllBadges().find(b => b.id === 'game_master') || { id: 'game_master', isEarned: true, tier: 'legendary' })
            : { id: 'game_master', isEarned: true, tier: 'legendary' };
        const badgeSvg = (window.achievementModals && typeof window.achievementModals.renderBadgeSVG === 'function')
            ? window.achievementModals.renderBadgeSVG(badge, 'large mb-2')
            : '';

        if (window.modalUI && window.modalUI.fireConfetti) {
            window.modalUI.fireConfetti();
        }

        container.innerHTML = `
            <div class="max-w-xl mx-auto my-8 p-8 bg-white rounded-3xl border border-slate-200 shadow-2xl text-center font-calibri animate-scale-up">
                <div class="mb-4 flex flex-col items-center justify-center">
                    ${badgeSvg}
                    <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black uppercase tracking-wider shadow-xs mb-2">
                        <span>👑</span> 100% Mastery Milestone
                    </div>
                    <h2 class="text-3xl font-black text-slate-900 font-heading mb-1">Game Master</h2>
                    <p class="text-xs font-bold text-slate-500 uppercase tracking-wider">100% Game Completion • 56 / 56 Levels</p>
                </div>
                <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-6 text-center">
                    <p class="text-sm font-semibold text-slate-700 leading-relaxed">
                        Congratulations! You have completed all 56 levels across every medical category and mastered the entire Medical Word Quest!
                    </p>
                    <div class="mt-3 pt-3 border-t border-slate-200 flex items-center justify-around text-xs font-black text-slate-600">
                        <div><span class="text-slate-400 block text-[10px] uppercase font-bold">TOTAL LEVELS</span>56 / 56</div>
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

    goToNextLevel(category, levelNumber) {
        const nextTarget = (window.app && typeof window.app.getNextLevelTarget === 'function')
            ? window.app.getNextLevelTarget(category, levelNumber)
            : { category: category, level: (parseInt(levelNumber, 10) || 1) + 1 };
        
        if (nextTarget.isGameComplete) {
            this.renderGameCompleteView(this.container);
            return;
        }
        if (nextTarget.isCategoryComplete && nextTarget.category === category) {
            this.renderCategoryCompleteView(this.container, category);
            return;
        }

        window.app.navigate('crossword', { category: nextTarget.category, level: nextTarget.level, isDaily: false });
    }

    levelCompleted() {
        this.completeCurrentLevel();
    }
}

window.crosswordUI = new CrosswordUI();
