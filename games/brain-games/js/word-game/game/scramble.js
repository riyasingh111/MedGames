// js/game/scramble.js

class ScrambleUI {
    constructor() {
        this.levelData = null;
        this.wordsToPlay = [];
        this.currentIndex = 0;
        this.scoreAdded = 0;
    }

    render(container, params = {}) {
        const userId = (window.levelProgress && typeof window.levelProgress.getCurrentUserId === 'function')
            ? window.levelProgress.getCurrentUserId()
            : 'player_default';
        const cat = params.category || 'Anatomy';
        let requestedLevel = params.level ? parseInt(params.level, 10) : null;
        let levelNum = 1;

        if (window.levelProgress) {
            const uncompleted = window.levelProgress.getUncompletedLevelsForCategory(userId, cat);
            if (uncompleted.length === 0) {
                if (window.levelProgress.isGameCompleted(userId)) {
                    this.renderGameCompleteView(container);
                } else {
                    this.renderCategoryCompleteView(container, cat);
                }
                return;
            }

            if (!requestedLevel || window.levelProgress.isLevelCompleted(userId, cat, requestedLevel)) {
                levelNum = uncompleted[0];
            } else {
                levelNum = requestedLevel;
            }
        } else {
            levelNum = requestedLevel || 1;
        }

        this.levelData = window.levelGenerator.generateLevel(cat, levelNum);
        
        if (this.levelData.error) {
            container.innerHTML = `<h2>Error: ${this.levelData.error}</h2><button class="btn btn-primary" onclick="window.app.navigate('level-select')">Back</button>`;
            return;
        }

        // Gather all words to play
        this.wordsToPlay = [
            ...this.levelData.mainWords,
            ...this.levelData.bonusWords,
            ...this.levelData.expertWords
        ];
        this.currentIndex = 0;
        this.scoreAdded = 0;
        this.isCompleted = false;
        this.scoredWordIds = new Set();
        this.puzzleCompletionAwarded = false;
        this.startTime = Date.now();
        this.elapsedSeconds = 0;
        this.startTimer();

        window.wordValidator.setLevelContext(this.levelData.mainWords, this.levelData.bonusWords, this.levelData.expertWords);
        
        this.buildUI(container);
        this.loadCurrentWord();
    }

    buildUI(container) {
        container.innerHTML = `
            <div class="game-header">
                <button class="btn btn-secondary" onclick="window.app.navigate('dashboard')">&larr; Back</button>
                <h2>${this.levelData.category} - Scramble Level ${this.levelData.levelNumber}</h2>
                <div class="score-display">Score: <span id="current-score">${window.scoring.getScore()}</span></div>
            </div>
            
            <div class="scramble-container">
                <div class="progress-container">
                    <h4>Progress</h4>
                    <div class="progress-bar-bg"><div id="progress-bar-fill" class="progress-bar-fill" style="width:0%"></div></div>
                    <div id="progress-text" class="progress-text">Word 1 of ${this.wordsToPlay.length}</div>
                </div>

                <div class="scramble-card card">
                    <div class="tier-badge" id="scramble-tier">MAIN</div>
                    
                    <div class="scrambled-word" id="scrambled-word"></div>
                    
                    <div class="input-area">
                        <input type="text" id="scramble-input" class="scramble-input" placeholder="Type the medical term..." autocomplete="off">
                    </div>
                    
                    <div class="actions-area">
                        <button id="btn-scramble-hint" class="btn btn-hint">Hint (-50 XP)</button>
                        <button id="btn-scramble-submit" class="btn btn-primary">Submit</button>
                    </div>
                    
                    <div id="scramble-clue" class="scramble-clue hidden">
                        <strong>Clue:</strong> <span id="clue-text"></span>
                    </div>

                    <div id="scramble-solved-container" class="mt-4 pt-3 border-t border-slate-100 hidden text-left">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Solved Terms (Tap to learn)</span>
                        <div id="scramble-solved-list" class="flex flex-wrap gap-1.5"></div>
                    </div>
                </div>

                <!-- Bottom Right End Game Action Button -->
                <button id="btn-end-game-scramble" class="btn-end-game" title="End Game & Check Badge Progress">
                    <span>End Game</span>
                </button>
            </div>
        `;

        document.getElementById('btn-scramble-submit').addEventListener('click', () => this.checkWord());
        document.getElementById('btn-scramble-hint').addEventListener('click', () => this.useHint());

        const endGameBtn = document.getElementById('btn-end-game-scramble');
        if (endGameBtn) {
            endGameBtn.addEventListener('click', () => {
                const solved = this.currentIndex || 0;
                const total = this.wordsToPlay ? this.wordsToPlay.length : 1;
                if (window.modalUI && typeof window.modalUI.handleEndGame === 'function') {
                    window.modalUI.handleEndGame({
                        solvedCount: solved,
                        totalCount: total,
                        gameMode: 'scramble',
                        category: this.levelData ? this.levelData.category : '',
                        level: this.levelData ? this.levelData.levelNumber : 1,
                        isDaily: false
                    });
                }
            });
        }
        
        const input = document.getElementById('scramble-input');
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkWord();
        });
    }

    loadCurrentWord() {
        if (this.currentIndex >= this.wordsToPlay.length) {
            this.levelCompleted();
            return;
        }

        const wordObj = this.wordsToPlay[this.currentIndex];
        const scrambled = this.shuffleString(wordObj.normalizedTerm);

        const scrambledHTML = scrambled.split('').map(letter => `<span class="scramble-tile">${letter}</span>`).join('');
        document.getElementById('scrambled-word').innerHTML = scrambledHTML;
        
        const input = document.getElementById('scramble-input');
        input.value = '';
        input.focus();
        
        const tierBadge = document.getElementById('scramble-tier');
        tierBadge.textContent = wordObj.tier.toUpperCase();
        tierBadge.className = `tier-badge tier-${wordObj.tier}`;

        document.getElementById('scramble-clue').classList.add('hidden');
        document.getElementById('clue-text').textContent = window.cleanClueText ? window.cleanClueText(wordObj.definition) : wordObj.definition;

        // Progress
        const progressPct = (this.currentIndex / this.wordsToPlay.length) * 100;
        document.getElementById('progress-bar-fill').style.width = `${progressPct}%`;
        document.getElementById('progress-text').textContent = `Word ${this.currentIndex + 1} of ${this.wordsToPlay.length}`;
    }

    shuffleString(str) {
        const arr = str.split('');
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        // Ensure it's not the same
        const res = arr.join('');
        if (res === str && str.length > 1) {
            return this.shuffleString(str);
        }
        return res;
    }

    checkWord() {
        if (this.isCompleted) return;
        const input = document.getElementById('scramble-input');
        if (!input) return;
        const val = input.value.trim().toUpperCase().replace(/[\s-]/g, '');
        const wordObj = this.wordsToPlay[this.currentIndex];
        if (!wordObj) return;

        if (val === wordObj.normalizedTerm) {
            // Correct
            if (!this.scoredWordIds) this.scoredWordIds = new Set();
            if (!this.scoredWordIds.has(wordObj.id)) {
                this.scoredWordIds.add(wordObj.id);
                let pts = (wordObj.tier === window.difficultyEngine.TIERS.BONUS) 
                    ? window.scoring.calculateBonusScore() 
                    : window.scoring.calculateWordScore(wordObj.normalizedTerm.length);

                window.scoring.addScore(pts);
                this.scoreAdded += pts;
            }
            
            const currentScoreEl = document.getElementById('current-score');
            if (currentScoreEl) currentScoreEl.textContent = `${window.scoring.getScore()} XP`;
            window.wordValidator.foundWords.add(wordObj.id);
            input.classList.add('correct', 'tile-correct');

            // Add solved word chip to list for tap-to-learn
            const solvedContainer = document.getElementById('scramble-solved-container');
            const solvedList = document.getElementById('scramble-solved-list');
            if (solvedContainer && solvedList) {
                solvedContainer.classList.remove('hidden');
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'mastered-term-chip text-xs py-1 px-2.5';
                const termName = wordObj.displayTerm || wordObj.normalizedTerm;
                chip.innerHTML = `<span>${termName}</span><span class="text-[10px] text-[#0084ff]">&rarr;</span>`;
                chip.title = `Tap to learn definition of ${termName}`;
                chip.addEventListener('click', () => {
                    if (window.modalUI && window.modalUI.showDefinition) {
                        window.modalUI.showDefinition(wordObj);
                    }
                });
                solvedList.appendChild(chip);
            }
            
            if (window.app && window.app.setMascotState) {
                window.app.setMascotState('happy');
                setTimeout(() => window.app.setMascotState('idle'), 2000);
            }
            
            const isLastWord = (this.currentIndex + 1 >= this.wordsToPlay.length);
            if (isLastWord) {
                this.currentIndex++;
                this.levelCompleted();
            } else {
                setTimeout(() => {
                    this.currentIndex++;
                    this.loadCurrentWord();
                    if (input) input.classList.remove('correct', 'tile-correct');
                }, 400);
            }

        } else {
            // Incorrect
            input.classList.add('shake', 'row-error');
            
            if (window.app && window.app.setMascotState) {
                window.app.setMascotState('thinking');
                setTimeout(() => window.app.setMascotState('idle'), 2000);
            }

            setTimeout(() => {
                if (input) input.classList.remove('shake', 'row-error');
            }, 500);
        }
    }

    useHint() {
        if (this.isCompleted) return;
        if (window.scoring.getScore() < 50) {
            window.notifications.show("Not enough points for a hint", 'error');
            return;
        }

        const clueEl = document.getElementById('scramble-clue');
        if (clueEl && clueEl.classList.contains('hidden')) {
            // Show definition as hint
            clueEl.classList.remove('hidden');
            const penalty = window.scoring.calculateHintPenalty();
            window.scoring.addScore(penalty);
            this.scoreAdded += penalty;
            const currentScoreEl = document.getElementById('current-score');
            if (currentScoreEl) currentScoreEl.textContent = `${window.scoring.getScore()} XP`;
        } else {
            // Reveal first letter if clue is already shown
            const wordObj = this.wordsToPlay[this.currentIndex];
            const input = document.getElementById('scramble-input');
            if (input && input.value.length === 0 && wordObj) {
                input.value = wordObj.normalizedTerm[0];
                const penalty = window.scoring.calculateHintPenalty();
                window.scoring.addScore(penalty);
                this.scoreAdded += penalty;
                const currentScoreEl = document.getElementById('current-score');
                if (currentScoreEl) currentScoreEl.textContent = `${window.scoring.getScore()} XP`;
            } else {
                window.notifications.show("Clue already revealed", 'info');
            }
        }
    }



    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    destroy() {
        this.stopTimer();
    }

    levelCompleted() {
        if (this.isCompleted) return;
        this.isCompleted = true;

        this.stopTimer();
        const elapsedSec = this.elapsedSeconds || (this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : 0);

        const progressBar = document.getElementById('progress-bar-fill');
        if (progressBar) progressBar.style.width = `100%`;

        const input = document.getElementById('scramble-input');
        if (input) {
            input.disabled = true;
            input.readOnly = true;
        }
        const submitBtn = document.getElementById('btn-scramble-submit');
        if (submitBtn) submitBtn.disabled = true;
        const hintBtn = document.getElementById('btn-scramble-hint');
        if (hintBtn) hintBtn.disabled = true;
        
        let completionPts = window.scoring ? window.scoring.calculatePuzzleCompletionScore() : 200;
        if (!this.puzzleCompletionAwarded) {
            this.puzzleCompletionAwarded = true;
            if (window.scoring) window.scoring.addScore(completionPts);
            this.scoreAdded += completionPts;
        }
        
        const category = this.levelData.category;
        const levelNum = this.levelData.levelNumber;

        // Save completed level
        if (window.levelProgress && typeof window.levelProgress.recordCompletion === 'function') {
            const userId = window.levelProgress.getCurrentUserId();
            window.levelProgress.recordCompletion(userId, category, levelNum, 'scramble');
        } else {
            const completedLevels = window.storage.get(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, {}) || {};
            const keyWithMode = `${category}_${levelNum}_scramble`;
            const keyGeneral = `${category}_${levelNum}`;
            completedLevels[keyWithMode] = true;
            completedLevels[keyGeneral] = true;
            window.storage.set(window.GAME_CONFIG.STORAGE_KEYS.COMPLETED_LEVELS, completedLevels);
        }

        // Trigger achievement evaluation
        let unlockedAchievements = [];
        try {
            if (window.achievementEngine) {
                unlockedAchievements = window.achievementEngine.onLevelCompleted(category, levelNum, 'scramble', false);
            }
        } catch (err) {
            console.error("Achievement hook error in scramble:", err);
        }

        // Update DOM score display right away
        const currentScoreEl = document.getElementById('current-score');
        if (currentScoreEl) currentScoreEl.textContent = `${window.scoring.getScore()} XP`;

        if (window.modalUI && window.modalUI.defModal) {
            window.modalUI.defModal.classList.add('hidden');
        }

        if (window.modalUI && window.modalUI.showLevelComplete) {
            window.modalUI.showLevelComplete({
                category: category,
                levelNumber: levelNum,
                mode: 'scramble',
                baseScore: this.scoreAdded,
                puzzleBonus: completionPts,
                totalScore: window.scoring.getScore(),
                timeTaken: elapsedSec,
                terms: this.wordsToPlay,
                unlockedAchievements: unlockedAchievements,
                onNextLevel: () => {
                    this.goToNextLevel(category, levelNum);
                }
            });
        }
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
                    <button class="px-6 py-3 rounded-xl font-bold text-sm bg-[#0084ff] hover:bg-[#0070db] text-white transition-colors" onclick="const t = window.app.getNextLevelTarget('${category}', 4); window.app.navigate('scramble', { category: t.category, level: t.level })">Next Category</button>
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

        window.app.navigate('scramble', { category: nextTarget.category, level: nextTarget.level, isDaily: false });
    }
}

window.scrambleUI = new ScrambleUI();
