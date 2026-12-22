// js/ui/modal.js

class ModalUI {
    constructor() {
        this.defModal = document.getElementById('definition-modal');
        this.completeModal = document.getElementById('level-complete-modal');
        this.preGameModal = document.getElementById('pre-game-modal');
        this.howToPlayModal = document.getElementById('how-to-play-modal');
        this.onNextLevelCallback = null;
        
        this.setupListeners();
    }

    setupListeners() {
        // Close buttons
        document.querySelectorAll('.close-modal, .close-modal-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.hideAll();
            });
        });

        // Back to Dashboard button
        const backToDashBtn = document.getElementById('btn-back-to-dashboard');
        if (backToDashBtn) {
            backToDashBtn.addEventListener('click', () => {
                this.hideAll();
                if (window.app) {
                    window.app.navigate('dashboard');
                }
            });
        }

        // Back to Levels button
        const backToLevelsBtn = document.getElementById('btn-back-to-levels');
        if (backToLevelsBtn) {
            backToLevelsBtn.addEventListener('click', () => {
                this.hideAll();
                if (window.app) {
                    window.app.navigate('level-select');
                }
            });
        }

        // Next level button
        const nextBtn = document.getElementById('btn-next-level');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                const nextCallback = this.onNextLevelCallback;
                this.onNextLevelCallback = null;
                this.hideAll();
                if (typeof nextCallback === 'function') {
                    nextCallback();
                } else if (window.app) {
                    window.app.navigate('level-select');
                }
            });
        }
        
        const reviewBtn = document.getElementById('btn-review-terms');
        if (reviewBtn) {
            reviewBtn.addEventListener('click', () => {
                this.completeModal.classList.add('hidden');
                if (window.app && window.app.setMascotState) {
                    window.app.setMascotState('idle');
                }
            });
        }

        // How to Play Modal listeners
        const closeHtpBtn = document.getElementById('btn-close-how-to-play');
        if (closeHtpBtn) {
            closeHtpBtn.addEventListener('click', () => {
                this.hideHowToPlay();
            });
        }
        const playHtpBtn = document.getElementById('btn-howtoplay-play');
        if (playHtpBtn) {
            playHtpBtn.addEventListener('click', () => {
                this.hideHowToPlay();
            });
        }
        const htpModal = document.getElementById('how-to-play-modal');
        if (htpModal) {
            htpModal.addEventListener('click', (e) => {
                if (e.target === htpModal) {
                    this.hideHowToPlay();
                }
            });
        }

        document.querySelectorAll('.btn-landing-dismiss, #btn-landing-start, #btn-top-start, #btn-landing-bottom-start').forEach(btn => {
            btn.addEventListener('click', () => {
                this.hideLandingPage();
            });
        });

        // 3D Parallax Tilt for Landing Stage
        const stage = document.getElementById('landing-stage');
        const rig = document.getElementById('landing-game-rig');
        if (stage && rig) {
            stage.addEventListener('mousemove', (e) => {
                const rect = stage.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                const rotateX = 16 - (y / rect.height) * 14;
                const rotateY = -10 + (x / rect.width) * 16;
                rig.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
            });
            stage.addEventListener('mouseleave', () => {
                rig.style.transform = '';
            });
        }

        // 3D Specialty Lab Live Switcher
        const specButtons = document.querySelectorAll('#landing-spec-selector .spec-button');
        const termVal = document.getElementById('lab-term-val');
        const catVal = document.getElementById('lab-cat-val');
        const diffVal = document.getElementById('lab-diff-val');
        const lenVal = document.getElementById('lab-len-val');
        const defVal = document.getElementById('lab-def-val');
        const linkVal = document.getElementById('lab-link-val');
        const labCard = document.getElementById('landing-lab-card');

        const labData = {
            "Anatomy": { term: "NEPHRON", diff: "Level 3 · Intermediate", len: "7 Letters", def: "The microscopic functional unit of the kidney responsible for filtering blood and forming urine.", url: "https://www.medindia.net/glossary/nephron.htm" },
            "Diseases": { term: "ASTHMA", diff: "Level 2 · Beginner", len: "6 Letters", def: "A chronic respiratory condition causing inflammation and narrowing of the airways, leading to wheezing and dyspnea.", url: "https://www.medindia.net/glossary/asthma.htm" },
            "Drugs": { term: "INSULIN", diff: "Level 2 · Beginner", len: "7 Letters", def: "A peptide hormone produced by pancreatic beta cells that regulates carbohydrates and blood glucose metabolism.", url: "https://www.medindia.net/glossary/insulin.htm" },
            "Genetics": { term: "CHROMOSOME", diff: "Level 3 · Intermediate", len: "10 Letters", def: "A threadlike cellular structure of nucleic acids and protein carrying genetic information in the form of genes.", url: "https://www.medindia.net/glossary/chromosome.htm" },
            "Human Body": { term: "CEREBELLUM", diff: "Level 4 · Advanced", len: "10 Letters", def: "The posterior cranial structure that coordinates voluntary muscular movement, equilibrium, and posture.", url: "https://www.medindia.net/glossary/cerebellum.htm" },
            "Investigations": { term: "BIOPSY", diff: "Level 2 · Beginner", len: "6 Letters", def: "An examination of tissue removed from a living body to discover the presence, cause, or extent of a disease.", url: "https://www.medindia.net/glossary/biopsy.htm" },
            "Medical Conditions": { term: "SCOLIOSIS", diff: "Level 3 · Intermediate", len: "9 Letters", def: "A sideways curvature of the spine that occurs most often during the growth spurt just before puberty.", url: "https://www.medindia.net/glossary/scoliosis.htm" },
            "Microbiology": { term: "PATHOGEN", diff: "Level 2 · Beginner", len: "8 Letters", def: "A bacterium, virus, or other microorganism that can cause disease in a susceptible host organism.", url: "https://www.medindia.net/glossary/pathogen.htm" },
            "Nutrition": { term: "ELECTROLYTE", diff: "Level 3 · Intermediate", len: "11 Letters", def: "Minerals in blood and body fluids that carry an electric charge and maintain neuromuscular fluid balance.", url: "https://www.medindia.net/glossary/electrolyte.htm" },
            "Pathology": { term: "NECROSIS", diff: "Level 3 · Intermediate", len: "8 Letters", def: "The death of body tissue that occurs when too little blood flows to the tissue, whether from injury or toxins.", url: "https://www.medindia.net/glossary/necrosis.htm" },
            "Physiology": { term: "HOMEOSTASIS", diff: "Level 3 · Intermediate", len: "11 Letters", def: "The state of steady internal, physical, and chemical conditions maintained by living biological systems.", url: "https://www.medindia.net/glossary/homeostasis.htm" },
            "Procedures": { term: "DEFIBRILLATION", diff: "Level 5 · Expert", len: "14 Letters", def: "The application of a controlled electric shock to restore a normal heart rhythm during life-threatening arrhythmias.", url: "https://www.medindia.net/glossary/defibrillation.htm" },
            "Symptoms": { term: "DYSPNEA", diff: "Level 3 · Intermediate", len: "7 Letters", def: "Difficult or labored breathing, characterized by a feeling of inadequate airflow and air hunger.", url: "https://www.medindia.net/glossary/dyspnea.htm" },
            "Abbreviations": { term: "ECG", diff: "Level 1 · Easy", len: "3 Letters", def: "Electrocardiogram, a graphic diagnostic tracing of the electrical currents generated by the cardiac cycle.", url: "https://www.medindia.net/glossary/ecg.htm" }
        };

        specButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const cat = btn.getAttribute('data-cat');
                const data = labData[cat];
                if (!data) return;

                specButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                if (labCard) {
                    labCard.style.transform = 'translateY(-6px) scale(0.98)';
                    setTimeout(() => {
                        if (termVal) termVal.textContent = data.term;
                        if (catVal) catVal.textContent = cat;
                        if (diffVal) diffVal.textContent = data.diff;
                        if (lenVal) lenVal.textContent = data.len;
                        if (defVal) defVal.textContent = data.def;
                        if (linkVal) linkVal.href = data.url;
                        labCard.style.transform = '';
                    }, 120);
                }
            });
        });

        // Specialty Lab Mobile "Show More / Less" Toggle
        const specToggleBtn = document.getElementById('btn-spec-toggle-more');
        const specGrid = document.getElementById('landing-spec-selector');
        if (specToggleBtn && specGrid) {
            specToggleBtn.addEventListener('click', () => {
                const isExpanded = specGrid.classList.toggle('expanded');
                specToggleBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
                const icon = specToggleBtn.querySelector('.spec-toggle-icon');
                const text = specToggleBtn.querySelector('.spec-toggle-text');
                if (isExpanded) {
                    if (icon) icon.textContent = '−';
                    if (text) text.textContent = 'Show Fewer Specialties';
                } else {
                    if (icon) icon.textContent = '+';
                    if (text) text.textContent = 'Show 11 More Specialties';
                }
            });
        }

        // Landing Page Categories Toggle (Show 3-5 initially, show more on click)
        const catToggleBtn = document.getElementById('btn-toggle-categories');
        const moreCatsContainer = document.getElementById('more-categories-container');
        if (catToggleBtn && moreCatsContainer) {
            catToggleBtn.addEventListener('click', () => {
                const isHidden = moreCatsContainer.classList.toggle('hidden');
                catToggleBtn.setAttribute('aria-expanded', !isHidden ? 'true' : 'false');
                if (isHidden) {
                    catToggleBtn.innerHTML = '<span>Explore All 25 Categories (+19 More)</span> <span class="cat-toggle-arrow">&darr;</span>';
                } else {
                    catToggleBtn.innerHTML = '<span>Show Fewer Categories</span> <span class="cat-toggle-arrow">&uarr;</span>';
                }
            });
        }
    }

    /**
     * Shows the Detailed Step-by-Step Tutorial Landing Page
     * @param {Function} [onStartCallback] - Optional callback triggered when user clicks Start Your Medical Quest
     */
    showLandingPage(onStartCallback = null) {
        this._landingCallback = onStartCallback;
        const landing = document.getElementById('game-landing-page');
        if (landing) {
            landing.classList.remove('hidden');
            landing.setAttribute('aria-hidden', 'false');
        }
    }

    /**
     * Hides the Landing Page
     */
    hideLandingPage() {
        const landing = document.getElementById('game-landing-page');
        if (landing) {
            landing.classList.add('hidden');
            landing.setAttribute('aria-hidden', 'true');
        }
        if (typeof this._landingCallback === 'function') {
            const cb = this._landingCallback;
            this._landingCallback = null;
            cb();
        }
    }

    /**
     * Shows the How to Play modal
     * @param {Function} [onUnderstoodCallback] - Optional callback triggered when user clicks Understood or closes modal
     */
    showHowToPlay(onUnderstoodCallback = null) {
        this._howToPlayCallback = onUnderstoodCallback;
        const modal = document.getElementById('how-to-play-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('active');
            modal.setAttribute('aria-hidden', 'false');
        }
    }

    /**
     * Hides the How to Play modal
     */
    hideHowToPlay() {
        const modal = document.getElementById('how-to-play-modal');
        if (modal) {
            modal.classList.remove('active');
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
        }
        if (typeof this._howToPlayCallback === 'function') {
            const cb = this._howToPlayCallback;
            this._howToPlayCallback = null;
            cb();
        }
    }

    /**
     * Shows the required pre-game dialog prompt before starting a word puzzle
     */
    showPreGamePrompt(onUnderstoodCallback) {
        const modal = document.getElementById('pre-game-modal');
        if (!modal) {
            if (typeof onUnderstoodCallback === 'function') onUnderstoodCallback();
            return;
        }

        modal.classList.remove('hidden');
        modal.classList.add('active');

        const understoodBtn = document.getElementById('btn-pregame-understood');
        if (understoodBtn) {
            understoodBtn.onclick = () => {
                modal.classList.remove('active');
                modal.classList.add('hidden');
                if (typeof onUnderstoodCallback === 'function') {
                    onUnderstoodCallback();
                }
            };
        }
    }

    /**
     * Prompts the user to enter/confirm their name for their official milestone badge.
     */
    showEndGameNamePrompt(onNameConfirmed) {
        let modal = document.getElementById('end-game-name-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'end-game-name-modal';
            modal.className = 'modal flex items-center justify-center';
            document.body.appendChild(modal);
        }

        const currentProfile = (window.profileManager && typeof window.profileManager.getProfile === 'function')
            ? window.profileManager.getProfile()
            : { name: 'Dr. Medical Scholar' };
        const initialName = (currentProfile && currentProfile.name) ? currentProfile.name : 'Dr. Medical Scholar';
        
        // Retrieve existing pet name if already provided
        let initialPetName = '';
        if (window.redPandaCompanion && typeof window.redPandaCompanion.getPetName === 'function') {
            initialPetName = window.redPandaCompanion.getPetName() || '';
        } else if (window.storage && typeof window.storage.get === 'function') {
            initialPetName = window.storage.get('mwq_pet_name', '') || '';
        } else if (typeof localStorage !== 'undefined') {
            initialPetName = localStorage.getItem('mwq_pet_name') || '';
        }

        modal.innerHTML = `
            <div class="modal-content max-w-md w-full mx-4 p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-2xl text-center relative animate-fade-in">
                <div class="w-14 h-14 rounded-2xl bg-[#EAF7FB] border border-[#00A6D6]/30 text-[#008BCB] flex items-center justify-center mx-auto mb-4 text-2xl shadow-sm">
                    <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="8" r="6"/>
                        <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>
                    </svg>
                </div>
                <h3 class="text-xl font-black text-[#005A7A] mb-1">Claim Your Official Badge</h3>
                <p class="text-xs text-slate-600 mb-4 font-medium leading-relaxed">
                    Please enter the name you would like engraved on your official MedWord completion milestone badge:
                </p>

                <!-- User Name Field (For Official Badge Engraving) -->
                <div class="text-left mb-3.5">
                    <label for="badge-player-name-input" class="block text-xs font-bold text-[#005A7A] uppercase tracking-wider mb-1.5">
                        Your Full Name / Title (Max 13 Chars)
                    </label>
                    <input 
                        type="text" 
                        id="badge-player-name-input" 
                        class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#008BCB] focus:ring-2 focus:ring-[#008BCB]/20 outline-none font-semibold text-slate-800 text-sm transition-all"
                        placeholder="e.g. DINESH" 
                        value="${initialName ? initialName.slice(0, 13) : ''}"
                        maxlength="13"
                    />
                </div>

                <!-- Pet Name Field (For Red Panda Personalisation) -->
                <div class="text-left mb-5">
                    <div class="flex items-center justify-between mb-1.5">
                        <label for="badge-pet-name-input" class="text-xs font-bold text-[#005A7A] uppercase tracking-wider">
                            Pet Name
                        </label>
                        <span class="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            🐾 Give your red panda a name!
                        </span>
                    </div>
                    <input 
                        type="text" 
                        id="badge-pet-name-input" 
                        class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#008BCB] focus:ring-2 focus:ring-[#008BCB]/20 outline-none font-semibold text-slate-800 text-sm transition-all"
                        placeholder="e.g. Coco" 
                        value="${initialPetName ? initialPetName.slice(0, 15) : ''}"
                        maxlength="15"
                    />
                    <div id="badge-pet-name-error" class="text-xs text-red-500 font-semibold mt-1 hidden text-left">
                        Pet name cannot be only whitespace.
                    </div>
                </div>

                <div class="flex flex-col sm:flex-row gap-2.5">
                    <button id="btn-cancel-badge-name" class="flex-1 order-2 sm:order-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer">
                        Continue Playing
                    </button>
                    <button id="btn-confirm-badge-name" class="flex-1 order-1 sm:order-2 bg-gradient-to-r from-[#008BCB] to-[#00A6D6] hover:from-[#007AB3] hover:to-[#0095C2] text-white py-3 px-5 rounded-xl font-bold text-xs shadow-md hover:shadow-lg transition-all cursor-pointer">
                        View & Share Badge
                    </button>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        modal.classList.add('active');

        const input = modal.querySelector('#badge-player-name-input');
        const petInput = modal.querySelector('#badge-pet-name-input');
        const petError = modal.querySelector('#badge-pet-name-error');

        if (input) {
            setTimeout(() => {
                input.focus();
                input.select();
            }, 100);
        }

        const closePrompt = () => {
            modal.classList.remove('active');
            modal.classList.add('hidden');
        };

        const confirmAction = () => {
            const rawName = input ? input.value.trim() : '';
            const boundedName = rawName.length > 13 ? rawName.slice(0, 13) : rawName;
            const fallback = initialName ? initialName.slice(0, 13) : 'Scholar';
            const finalName = boundedName || fallback;

            // Validate and store separate pet name
            const rawPet = petInput ? petInput.value : '';
            if (rawPet.length > 0 && rawPet.trim().length === 0) {
                if (petError) petError.classList.remove('hidden');
                if (petInput) petInput.focus();
                return;
            }
            if (petError) petError.classList.add('hidden');

            const cleanPet = rawPet.trim();
            if (cleanPet) {
                if (window.redPandaCompanion && typeof window.redPandaCompanion.setPetName === 'function') {
                    window.redPandaCompanion.setPetName(cleanPet);
                } else {
                    try {
                        if (window.storage && typeof window.storage.set === 'function') {
                            window.storage.set('mwq_pet_name', cleanPet);
                        }
                        if (typeof localStorage !== 'undefined') {
                            localStorage.setItem('mwq_pet_name', cleanPet);
                        }
                    } catch (e) {}
                }
            }

            if (window.profileManager && typeof window.profileManager.saveProfile === 'function') {
                window.profileManager.saveProfile({ name: finalName });
            }
            closePrompt();
            if (typeof onNameConfirmed === 'function') {
                onNameConfirmed(finalName);
            }
        };

        const confirmBtn = modal.querySelector('#btn-confirm-badge-name');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', confirmAction);
        }

        const cancelBtn = modal.querySelector('#btn-cancel-badge-name');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', closePrompt);
        }

        const handleKey = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                confirmAction();
            } else if (e.key === 'Escape') {
                closePrompt();
            }
        };

        if (input) input.addEventListener('keydown', handleKey);
        if (petInput) petInput.addEventListener('keydown', handleKey);
    }

    /**
     * Displays the official completion badge for the user
     */
    displayEndGameBadge(gameData = {}) {
        let overall = { completed: 0, total: 20, percentage: 0 };
        if (window.achievementEngine && typeof window.achievementEngine.getOverallProgress === 'function') {
            overall = window.achievementEngine.getOverallProgress();
        }
        const totalLevels = overall.total || 20;
        const completedLevels = overall.completed || 0;
        const pct = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;
        const isMaster = pct >= 100 || (totalLevels > 0 && completedLevels >= totalLevels);
        const isHalfway = pct >= 50 || (totalLevels > 0 && completedLevels >= Math.ceil(totalLevels / 2));

        if (isMaster) {
            if (window.achievementEngine && typeof window.achievementEngine.unlock === 'function') {
                window.achievementEngine.unlock('game_master');
            }
            if (window.analytics && typeof window.analytics.trackGameCompleted === 'function') {
                window.analytics.trackGameCompleted();
            }
            if (typeof window.openAchievementDetail === 'function') {
                window.openAchievementDetail('game_master');
            } else if (window.achievementModals && window.achievementModals.showDetail) {
                window.achievementModals.showDetail({
                    id: 'game_master',
                    name: 'Game Master',
                    description: 'Complete all 20 levels in Medical Word Quest (100% Mastery)',
                    isEarned: true
                });
            }
        } else if (isHalfway) {
            if (window.achievementEngine && typeof window.achievementEngine.unlock === 'function') {
                window.achievementEngine.unlock('halfway_hero');
            }
            if (typeof window.openAchievementDetail === 'function') {
                window.openAchievementDetail('halfway_hero');
            } else if (window.achievementModals && window.achievementModals.showDetail) {
                window.achievementModals.showDetail({
                    id: 'halfway_hero',
                    name: 'Halfway Hero',
                    description: 'Complete 10 levels (50%) in Medical Word Quest',
                    isEarned: true
                });
            }
        } else {
            // Less than 10 levels completed: Badge remains disabled / locked!
            // "UNLESS TILL THE COMPLETION THE BADGE SHOULD NEED TO BE REMAIN DISABLED ONE , ALONG WITH THE SHARE BUTTON,,,,"
            if (typeof window.openAchievementDetail === 'function') {
                window.openAchievementDetail('halfway_hero');
            } else if (window.achievementModals && window.achievementModals.showDetail) {
                window.achievementModals.showDetail({
                    id: 'halfway_hero',
                    name: 'Halfway Hero',
                    description: 'Complete 10 levels (50%) in Medical Word Quest',
                    isEarned: false
                });
            }
        }
    }

    /**
     * Handles the "End Game" action:
     * In browser: Prompts the user for their name to engrave on their completion badge, then displays the badge.
     * Evaluates level completion of the user and awards the badge accordingly.
     */
    handleEndGame(gameData = {}) {
        const isNodeHeadless = typeof process !== 'undefined' && process.versions && process.versions.node && !gameData.interactivePrompt;
        if (!isNodeHeadless) {
            // Cycle emblem so a new random medical emblem appears each time
            if (typeof window !== 'undefined') {
                window.__badgeEmblemIdx = ((window.__badgeEmblemIdx !== undefined ? window.__badgeEmblemIdx + 1 : Math.floor(Math.random() * 4)) % 4);
            }
            this.showEndGameNamePrompt((enteredName) => {
                this.displayEndGameBadge(gameData);
            });
            return;
        }

        let overall = { completed: 0, total: 20, percentage: 0 };
        if (window.achievementEngine && typeof window.achievementEngine.getOverallProgress === 'function') {
            overall = window.achievementEngine.getOverallProgress();
        }

        const totalLevels = overall.total || 20;
        const completedLevels = overall.completed || 0;
        const pct = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;

        // Current level details
        const currentCategory = gameData.category || 'General Medical';
        const currentLevelNum = gameData.level || 1;
        const isDaily = !!gameData.isDaily;
        const solvedWords = Number.isInteger(gameData.solvedCount) ? gameData.solvedCount : 0;
        const totalWords = Number.isInteger(gameData.totalCount) ? gameData.totalCount : (solvedWords > 0 ? solvedWords : 0);
        const levelLabel = isDaily ? 'Daily Challenge' : `Level ${currentLevelNum}`;
        const levelWordPct = totalWords > 0 ? Math.round((solvedWords / totalWords) * 100) : 0;

        if (pct >= 100 || (totalLevels > 0 && completedLevels >= totalLevels)) {
            // 100% Completion Badge
            if (window.achievementEngine) {
                window.achievementEngine.unlock('game_master');
            }
            if (typeof window.openAchievementDetail === 'function') {
                window.openAchievementDetail('game_master');
            } else if (window.achievementModals && window.achievementModals.showDetail) {
                window.achievementModals.showDetail({
                    id: 'game_master',
                    name: 'Game Master',
                    description: 'Complete all 20 levels in Medical Word Quest (100% Mastery)',
                    isEarned: true
                });
            }
        } else if (pct >= 50 || (totalLevels > 0 && completedLevels >= Math.ceil(totalLevels / 2))) {
            // 50% Completion Badge
            if (window.achievementEngine) {
                window.achievementEngine.unlock('halfway_hero');
            }
            if (typeof window.openAchievementDetail === 'function') {
                window.openAchievementDetail('halfway_hero');
            } else if (window.achievementModals && window.achievementModals.showDetail) {
                window.achievementModals.showDetail({
                    id: 'halfway_hero',
                    name: 'Halfway Hero',
                    description: 'Complete 10 levels (50%) in Medical Word Quest',
                    isEarned: true
                });
            }
        } else {
            // < 50% Notice (< 10 levels completed)
            this.hideAll();
            let modal = document.getElementById('end-game-notice-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'end-game-notice-modal';
                modal.className = 'modal';
                document.body.appendChild(modal);
            }

            modal.innerHTML = `
                <div class="modal-content max-w-md mx-auto p-6 rounded-3xl bg-white border border-slate-200 shadow-2xl text-center">
                    <div class="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                        <span>⏳</span>
                    </div>
                    <h3 class="text-xl font-bold text-slate-900 mb-1">Game In Progress</h3>
                    <p class="text-xs text-slate-500 mb-4 font-medium">Current session and overall completion summary</p>

                    <!-- Current Level Card -->
                    <div class="bg-blue-50/70 border border-blue-100 rounded-2xl p-3.5 mb-3 text-left">
                        <div class="flex items-center justify-between mb-1.5">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0084ff] text-white">
                                <span>📍</span> ${levelLabel}
                            </span>
                            <span class="text-xs font-bold text-blue-950">${currentCategory}</span>
                        </div>
                        <div class="flex justify-between items-center text-xs text-slate-700 font-semibold mb-1">
                            <span>Level Progress:</span>
                            <span class="text-[#0084ff] font-bold">${solvedWords} of ${totalWords} words solved (${levelWordPct}%)</span>
                        </div>
                        <div class="w-full bg-blue-200/60 h-2 rounded-full overflow-hidden">
                            <div class="bg-[#0084ff] h-full rounded-full transition-all duration-300" style="width: ${levelWordPct}%"></div>
                        </div>
                    </div>

                    <!-- Overall Game Progress Card -->
                    <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-4 text-left">
                        <div class="flex justify-between items-center text-xs font-bold text-slate-800 mb-1">
                            <span>Overall Game Progress:</span>
                            <span class="text-emerald-600 text-sm">${pct}%</span>
                        </div>
                        <div class="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden mb-1.5">
                            <div class="bg-emerald-500 h-full rounded-full transition-all duration-300" style="width: ${pct}%"></div>
                        </div>
                        <p class="text-[11px] text-slate-500 font-medium">
                            Completed <strong>${completedLevels} of ${totalLevels} levels</strong> across all categories.
                        </p>
                    </div>

                    <p class="text-xs text-amber-800 bg-amber-50/80 p-3 rounded-xl border border-amber-200/80 mb-5 font-medium leading-relaxed">
                        Complete at least <strong>10 levels (50%)</strong> of the game to earn and share your Milestone Badge!
                    </p>

                    <div class="flex flex-col sm:flex-row gap-3">
                        <button id="btn-endgame-resume" class="flex-1 bg-[#0084ff] hover:bg-[#0070db] text-white py-3 px-4 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer">
                            Keep Playing
                        </button>
                        <button id="btn-endgame-quit" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer">
                            Quit to Dashboard
                        </button>
                    </div>
                </div>
            `;
            modal.classList.add('active');
            modal.classList.remove('hidden');

            const resumeBtn = modal.querySelector('#btn-endgame-resume');
            if (resumeBtn) {
                resumeBtn.addEventListener('click', () => {
                    modal.classList.remove('active');
                    modal.classList.add('hidden');
                });
            }

            const quitBtn = modal.querySelector('#btn-endgame-quit');
            if (quitBtn) {
                quitBtn.addEventListener('click', () => {
                    modal.classList.remove('active');
                    modal.classList.add('hidden');
                    if (window.app) window.app.navigate('dashboard');
                });
            }
        }
    }

    showDefinition(termObj) {
        if (!termObj) return;
        const termName = termObj.displayTerm || termObj.normalizedTerm || termObj.term || '';
        const definition = termObj.rawDefinition || termObj.definition || '';
        const category = termObj.category || 'Medical';
        const difficulty = termObj.difficulty || 'Standard';
        const tier = termObj.tier || 'MAIN';
        let medindiaUrl = termObj.medindiaUrl;
        if (!medindiaUrl && window.dataLoader && window.dataLoader.terms) {
            const raw = (termObj.normalizedTerm || termObj.displayTerm || termObj.term || termName || '').toUpperCase().trim();
            const clean = raw.replace(/[\s-]/g, '');
            const match = window.dataLoader.terms.find(t => {
                const tNorm = (t.normalizedTerm || '').toUpperCase();
                const tDisp = (t.displayTerm || '').toUpperCase().trim();
                return tNorm === clean || tDisp === raw || tNorm === raw;
            });
            if (match && match.medindiaUrl) {
                medindiaUrl = match.medindiaUrl;
            }
        }
        if (!medindiaUrl) {
            medindiaUrl = `https://www.medindia.net/glossary/${termName.toLowerCase().replace(/[^a-z0-9]/g, '')}.htm`;
        }

        const termEl = document.getElementById('modal-term');
        const defEl = document.getElementById('modal-definition');
        const catEl = document.getElementById('modal-category');
        const diffEl = document.getElementById('modal-difficulty');
        const tierEl = document.getElementById('modal-tier');
        const linkEl = document.getElementById('modal-medindia-link');

        if (termEl) termEl.textContent = termName;
        if (defEl) defEl.textContent = definition;
        if (catEl) catEl.textContent = category;
        
        if (diffEl) {
            diffEl.textContent = difficulty;
            diffEl.className = 'tag difficulty-tag ' + (difficulty ? difficulty.toLowerCase() : '');
        }
        
        if (tierEl) tierEl.textContent = tier.toUpperCase();

        if (linkEl) {
            linkEl.href = medindiaUrl;
            linkEl.setAttribute('target', '_blank');
            linkEl.setAttribute('rel', 'noopener noreferrer');
            linkEl.setAttribute('title', `View ${termName} on Medindia`);
            linkEl.innerHTML = `<span>Click here to know more &rarr;</span>`;
        }

        if (this.defModal) {
            this.defModal.classList.remove('hidden');
            
            // 3D Modal Animation
            const content = this.defModal.querySelector('.modal-content');
            if (content && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                content.animate([
                    { opacity: 0, transform: 'scale(0.95) translateY(10px)' },
                    { opacity: 1, transform: 'scale(1) translateY(0)' }
                ], {
                    duration: 250,
                    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
                    fill: 'forwards'
                });
            }
        }
    }

    showLevelComplete(stats = {}) {
        // Ensure any open definition modal is hidden
        if (this.defModal) {
            this.defModal.classList.add('hidden');
        }

        this.onNextLevelCallback = typeof stats.onNextLevel === 'function' ? stats.onNextLevel : null;

        const titleEl = document.getElementById('complete-modal-title');
        const subtitleEl = document.getElementById('complete-modal-subtitle');
        const baseScoreEl = document.getElementById('complete-base-score');
        const bonusScoreEl = document.getElementById('complete-puzzle-bonus');
        const totalScoreEl = document.getElementById('complete-total-score');
        const timeRow = document.getElementById('complete-time-row');
        const timeVal = document.getElementById('complete-time-val');
        const badgeBanner = document.getElementById('complete-badge-banner');
        const badgeText = document.getElementById('complete-badge-text');

        if (titleEl) {
            titleEl.textContent = stats.levelNumber 
                ? `Level ${stats.levelNumber} Complete!`
                : `Level Complete!`;
        }

        if (subtitleEl) {
            if (stats.category) {
                const modeLabel = stats.mode ? stats.mode.toUpperCase() : 'PUZZLE';
                subtitleEl.textContent = `${stats.category} • ${modeLabel}`;
                subtitleEl.classList.remove('hidden');
            } else {
                subtitleEl.classList.add('hidden');
            }
        }

        if (baseScoreEl) baseScoreEl.textContent = stats.baseScore !== undefined ? stats.baseScore : '0';
        if (bonusScoreEl) bonusScoreEl.textContent = stats.puzzleBonus !== undefined ? `+${stats.puzzleBonus}` : '+200';
        if (totalScoreEl) totalScoreEl.textContent = stats.totalScore !== undefined ? stats.totalScore : (window.scoring ? window.scoring.getScore() : '0');

        if (timeRow && timeVal) {
            if (stats.timeTaken !== undefined) {
                const mins = Math.floor(stats.timeTaken / 60).toString().padStart(2, '0');
                const secs = (stats.timeTaken % 60).toString().padStart(2, '0');
                timeVal.textContent = `${mins}:${secs}`;
                timeRow.style.display = 'flex';
            } else {
                timeRow.style.display = 'none';
            }
        }

        // Unlocked Achievement Notification Banner
        if (badgeBanner && badgeText) {
            if (stats.unlockedAchievements && stats.unlockedAchievements.length > 0) {
                const badgeNames = stats.unlockedAchievements.map(a => a.name).join(', ');
                badgeText.textContent = `Unlocked: ${badgeNames}`;
                badgeBanner.classList.remove('hidden');
            } else {
                badgeBanner.classList.add('hidden');
            }
        }

        const termsContainer = document.getElementById('complete-terms-learned');
        if (termsContainer) {
            const terms = Array.isArray(stats.terms) ? stats.terms : [];
            let termsHtml = '';
            
            if (terms.length > 0) {
                termsHtml = `
                    <div class="mt-4 mb-3">
                        <h4 class="font-bold text-xs text-slate-500 uppercase tracking-wider mb-2 text-center">Solved Medical Terms (Tap to learn)</h4>
                        <div class="flex flex-wrap justify-center gap-2" id="level-terms-list">
                        </div>
                    </div>
                `;
            }
            
            termsContainer.innerHTML = termsHtml;
            
            const listEl = termsContainer.querySelector('#level-terms-list');
            if (listEl && terms.length > 0) {
                terms.forEach(t => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'mastered-term-chip';
                    const termText = t.displayTerm || t.normalizedTerm || t.term || '';
                    btn.innerHTML = `<span>${termText}</span><span class="text-[10px] text-[#0084ff]">&rarr;</span>`;
                    btn.addEventListener('click', () => {
                        this.showDefinition(t);
                    });
                    listEl.appendChild(btn);
                });
            }
        }

        if (this.completeModal) {
            this.completeModal.classList.remove('hidden');
            
            // 3D Modal Animation
            const content = this.completeModal.querySelector('.modal-content');
            if (content && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                content.animate([
                    { opacity: 0, transform: 'scale(0.95) translateY(15px)' },
                    { opacity: 1, transform: 'scale(1) translateY(0)' }
                ], {
                    duration: 300,
                    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
                    fill: 'forwards'
                });
            }
        }
        
        if (window.animations && window.animations.initParticleSystem) {
            window.animations.initParticleSystem(document.body);
        }
        
        this.fireConfetti();
        if (window.app && window.app.setMascotState) {
            window.app.setMascotState('excited');
        }
    }

    fireConfetti() {
        for (let i = 0; i < 40; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            const colors = ['#0084ff', '#00d2ff', '#10b981', '#f59e0b', '#6366f1'];
            const color = colors[Math.floor(Math.random() * colors.length)];
            const left = Math.random() * 100 + 'vw';
            const animationDelay = Math.random() * 0.4 + 's';
            const duration = Math.random() * 1 + 2 + 's';
            
            confetti.style.backgroundColor = color;
            confetti.style.left = left;
            confetti.style.animationDelay = animationDelay;
            confetti.style.animationDuration = duration;
            
            document.body.appendChild(confetti);
            setTimeout(() => { confetti.remove(); }, 3500);
        }
    }

    showCategoryComplete(category, mode = 'crossword') {
        this.hideAll();
        
        let modal = document.getElementById('category-complete-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'category-complete-modal';
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-content text-center max-w-md mx-auto p-8 rounded-3xl bg-surface border border-surface-variant shadow-2xl">
                <h2 class="text-2xl sm:text-3xl font-heading font-black text-on-surface mb-2">CATEGORY COMPLETE</h2>
                <p class="text-sm font-bold text-primary mb-4">${category}</p>
                <p class="text-xs font-semibold text-on-surface-variant mb-6">
                    You have completed all levels in the <strong class="text-on-surface">${category}</strong> category.
                </p>
                
                <div class="flex flex-col sm:flex-row gap-3">
                    <button id="btn-cat-dashboard" class="flex-1 bg-surface-variant hover:bg-slate-200 text-on-surface py-3.5 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer">
                        Dashboard
                    </button>
                    <button id="btn-cat-levels" class="flex-1 bg-primary hover:bg-primary-dark text-white py-3.5 px-4 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer">
                        All Levels
                    </button>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        this.fireConfetti();
        if (window.app && window.app.setMascotState) window.app.setMascotState('excited');

        modal.querySelector('#btn-cat-dashboard').addEventListener('click', () => {
            modal.classList.add('hidden');
            if (window.app) window.app.navigate('dashboard');
        });

        modal.querySelector('#btn-cat-levels').addEventListener('click', () => {
            modal.classList.add('hidden');
            if (window.app) window.app.navigate('level-select', { mode: mode, category: category });
        });
    }

    showGameMasterCelebration() {
        this.hideAll();

        let modal = document.getElementById('game-master-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'game-master-modal';
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-content text-center max-w-lg mx-auto p-8 rounded-3xl bg-surface border-2 border-amber-400 shadow-2xl">
                <h2 class="text-3xl sm:text-4xl font-heading font-black text-amber-950 mb-1">GAME MASTER</h2>
                <div class="inline-block bg-amber-100 text-amber-900 text-xs font-bold px-3.5 py-1 rounded-full uppercase tracking-wider mb-4 border border-amber-300">
                    100% Game Completed
                </div>
                <p class="text-sm font-semibold text-on-surface mb-6">
                    You have mastered all levels across all clinical categories in Medical Word Quest.
                </p>
                
                <div class="flex flex-col sm:flex-row gap-3">
                    <button id="btn-master-dashboard" class="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-3.5 px-4 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        this.fireConfetti();
        if (window.app && window.app.setMascotState) window.app.setMascotState('excited');

        modal.querySelector('#btn-master-dashboard').addEventListener('click', () => {
            modal.classList.add('hidden');
            if (window.app) window.app.navigate('dashboard');
        });
    }

    hideAll() {
        if (this.defModal) this.defModal.classList.add('hidden');
        if (this.completeModal) this.completeModal.classList.add('hidden');
        const preModal = document.getElementById('pre-game-modal');
        if (preModal) preModal.classList.add('hidden');
        const howToPlayModal = document.getElementById('how-to-play-modal');
        if (howToPlayModal) {
            howToPlayModal.classList.remove('active');
            howToPlayModal.classList.add('hidden');
            howToPlayModal.setAttribute('aria-hidden', 'true');
        }
        const endModal = document.getElementById('end-game-notice-modal');
        if (endModal) endModal.classList.add('hidden');
        const catModal = document.getElementById('category-complete-modal');
        if (catModal) catModal.classList.add('hidden');
        const gmModal = document.getElementById('game-master-modal');
        if (gmModal) gmModal.classList.add('hidden');
        
        if (window.app && window.app.setMascotState) {
            window.app.setMascotState('idle');
        }
    }
}

window.ModalUI = ModalUI;
window.modalUI = new ModalUI();

// Also initialize on DOMContentLoaded if DOM wasn't ready
window.addEventListener('DOMContentLoaded', () => {
    if (!window.modalUI || !window.modalUI.defModal) {
        window.modalUI = new ModalUI();
    }
});
