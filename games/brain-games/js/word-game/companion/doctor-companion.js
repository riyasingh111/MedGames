/**
 * ============================================================================
 * Virtual 3D Red Panda Pet Companion Engine
 * Medindia Medical Word Quest - Interactive 3D Red Panda Pet System
 * ============================================================================
 * Features:
 * - Adorable, expressive 3D Red Panda virtual pet companion
 * - 100% genuine alpha-transparent background seamlessly blending with game
 * - Permanently mounted & visible avatar that never unmounts or disappears
 * - Independent dialogue panel: Close/Minimize affects ONLY the dialogue bubble
 * - No automatic dialogue reopening once closed by the user
 * - Web Speech API synthesis with synchronized voice playback
 * - Expressive 3D parallax tracking, idle breathing, tail wagging, and blinking
 * - Comprehensive animation suite (running, jumping, spinning, dancing, backflip)
 * - Special visual effects: dust puffs, star sparkles, confetti shower
 * - Pet name personalization integrated with milestone badge flow
 * - Red Panda Pet Style Studio (fur mood tints and charming accessories)
 * ============================================================================
 */

(function () {
    'use strict';

    // Default configuration for the Red Panda companion
    const DEFAULT_CONFIG = {
        petName: '',             // Saved pet name (e.g. Coco, Rusty, etc.)
        furTheme: 'classic_rusty', // classic_rusty, cinnamon_gold, ruby_sunset, forest_amber, midnight_panda
        accessory: 'none',       // none, scarf, pin, glasses, headband, blossom
        voiceEnabled: true,
        dialogueEnabled: true,
        dialogueDismissed: false, // Tracks if user manually closed dialogue
        isDockCollapsed: false   // Tracks if user collapsed dock controls
    };

    // Red Panda fur mood themes
    const RED_PANDA_FUR_THEMES = {
        classic_rusty: {
            name: "Classic Rusty",
            desc: "Natural vibrant reddish-orange coat with cream accents",
            color: "#ea580c",
            filter: "none"
        },
        cinnamon_gold: {
            name: "Cinnamon Gold",
            desc: "Warm golden-amber glow with toasted honey tints",
            color: "#d97706",
            filter: "sepia(0.25) saturate(1.3) hue-rotate(-12deg) brightness(1.04)"
        },
        ruby_sunset: {
            name: "Ruby Sunset",
            desc: "Deep vibrant crimson with rich sunset warmth",
            color: "#dc2626",
            filter: "hue-rotate(345deg) saturate(1.25) contrast(1.05)"
        },
        forest_amber: {
            name: "Forest Amber",
            desc: "Earthy autumn woodland tone with lush warm contrast",
            color: "#b45309",
            filter: "sepia(0.35) hue-rotate(15deg) saturate(1.15)"
        },
        midnight_panda: {
            name: "Midnight Panda",
            desc: "Mystic sleek dark coat with shimmering highlights",
            color: "#334155",
            filter: "brightness(0.85) contrast(1.2) saturate(0.85)"
        }
    };

    // Pet accessories
    const RED_PANDA_ACCESSORIES = {
        none: { name: "Natural Look", icon: "✨", desc: "Pure fluffy natural style" },
        scarf: { name: "Explorer Scarf", icon: "🧣", desc: "Adventurous cozy red neck scarf" },
        pin: { name: "Quest Star Pin", icon: "⭐", desc: "MedWord shiny gold achievement star" },
        glasses: { name: "Smart Glasses", icon: "👓", desc: "Scholarly round spectacles" },
        headband: { name: "Athletic Headband", icon: "⚡", desc: "Sporty medical quest energy band" },
        blossom: { name: "Cherry Blossom", icon: "🌸", desc: "Delicate spring blossom ear flower" }
    };

    // Priority rank for animations (higher number = higher priority)
    const ANIMATION_PRIORITY = {
        idle: 0,
        lookAround: 1,
        earTwitch: 1,
        tailWag: 1,
        stretch: 1,
        happyBounce: 1,
        walk: 2,
        run: 2,
        sprint: 2,
        dash: 2,
        skidStop: 2,
        runIn: 2,
        runOut: 2,
        hop: 2,
        land: 2,
        wave: 2,
        thinking: 2,
        think: 2,
        shuffle: 3,
        encouragement: 3,
        encourage: 3,
        jump: 3,
        doubleJump: 3,
        spinJump: 3,
        backflip: 3,
        greeting: 3,
        levelStart: 3,
        success: 4,
        correctAnswer: 4,
        bonusWord: 4,
        celebrationDance: 5,
        levelComplete: 5,
        gameComplete: 6
    };

    class RedPandaCompanion {
        constructor() {
            this.config = this.loadConfig();
            this.petName = this.loadPetName();
            this.state = 'idle';
            this.currentPriority = 0;
            this.currentDialogue = "";
            this.isSpeaking = false;
            this.speechUtterance = null;
            this.autoHideTimer = null;
            this.blinkTimer = null;
            this.ambientTimer = null;
            this.stateResetTimer = null;
            this.initialized = false;
            this.dialogueDismissedByUser = !!this.config.dialogueDismissed;

            // Mobile contextual visibility state
            this.isMobileHidden = false;
            this.mobileInactivityTimer = null;
            this.activeActivityMinUntil = 0;

            // Transparent 3D Red Panda asset
            this.baseImageUrl = '/MedGames/games/brain-games/images/companion/red-panda-base.png';
        }

        /**
         * Checks if the current viewport matches the mobile breakpoint (<= 768px)
         */
        isMobile() {
            return typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;
        }

        /**
         * Loads configuration from storage or returns default
         */
        loadConfig() {
            let saved = null;
            try {
                if (window.storage && typeof window.storage.get === 'function') {
                    saved = window.storage.get('mwq_companion_config', null);
                }
                if (!saved && typeof localStorage !== 'undefined') {
                    const item = localStorage.getItem('mwq_companion_config');
                    if (item) saved = JSON.parse(item);
                }
            } catch (e) {
                console.warn('[RedPandaCompanion] Failed to read stored config', e);
            }
            return { ...DEFAULT_CONFIG, ...(saved || {}) };
        }

        /**
         * Loads the pet name from storage
         */
        loadPetName() {
            let name = '';
            try {
                if (window.storage && typeof window.storage.get === 'function') {
                    name = window.storage.get('mwq_pet_name', '');
                }
                if (!name && typeof localStorage !== 'undefined') {
                    name = localStorage.getItem('mwq_pet_name') || '';
                }
            } catch (e) {}

            if (!name && this.config && this.config.petName) {
                name = this.config.petName;
            }

            return (name && typeof name === 'string') ? name.trim() : '';
        }

        /**
         * Gets the current display name of the pet (falls back to "Panda" if unset)
         */
        getPetName() {
            return this.petName || '';
        }

        getDisplayName() {
            return this.petName || 'Panda';
        }

        /**
         * Sets and persists the pet name, updating UI and dialogue
         */
        setPetName(newName) {
            if (!newName || typeof newName !== 'string') return;
            const clean = newName.trim();
            if (!clean) return;

            this.petName = clean;
            this.saveConfig({ petName: clean });

            try {
                if (window.storage && typeof window.storage.set === 'function') {
                    window.storage.set('mwq_pet_name', clean);
                }
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('mwq_pet_name', clean);
                }
            } catch (e) {}

            // Update UI name tags
            this.updatePetNameDisplay();
        }

        updatePetNameDisplay() {
            const displayName = this.getDisplayName();
            const tagEl = document.getElementById('doc-pet-name-display');
            if (tagEl) {
                tagEl.textContent = displayName;
            }
            const modalNameInput = document.getElementById('rp-customizer-name-input');
            if (modalNameInput && !modalNameInput.matches(':focus')) {
                modalNameInput.value = this.petName;
            }
            const previewTag = document.getElementById('doc-preview-tag');
            if (previewTag) {
                const theme = RED_PANDA_FUR_THEMES[this.config.furTheme] || RED_PANDA_FUR_THEMES.classic_rusty;
                previewTag.textContent = `${displayName} • ${theme.name}`;
            }
        }

        /**
         * Persists configuration to storage
         */
        saveConfig(newConfig) {
            this.config = { ...this.config, ...newConfig };
            try {
                if (window.storage && typeof window.storage.set === 'function') {
                    window.storage.set('mwq_companion_config', this.config);
                }
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('mwq_companion_config', JSON.stringify(this.config));
                }
            } catch (e) {
                console.warn('[RedPandaCompanion] Failed to save config', e);
            }
            this.applyAppearance();
        }

        /**
         * Initializes the companion UI, 3D stage, and event hooks
         */
        init() {
            if (this.initialized) return;

            // Don't duplicate if already mounted
            if (document.getElementById('doc-companion-widget')) return;

            this.createDOM();
            this.setupPointerTracking();
            this.setupBlinkingLoop();
            this.setupAmbientBehaviorLoop();
            this.applyAppearance();
            this.updatePetNameDisplay();
            this.bindGameplayEvents();
            this.bindProfileIntegration();
            this.setupResizeListener();

            this.initialized = true;

            if (this.isMobile()) {
                // Phones: start tucked away behind the paw button
                this.hideMobileCompanion();
            } else {
                // Desktop: permanently visible as usual
                if (!this.dialogueDismissedByUser) {
                    setTimeout(() => {
                        this.handleGameStartGreeting();
                    }, 1200);
                }
            }
        }

        /**
         * Creates DOM structure for the companion widget and customizer modal
         */
        createDOM() {
            const petNameDisplay = this.getDisplayName();

            const widgetHtml = `
                <!-- Call-Companion Floating Button (Mobile Only) -->
                <button type="button" id="doc-btn-call-companion" class="hidden" title="Call Red Panda Pet Companion" aria-label="Call Red Panda Pet Companion">
                    <span aria-hidden="true">🐾</span>
                </button>

                <div id="doc-companion-widget" class="${this.config.isDockCollapsed ? 'dock-collapsed' : ''}">
                    <!-- Speech Bubble (Independent dialogue panel) -->
                    <div id="doc-speech-bubble" class="doc-speech-bubble hidden" role="status" aria-live="polite">
                        <div class="doc-bubble-header">
                            <div class="doc-name-tag">
                                <span>🐾</span>
                                <span id="doc-pet-name-display">${petNameDisplay}</span>
                                <span class="doc-badge-pill">Pet Companion</span>
                                <span id="doc-wave-indicator" class="doc-wave-indicator">
                                    <span class="doc-wave-bar"></span>
                                    <span class="doc-wave-bar"></span>
                                    <span class="doc-wave-bar"></span>
                                </span>
                            </div>
                            <div class="doc-bubble-actions">
                                <button type="button" id="doc-btn-replay-speech" class="doc-bubble-btn" title="Replay Voice (↺)" aria-label="Replay speech">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M21 2v6h-6"></path>
                                        <path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path>
                                        <path d="M3 22v-6h6"></path>
                                        <path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path>
                                    </svg>
                                </button>
                                <button type="button" id="doc-btn-close-bubble" class="doc-bubble-btn" title="Close Dialogue" aria-label="Close dialogue panel">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                        <line x1="18" y1="6" x2="6" y2="18"></line>
                                        <line x1="6" y1="6" x2="18" y2="18"></line>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <p id="doc-speech-text" class="doc-speech-text"></p>
                    </div>

                    <!-- 3D Red Panda Stage Card (Permanently Visible) -->
                    <div id="doc-stage-card" class="doc-stage-card" title="Click to interact with your Red Panda pet">
                        <!-- Soft Contact Shadow -->
                        <div class="doc-pedestal" id="doc-pedestal"></div>
                        
                        <!-- 3D Avatar Viewport -->
                        <div class="doc-avatar-viewport" id="doc-avatar-viewport">
                            <div class="doc-character-rig" id="doc-character-rig">
                                <div class="doc-character-canvas-wrap">
                                    <img id="doc-character-img" src="${this.baseImageUrl}" alt="Red Panda Pet" class="doc-character-img" />
                                    
                                    <!-- Expression & Effects Overlay Layer -->
                                    <div class="doc-overlay-layer">
                                        <!-- Blinking Eyelids for Red Panda's Eyes -->
                                        <div class="rp-blink-overlay" id="rp-blink-overlay">
                                            <div class="rp-blink-lid"></div>
                                            <div class="rp-blink-lid"></div>
                                        </div>

                                        <!-- Thinking Bubble Indicator -->
                                        <div class="doc-thinking-bubble">💡</div>

                                        <!-- Accessories -->
                                        <!-- Explorer Scarf -->
                                        <svg id="doc-scarf-overlay" viewBox="0 0 100 60" style="position:absolute; top:78px; left:46px; width:40px; height:24px; display:none; pointer-events:none; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
                                            <path d="M10 10 Q50 32 90 10 Q85 30 50 36 Q15 30 10 10 Z" fill="#dc2626" />
                                            <path d="M35 24 Q38 48 42 54 L52 52 Q46 42 43 25 Z" fill="#b91c1c" />
                                        </svg>

                                        <!-- Quest Star Pin -->
                                        <div id="doc-pin-overlay" style="position:absolute; top:92px; left:62px; font-size:13px; display:none; filter:drop-shadow(0 1px 3px rgba(0,0,0,0.4));">⭐</div>

                                        <!-- Smart Glasses -->
                                        <svg id="doc-glasses-overlay" viewBox="0 0 100 50" style="position:absolute; top:40px; left:44px; width:46px; height:22px; display:none; pointer-events:none; filter:drop-shadow(0 1px 2px rgba(0,0,0,0.4));">
                                            <circle cx="28" cy="25" r="14" fill="none" stroke="#1e293b" stroke-width="3" />
                                            <circle cx="72" cy="25" r="14" fill="none" stroke="#1e293b" stroke-width="3" />
                                            <line x1="42" y1="25" x2="58" y2="25" stroke="#1e293b" stroke-width="3" />
                                            <path d="M14 23 Q6 19 0 14" fill="none" stroke="#1e293b" stroke-width="2.5" />
                                            <path d="M86 23 Q94 19 100 14" fill="none" stroke="#1e293b" stroke-width="2.5" />
                                        </svg>

                                        <!-- Athletic Headband -->
                                        <div id="doc-headband-overlay" style="position:absolute; top:28px; left:42px; width:46px; height:6px; background:linear-gradient(90deg, #f59e0b, #ea580c); border-radius:3px; display:none; transform:rotate(-1deg); box-shadow:0 1px 3px rgba(0,0,0,0.25);"></div>

                                        <!-- Cherry Blossom Flower -->
                                        <div id="doc-blossom-overlay" style="position:absolute; top:18px; left:82px; font-size:16px; display:none; filter:drop-shadow(0 1px 2px rgba(0,0,0,0.3));">🌸</div>

                                        <!-- Dust Puffs Beneath Paws -->
                                        <div class="rp-dust-container">
                                            <span class="rp-dust-puff rp-dust-puff-1"></span>
                                            <span class="rp-dust-puff rp-dust-puff-2"></span>
                                        </div>

                                        <!-- Celebration Sparkles -->
                                        <div class="rp-sparkles-wrap">
                                            <span class="doc-sparkle doc-sparkle-1">⭐</span>
                                            <span class="doc-sparkle doc-sparkle-2">✨</span>
                                            <span class="doc-sparkle doc-sparkle-3">🌟</span>
                                            <span class="doc-sparkle doc-sparkle-4">✨</span>
                                        </div>

                                        <!-- Confetti Shower -->
                                        <div class="rp-confetti-container">
                                            <span class="rp-confetti-piece rp-confetti-1"></span>
                                            <span class="rp-confetti-piece rp-confetti-2"></span>
                                            <span class="rp-confetti-piece rp-confetti-3"></span>
                                            <span class="rp-confetti-piece rp-confetti-4"></span>
                                            <span class="rp-confetti-piece rp-confetti-5"></span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Docked Quick Controls -->
                        <div class="doc-controls-dock" id="doc-controls-dock">
                            <!-- Voice Mute / Unmute -->
                            <button type="button" id="doc-btn-mute" class="doc-ctrl-btn ${this.config.voiceEnabled ? '' : 'active'}" title="${this.config.voiceEnabled ? 'Mute Voice' : 'Unmute Voice'}" aria-label="Toggle voice">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                                    ${this.config.voiceEnabled 
                                        ? '<path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>' 
                                        : '<line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>'}
                                </svg>
                            </button>

                            <!-- Pet Style Studio Entry Point -->
                            <button type="button" id="doc-btn-open-customizer" class="doc-ctrl-btn btn-customize" title="Red Panda Pet Studio" aria-label="Open pet studio">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
                                    <circle cx="12" cy="12" r="3"></circle>
                                </svg>
                            </button>

                            <!-- Collapse / Expand Quick Controls -->
                            <button type="button" id="doc-btn-minimize" class="doc-ctrl-btn" title="Minimize / Expand Panel" aria-label="Minimize companion panel">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="6 9 12 15 18 9"></polyline>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Customizer Modal (Red Panda Pet Studio) -->
                <div id="doc-customizer-modal" class="hidden" role="dialog" aria-modal="true" aria-labelledby="doc-customizer-heading">
                    <div class="doc-customizer-card">
                        <!-- Header -->
                        <div class="doc-customizer-header">
                            <div class="doc-customizer-title">
                                <span style="font-size: 1.6rem;">🐾</span>
                                <div>
                                    <h2 id="doc-customizer-heading">Red Panda Pet Studio</h2>
                                    <div class="doc-customizer-subtitle">Personalize your 3D red panda's name, fur tone, and accessories</div>
                                </div>
                            </div>
                            <button type="button" id="doc-btn-close-customizer" class="doc-bubble-btn" style="padding: 6px;" aria-label="Close customizer">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </button>
                        </div>

                        <!-- Body (Live Preview + Options) -->
                        <div class="doc-customizer-body">
                            <!-- Live Preview Column -->
                            <div class="doc-preview-pane">
                                <div class="doc-preview-stage">
                                    <div class="doc-character-rig" id="doc-preview-character-rig">
                                        <div class="doc-character-canvas-wrap">
                                            <img id="doc-preview-img" src="${this.baseImageUrl}" alt="Live Preview" class="doc-character-img" />
                                            
                                            <svg id="doc-preview-scarf" viewBox="0 0 100 60" style="position:absolute; top:78px; left:46px; width:40px; height:24px; display:none; pointer-events:none;">
                                                <path d="M10 10 Q50 32 90 10 Q85 30 50 36 Q15 30 10 10 Z" fill="#dc2626" />
                                                <path d="M35 24 Q38 48 42 54 L52 52 Q46 42 43 25 Z" fill="#b91c1c" />
                                            </svg>
                                            <div id="doc-preview-pin" style="position:absolute; top:92px; left:62px; font-size:13px; display:none;">⭐</div>
                                            <svg id="doc-preview-glasses" viewBox="0 0 100 50" style="position:absolute; top:40px; left:44px; width:46px; height:22px; display:none; pointer-events:none;">
                                                <circle cx="28" cy="25" r="14" fill="none" stroke="#1e293b" stroke-width="3" />
                                                <circle cx="72" cy="25" r="14" fill="none" stroke="#1e293b" stroke-width="3" />
                                                <line x1="42" y1="25" x2="58" y2="25" stroke="#1e293b" stroke-width="3" />
                                            </svg>
                                            <div id="doc-preview-headband" style="position:absolute; top:28px; left:42px; width:46px; height:6px; background:#ea580c; border-radius:3px; display:none;"></div>
                                            <div id="doc-preview-blossom" style="position:absolute; top:18px; left:82px; font-size:16px; display:none;">🌸</div>
                                        </div>
                                    </div>
                                </div>
                                <div class="doc-preview-tag" id="doc-preview-tag">${petNameDisplay} — Classic Rusty</div>
                            </div>

                            <!-- Options Column with Category Tabs -->
                            <div class="doc-options-pane">
                                <!-- Pet Name Input Row -->
                                <div class="bg-amber-50/70 p-3 rounded-2xl border border-amber-200/80 text-left">
                                    <label for="rp-customizer-name-input" class="block text-xs font-black text-amber-900 uppercase tracking-wider mb-1">
                                        Pet Name
                                    </label>
                                    <input 
                                        type="text" 
                                        id="rp-customizer-name-input" 
                                        maxlength="15" 
                                        value="${this.petName}" 
                                        placeholder="Name your red panda (e.g. Coco)" 
                                        class="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl font-bold text-slate-800 text-sm focus:border-amber-500 focus:outline-none shadow-sm"
                                    />
                                </div>

                                <div class="doc-tabs-row">
                                    <button type="button" class="doc-tab-btn active" data-tab="furTheme">Fur Theme</button>
                                    <button type="button" class="doc-tab-btn" data-tab="accessories">Accessories</button>
                                    <button type="button" class="doc-tab-btn" data-tab="actions">Play Actions</button>
                                </div>

                                <!-- Tab 1: Fur Mood Themes -->
                                <div class="doc-tab-content active" id="tab-content-furTheme">
                                    <h3 class="doc-section-heading">Select Fur Mood Theme</h3>
                                    <div class="doc-swatch-grid" id="grid-fur-options"></div>
                                </div>

                                <!-- Tab 2: Accessories -->
                                <div class="doc-tab-content" id="tab-content-accessories">
                                    <h3 class="doc-section-heading">Select Cute Companion Gear</h3>
                                    <div class="doc-swatch-grid" id="grid-accessory-options"></div>
                                </div>

                                <!-- Tab 3: Interactive Play Actions -->
                                <div class="doc-tab-content" id="tab-content-actions">
                                    <h3 class="doc-section-heading">Test 3D Animations & Tricks</h3>
                                    <div class="grid grid-cols-2 gap-2 text-left" id="grid-action-buttons">
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="jump">
                                            <span>🦘 Cheerful Jump</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="doubleJump">
                                            <span>⚡ Double Jump</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="spinJump">
                                            <span>🌪️ Spin Jump</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="backflip">
                                            <span>🤸 Backflip</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="celebrationDance">
                                            <span>💃 Victory Dance</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="run">
                                            <span>🐾 Run Stride</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="stretch">
                                            <span>🧘 Play Stretch</span>
                                        </button>
                                        <button type="button" class="rp-test-anim-btn py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-all cursor-pointer" data-anim="wave">
                                            <span>👋 Friendly Wave</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Footer -->
                        <div class="doc-customizer-footer">
                            <button type="button" id="doc-btn-reset-default" class="doc-btn-reset">Reset to Default</button>
                            <button type="button" id="doc-btn-apply-customizer" class="doc-btn-apply">Save & Apply Changes</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', widgetHtml);
            this.bindWidgetControls();
            this.buildCustomizerOptions();
        }

        /**
         * Sets up 3D parallax pointer tracking so the Red Panda turns toward the cursor
         */
        setupPointerTracking() {
            const viewport = document.getElementById('doc-avatar-viewport');
            const rig = document.getElementById('doc-character-rig');
            if (!viewport || !rig) return;

            const handlePointer = (e) => {
                // Skip tracking if hidden on mobile
                if (this.isMobile() && this.isMobileHidden) return;
                // Don't override aggressive acrobatics while active
                if (this.currentPriority >= ANIMATION_PRIORITY.jump) return;

                const rect = viewport.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;

                const deltaX = (e.clientX - centerX) / (window.innerWidth / 2);
                const deltaY = (e.clientY - centerY) / (window.innerHeight / 2);

                const rotY = Math.max(-18, Math.min(18, deltaX * 22));
                const rotX = Math.max(-12, Math.min(12, -deltaY * 15));

                rig.style.transform = `rotateY(${rotY}deg) rotateX(${rotX}deg) translateY(${Math.abs(deltaX) * 2}px)`;
            };

            window.addEventListener('mousemove', handlePointer, { passive: true });
        }

        /**
         * Sets up natural random blinking loop for large panda eyes
         */
        setupBlinkingLoop() {
            const triggerBlink = () => {
                if (!(this.isMobile() && this.isMobileHidden)) {
                    const rig = document.getElementById('doc-character-rig');
                    if (rig && !rig.classList.contains('blinking')) {
                        rig.classList.add('blinking');
                        setTimeout(() => {
                            rig.classList.remove('blinking');
                        }, 220);
                    }
                }
                const nextInterval = 2600 + Math.random() * 3200;
                this.blinkTimer = setTimeout(triggerBlink, nextInterval);
            };
            this.blinkTimer = setTimeout(triggerBlink, 2000);
        }

        /**
         * Sets up natural ambient behavior variations (tail wag, look around, ear twitch)
         */
        setupAmbientBehaviorLoop() {
            const triggerAmbient = () => {
                // Only trigger if in idle state and not hidden on mobile
                if (this.state === 'idle' && this.currentPriority <= ANIMATION_PRIORITY.idle) {
                    if (!(this.isMobile() && this.isMobileHidden)) {
                        const ambientBehaviors = ['lookAround', 'earTwitch', 'tailWag', 'happyBounce'];
                        const chosen = ambientBehaviors[Math.floor(Math.random() * ambientBehaviors.length)];
                        this.setState(chosen, 2400);
                    }
                }
                const nextDelay = 4500 + Math.random() * 5500;
                this.ambientTimer = setTimeout(triggerAmbient, nextDelay);
            };
            this.ambientTimer = setTimeout(triggerAmbient, 5000);
        }

        /**
         * Binds controls for widget clicks (mute, customize, minimize, speech)
         */
        bindWidgetControls() {
            const stageCard = document.getElementById('doc-stage-card');
            const btnMute = document.getElementById('doc-btn-mute');
            const btnCustomize = document.getElementById('doc-btn-open-customizer');
            const btnMinimize = document.getElementById('doc-btn-minimize');
            const btnCloseBubble = document.getElementById('doc-btn-close-bubble');
            const btnReplay = document.getElementById('doc-btn-replay-speech');
            const btnCall = document.getElementById('doc-btn-call-companion');

            // Call-Companion button (Mobile only)
            if (btnCall) {
                btnCall.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.calledByPlayer = true;
                    this.handleCallCompanionClick();
                });
            }

            // Click avatar stage card -> user explicitly interacts with the pet
            if (stageCard) {
                stageCard.addEventListener('click', (e) => {
                    if (e.target.closest('.doc-controls-dock') || e.target.closest('.doc-speech-bubble')) return;
                    
                    // User explicitly tapped pet -> reset dismissed flag and play friendly quote
                    this.dialogueDismissedByUser = false;
                    this.saveConfig({ dialogueDismissed: false });
                    this.handleCompanionTapInteraction();
                });
            }

            // Mute / Unmute
            if (btnMute) {
                btnMute.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleVoice();
                });
            }

            // Open Pet Studio Customizer
            if (btnCustomize) {
                btnCustomize.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openCustomizer();
                });
            }

            // Minimize / Collapse Controls (Affects ONLY dock/dialogue, Avatar remains 100% visible)
            if (btnMinimize) {
                btnMinimize.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleDockCollapse();
                });
            }

            // Close Dialogue Panel button -> Closes ONLY dialogue bubble, Avatar stays permanently visible
            if (btnCloseBubble) {
                btnCloseBubble.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.closeDialoguePanel();
                });
            }

            // Replay Speech
            if (btnReplay) {
                btnReplay.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.dialogueDismissedByUser = false;
                    this.saveConfig({ dialogueDismissed: false });
                    if (this.currentDialogue) {
                        this.speak(this.currentDialogue, { forceReplay: true });
                    }
                });
            }

            // Bind Customizer Modal Actions
            const modal = document.getElementById('doc-customizer-modal');
            const btnCloseCustomizer = document.getElementById('doc-btn-close-customizer');
            const btnApplyCustomizer = document.getElementById('doc-btn-apply-customizer');
            const btnResetDefault = document.getElementById('doc-btn-reset-default');

            if (btnCloseCustomizer) {
                btnCloseCustomizer.addEventListener('click', () => this.closeCustomizer());
            }

            if (modal) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) this.closeCustomizer();
                });
            }

            if (btnApplyCustomizer) {
                btnApplyCustomizer.addEventListener('click', () => {
                    const nameInput = document.getElementById('rp-customizer-name-input');
                    const newName = nameInput ? nameInput.value.trim() : '';
                    if (newName) {
                        this.setPetName(newName);
                    }

                    this.saveConfig(this.tempPreviewConfig || this.config);
                    this.closeCustomizer();
                    this.setState('celebrationDance', 3200);
                    const name = this.getDisplayName();
                    this.speak(`${name} loves the new style! Ready for adventure!`);
                });
            }

            if (btnResetDefault) {
                btnResetDefault.addEventListener('click', () => {
                    this.tempPreviewConfig = { ...DEFAULT_CONFIG, petName: this.petName };
                    this.renderCustomizerSelections();
                    this.updatePreviewStage();
                });
            }

            // Tab switching in customizer
            const tabs = document.querySelectorAll('.doc-tab-btn');
            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    tabs.forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    const tabKey = tab.dataset.tab;
                    document.querySelectorAll('.doc-tab-content').forEach(c => c.classList.remove('active'));
                    const targetContent = document.getElementById(`tab-content-${tabKey}`);
                    if (targetContent) targetContent.classList.add('active');
                });
            });

            // Interactive test animation buttons inside studio
            document.querySelectorAll('.rp-test-anim-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const anim = btn.dataset.anim;
                    this.setState(anim, 2800);
                });
            });
        }

        /**
         * Builds customizer swatch cards for Fur Mood Themes and Accessories
         */
        buildCustomizerOptions() {
            // Fur Themes
            const furGrid = document.getElementById('grid-fur-options');
            if (furGrid) {
                furGrid.innerHTML = Object.entries(RED_PANDA_FUR_THEMES).map(([key, item]) => `
                    <div class="doc-option-card ${this.config.furTheme === key ? 'selected' : ''}" data-category="furTheme" data-val="${key}">
                        <div class="doc-color-indicator" style="background: ${item.color};"></div>
                        <div class="doc-option-name">${item.name}</div>
                        <div class="doc-option-desc">${item.desc}</div>
                    </div>
                `).join('');
            }

            // Accessories
            const accGrid = document.getElementById('grid-accessory-options');
            if (accGrid) {
                accGrid.innerHTML = Object.entries(RED_PANDA_ACCESSORIES).map(([key, item]) => `
                    <div class="doc-option-card ${this.config.accessory === key ? 'selected' : ''}" data-category="accessory" data-val="${key}">
                        <div style="font-size: 24px; margin-bottom: 4px;">${item.icon}</div>
                        <div class="doc-option-name">${item.name}</div>
                        <div class="doc-option-desc">${item.desc}</div>
                    </div>
                `).join('');
            }

            // Wire option clicks
            document.querySelectorAll('.doc-option-card').forEach(card => {
                card.addEventListener('click', () => {
                    const category = card.dataset.category;
                    const val = card.dataset.val;

                    if (!this.tempPreviewConfig) {
                        this.tempPreviewConfig = { ...this.config };
                    }
                    this.tempPreviewConfig[category] = val;

                    document.querySelectorAll(`.doc-option-card[data-category="${category}"]`).forEach(c => c.classList.remove('selected'));
                    card.classList.add('selected');

                    this.updatePreviewStage();
                });
            });
        }

        /**
         * Updates the visual presentation of the main companion rig based on config
         */
        applyAppearance() {
            const img = document.getElementById('doc-character-img');
            const scarf = document.getElementById('doc-scarf-overlay');
            const pin = document.getElementById('doc-pin-overlay');
            const glasses = document.getElementById('doc-glasses-overlay');
            const headband = document.getElementById('doc-headband-overlay');
            const blossom = document.getElementById('doc-blossom-overlay');
            if (!img) return;

            const theme = RED_PANDA_FUR_THEMES[this.config.furTheme] || RED_PANDA_FUR_THEMES.classic_rusty;
            img.style.filter = (theme.filter && theme.filter !== 'none') ? theme.filter : 'none';

            // Handle accessories
            const acc = this.config.accessory;
            if (scarf) scarf.style.display = (acc === 'scarf') ? 'block' : 'none';
            if (pin) pin.style.display = (acc === 'pin') ? 'block' : 'none';
            if (glasses) glasses.style.display = (acc === 'glasses') ? 'block' : 'none';
            if (headband) headband.style.display = (acc === 'headband') ? 'block' : 'none';
            if (blossom) blossom.style.display = (acc === 'blossom') ? 'block' : 'none';

            // Update Mute Button State
            const btnMute = document.getElementById('doc-btn-mute');
            if (btnMute) {
                if (this.config.voiceEnabled) {
                    btnMute.classList.remove('active');
                    btnMute.title = "Mute Voice";
                    btnMute.innerHTML = `
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                        </svg>
                    `;
                } else {
                    btnMute.classList.add('active');
                    btnMute.title = "Unmute Voice";
                    btnMute.innerHTML = `
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                            <line x1="23" y1="9" x2="17" y2="15"></line>
                            <line x1="17" y1="9" x2="23" y2="15"></line>
                        </svg>
                    `;
                }
            }
        }

        /**
         * Updates the live preview stage inside the customizer modal
         */
        updatePreviewStage() {
            const previewConfig = this.tempPreviewConfig || this.config;
            const previewImg = document.getElementById('doc-preview-img');
            const previewScarf = document.getElementById('doc-preview-scarf');
            const previewPin = document.getElementById('doc-preview-pin');
            const previewGlasses = document.getElementById('doc-preview-glasses');
            const previewHeadband = document.getElementById('doc-preview-headband');
            const previewBlossom = document.getElementById('doc-preview-blossom');
            const previewTag = document.getElementById('doc-preview-tag');
            if (!previewImg) return;

            const theme = RED_PANDA_FUR_THEMES[previewConfig.furTheme] || RED_PANDA_FUR_THEMES.classic_rusty;
            previewImg.style.filter = (theme.filter && theme.filter !== 'none') ? theme.filter : 'none';

            const acc = previewConfig.accessory;
            if (previewScarf) previewScarf.style.display = (acc === 'scarf') ? 'block' : 'none';
            if (previewPin) previewPin.style.display = (acc === 'pin') ? 'block' : 'none';
            if (previewGlasses) previewGlasses.style.display = (acc === 'glasses') ? 'block' : 'none';
            if (previewHeadband) previewHeadband.style.display = (acc === 'headband') ? 'block' : 'none';
            if (previewBlossom) previewBlossom.style.display = (acc === 'blossom') ? 'block' : 'none';

            if (previewTag) {
                const name = this.getDisplayName();
                previewTag.textContent = `${name} • ${theme.name}`;
            }
        }

        renderCustomizerSelections() {
            const previewConfig = this.tempPreviewConfig || this.config;
            document.querySelectorAll('.doc-option-card').forEach(card => {
                const cat = card.dataset.category;
                const val = card.dataset.val;
                card.classList.toggle('selected', previewConfig[cat] === val);
            });
        }

        openCustomizer() {
            this.tempPreviewConfig = { ...this.config };
            const modal = document.getElementById('doc-customizer-modal');
            if (modal) {
                modal.classList.remove('hidden');
                setTimeout(() => modal.classList.add('active'), 10);
            }
            const nameInput = document.getElementById('rp-customizer-name-input');
            if (nameInput) nameInput.value = this.petName;

            this.renderCustomizerSelections();
            this.updatePreviewStage();
            this.setState('thinking', 2000);
        }

        closeCustomizer() {
            const modal = document.getElementById('doc-customizer-modal');
            if (modal) {
                modal.classList.remove('active');
                setTimeout(() => modal.classList.add('hidden'), 300);
            }
            this.setState('idle', 0);
            if (this.isMobile()) {
                this.scheduleMobileInactivityCheck(1200);
            }
        }

        /**
         * Closes ONLY the dialogue bubble. The Red Panda Pet stays visible on screen.
         */
        closeDialoguePanel() {
            this.dialogueDismissedByUser = true;
            this.saveConfig({ dialogueDismissed: true });
            this.stopSpeech();
            this.hideDialogue();
            if (this.isMobile()) {
                this.scheduleMobileInactivityCheck(600);
            }
        }

        /**
         * Toggles collapsing the dock controls. The Avatar stays 100% visible on screen permanently.
         */
        toggleDockCollapse() {
            const isCollapsed = !this.config.isDockCollapsed;
            this.saveConfig({ isDockCollapsed: isCollapsed });
            const widget = document.getElementById('doc-companion-widget');
            if (widget) {
                widget.classList.toggle('dock-collapsed', isCollapsed);
            }
            if (isCollapsed) {
                this.closeDialoguePanel();
            }
        }

        toggleVoice() {
            const newVoiceState = !this.config.voiceEnabled;
            this.saveConfig({ voiceEnabled: newVoiceState });
            const name = this.getDisplayName();
            if (!newVoiceState) {
                this.stopSpeech();
                this.setState('idle', 0);
            } else {
                this.setState('greeting', 2400);
                this.speak(`Voice enabled! ${name} is ready to cheer you on.`);
            }
        }

        /**
         * Central animation controller with priority management
         */
        setState(newState, duration = 2500) {
            const rig = document.getElementById('doc-character-rig');
            if (!rig) return;

            const newPriority = ANIMATION_PRIORITY[newState] !== undefined ? ANIMATION_PRIORITY[newState] : 2;

            // Higher priority animations cannot be interrupted by lower priority events
            if (this.currentPriority > newPriority && this.state !== 'idle') {
                return;
            }

            // Clear previous timers
            if (this.stateResetTimer) {
                clearTimeout(this.stateResetTimer);
                this.stateResetTimer = null;
            }

            // Remove all mood and animation classes
            const animClasses = [
                'speaking', 'thinking', 'think', 'success', 'encouragement', 'encourage',
                'levelComplete', 'greeting', 'jump', 'doubleJump', 'spinJump', 'hop',
                'land', 'backflip', 'celebrationDance', 'gameComplete', 'walk', 'run',
                'sprint', 'dash', 'skidStop', 'runIn', 'runOut', 'wave', 'stretch',
                'happyBounce', 'lookAround', 'earTwitch', 'tailWag', 'bonusWord', 'levelStart'
            ];
            rig.classList.remove(...animClasses);

            this.state = newState;
            this.currentPriority = newPriority;

            if (newState !== 'idle' && newState !== 'muted') {
                rig.classList.add(newState);
            }

            // Ground shadow dynamics
            const pedestal = document.getElementById('doc-pedestal');
            if (pedestal) {
                if (['jump', 'doubleJump', 'spinJump', 'backflip', 'bonusWord'].includes(newState)) {
                    pedestal.style.transform = 'rotateX(60deg) scale(0.6)';
                    pedestal.style.opacity = '0.35';
                } else {
                    pedestal.style.transform = '';
                    pedestal.style.opacity = '';
                }
            }

            // Return to idle after duration
            if (duration > 0 && newState !== 'idle') {
                this.stateResetTimer = setTimeout(() => {
                    this.state = 'idle';
                    this.currentPriority = 0;
                    rig.classList.remove(...animClasses);
                    if (pedestal) {
                        pedestal.style.transform = '';
                        pedestal.style.opacity = '';
                    }
                    if (this.isMobile()) {
                        this.scheduleMobileInactivityCheck(600);
                    }
                }, duration);
            }
        }

        /**
         * Speaks dialogue audibly (via SpeechSynthesis) and displays the speech bubble
         */
        speak(text, options = {}) {
            if (this.isMobile() && this.isMobileHidden) return; // tucked away on phones: stay quiet
            if (!text) return;
            this.currentDialogue = text;

            // If user closed/dismissed the dialogue panel, DO NOT auto-reopen dialogue unless explicitly forced
            if (!this.dialogueDismissedByUser || options.forceReplay) {
                this.showDialogue(text);
            }

            if (!this.config.voiceEnabled) {
                return;
            }

            // Audio Speech Synthesis
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                this.stopSpeech();

                const utterance = new SpeechSynthesisUtterance(text);
                utterance.rate = 1.02;
                utterance.pitch = 1.18; // Friendly, energetic pet pitch

                const voices = window.speechSynthesis.getVoices();
                if (voices && voices.length > 0) {
                    const preferredVoice = voices.find(v => 
                        (v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Guy') || v.name.includes('David')))
                    ) || voices.find(v => v.lang.startsWith('en'));
                    if (preferredVoice) utterance.voice = preferredVoice;
                }

                const wave = document.getElementById('doc-wave-indicator');

                utterance.onstart = () => {
                    this.isSpeaking = true;
                    if (wave) wave.classList.add('speaking');
                };

                utterance.onend = () => {
                    this.isSpeaking = false;
                    if (wave) wave.classList.remove('speaking');
                    if (this.isMobile()) {
                        this.scheduleMobileInactivityCheck(800);
                    }
                };

                utterance.onerror = () => {
                    this.isSpeaking = false;
                    if (wave) wave.classList.remove('speaking');
                    if (this.isMobile()) {
                        this.scheduleMobileInactivityCheck(800);
                    }
                };

                this.speechUtterance = utterance;
                try {
                    window.speechSynthesis.speak(utterance);
                } catch (e) {
                    console.warn('[RedPandaCompanion] Speech synthesis error:', e);
                }
            }
        }

        stopSpeech() {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                try {
                    window.speechSynthesis.cancel();
                } catch (e) {}
            }
            this.isSpeaking = false;
            const wave = document.getElementById('doc-wave-indicator');
            if (wave) wave.classList.remove('speaking');
        }

        showDialogue(text) {
            const bubble = document.getElementById('doc-speech-bubble');
            const textEl = document.getElementById('doc-speech-text');
            if (!bubble || !textEl) return;

            textEl.textContent = text;
            bubble.classList.remove('hidden');
            setTimeout(() => bubble.classList.add('active'), 20);

            // Auto-hide bubble after reading time
            if (this.autoHideTimer) clearTimeout(this.autoHideTimer);
            this.autoHideTimer = setTimeout(() => {
                this.hideDialogue();
            }, Math.max(4500, text.length * 70));
        }

        hideDialogue() {
            const bubble = document.getElementById('doc-speech-bubble');
            if (bubble) {
                bubble.classList.remove('active');
                setTimeout(() => {
                    bubble.classList.add('hidden');
                    if (this.isMobile()) {
                        this.scheduleMobileInactivityCheck(500);
                    }
                }, 250);
            }
        }

        handleCompanionTapInteraction() {
            if (this.isMobile()) {
                this.showMobileCompanion(4000);
            }
            const name = this.getDisplayName();
            const interactiveQuotes = [
                `Hi there! I'm ${name}, your friendly medical guide!`,
                `${name} is cheering you on! Connect letters to unlock new terms.`,
                `Did you know? The human femur is stronger than concrete!`,
                `Great focus! Solving word quests is a fun way to master medical terms.`,
                `Tap the palette button anytime to customize ${name}'s fur and accessories!`
            ];
            const quote = interactiveQuotes[Math.floor(Math.random() * interactiveQuotes.length)];
            
            // Random playful action
            const tapActions = ['wave', 'jump', 'happyBounce', 'earTwitch', 'stretch'];
            const chosenAction = tapActions[Math.floor(Math.random() * tapActions.length)];
            this.setState(chosenAction, 2200);
            this.speak(quote);
        }

        /* -------------------------------------------------------------
         * Gameplay Event Handlers & Subscriptions
         * ------------------------------------------------------------- */
        bindGameplayEvents() {
            // Analytics Events
            window.addEventListener('analytics:game_started', () => this.handleGameStartGreeting());
            window.addEventListener('analytics:puzzle_started', (e) => this.handleLevelStart(e.detail?.data));
            window.addEventListener('analytics:word_completed', (e) => this.handleCorrectWord(e.detail?.data));
            window.addEventListener('analytics:bonus_word_found', (e) => this.handleBonusWord(e.detail?.data));
            window.addEventListener('analytics:hint_used', (e) => this.handleHintUsed(e.detail?.data));
            window.addEventListener('analytics:level_completed', (e) => this.handleLevelComplete(e.detail?.data));
            window.addEventListener('analytics:game_completed', () => this.handleGameComplete());

            // Letter Selection & Word Submission events
            window.addEventListener('analytics:letter_selected', () => this.handleLetterSelected());
            window.addEventListener('analytics:word_submitted', () => this.handleWordSubmitted());

            // Custom Game Events
            document.addEventListener('hc:incorrect_word', (e) => this.handleIncorrectWord(e.detail));
            document.addEventListener('hc:shuffle_used', () => this.handleShuffleAction());
            document.addEventListener('hc:hint_requested', () => this.handleHintUsed());

            // User clicks on shuffle or hint buttons
            document.addEventListener('click', (e) => {
                const target = e.target;
                if (!target) return;

                if (target.closest('#hc-shuffle-btn') || target.closest('#btn-cw-shuffle')) {
                    this.handleShuffleAction();
                }
                if (target.closest('#btn-reveal-word-hc') || target.closest('#hc-mobile-hint-fab')) {
                    this.handleHintUsed();
                }
            });

            // Touch / interaction on word wheel or puzzle board to contextually wake companion on mobile
            document.addEventListener('pointerdown', (e) => {
                const target = e.target;
                if (!target) return;
                if (target.closest('#wheel-canvas') || target.closest('.hc-wheel-container') || target.closest('#crossword-grid') || target.closest('#scramble-board') || target.closest('.hc-letter-node')) {
                    if (this.isMobile()) {
                        this.showMobileCompanion(2800);
                    }
                }
            }, { passive: true });
        }

        handleGameStartGreeting() {
            if (this.isMobile()) {
                this.showMobileCompanion(4000);
            }
            const playerName = (window.profileManager && window.profileManager.getProfile().name) || 'Friend';
            const petName = this.getDisplayName();
            this.setState('greeting', 2500);
            if (window.innerWidth > 767) this.speak(`Welcome back, ${playerName}! ${petName} is ready to find some medical words!`);
        }

        handleLevelStart(data = {}) {
            if (this.isMobile()) {
                this.showMobileCompanion(4000);
            }
            const cat = data?.category || 'Medical Quest';
            const level = data?.level || 1;
            const petName = this.getDisplayName();
            this.setState('levelStart', 2500);
            this.speak(`Here's ${cat}, Level ${level}! ${petName} is with you!`);
        }

        handleCorrectWord(data = {}) {
            if (this.isMobile()) {
                this.showMobileCompanion(4200);
            }
            const word = data?.word || '';
            const petName = this.getDisplayName();
            const praises = [
                `Great job! You found ${word}! ${petName} is thrilled!`,
                `Nice one! "${word}" is locked in!`,
                `Awesome! ${petName} celebrates another medical term solved!`
            ];
            const msg = praises[Math.floor(Math.random() * praises.length)];
            this.setState('correctAnswer', 2400);
            this.speak(msg);
        }

        handleIncorrectWord() {
            if (this.isMobile()) {
                this.showMobileCompanion(3800);
            }
            const petName = this.getDisplayName();
            const encouragements = [
                `Not quite! ${petName} says: try rearranging the letters and give it another shot!`,
                `Keep going! Check the clue panel for a hint.`,
                `Close! Try connecting from a different letter.`
            ];
            const msg = encouragements[Math.floor(Math.random() * encouragements.length)];
            this.setState('encourage', 2200);
            this.speak(msg);
        }

        handleHintUsed() {
            if (this.isMobile()) {
                this.showMobileCompanion(4500);
            }
            const petName = this.getDisplayName();
            this.setState('think', 2600);
            this.speak(`${petName} is thinking... Here's a clue! Check the definitions panel.`);
        }

        handleShuffleAction() {
            if (this.isMobile()) {
                this.showMobileCompanion(3200);
            }
            const petName = this.getDisplayName();
            this.setState('spinJump', 2000);
            this.speak(`${petName} is shuffling letters! A new angle always helps.`);
        }

        handleBonusWord() {
            if (this.isMobile()) {
                this.showMobileCompanion(4200);
            }
            const petName = this.getDisplayName();
            this.setState('bonusWord', 2500);
            this.speak(`Incredible! You and ${petName} discovered a bonus medical term!`);
        }

        handleLevelComplete() {
            if (this.isMobile()) {
                this.showMobileCompanion(5500);
            }
            const petName = this.getDisplayName();
            this.setState('levelComplete', 4200);
            this.speak(`Level complete! Fantastic work, ${petName} is doing a victory dance!`);
        }

        handleGameComplete() {
            if (this.isMobile()) {
                this.showMobileCompanion(7500);
            }
            const petName = this.getDisplayName();
            this.setState('gameComplete', 6000);
            this.speak(`Spectacular victory! You and ${petName} have mastered all 20 levels in the game!`);
        }

        handleLetterSelected() {
            if (this.isMobile()) {
                this.showMobileCompanion(2500);
                if (this.state === 'idle' && this.currentPriority <= ANIMATION_PRIORITY.idle) {
                    this.setState('lookAround', 1200);
                }
            }
        }

        handleWordSubmitted() {
            if (this.isMobile()) {
                this.showMobileCompanion(2800);
            }
        }

        /* -------------------------------------------------------------
         * Mobile Contextual Visibility & Call Companion System
         * ------------------------------------------------------------- */
        showMobileCompanion(activityDuration = 3000) {
            if (!this.isMobile()) return;
            // On phones the pet covered the letters and the Hint button, so it comes only when the player calls it.
            if (!this.calledByPlayer) { this.hideMobileCompanion(); return; }

            this.isMobileHidden = false;
            this.activeActivityMinUntil = Math.max(this.activeActivityMinUntil, Date.now() + activityDuration);

            const widget = document.getElementById('doc-companion-widget');
            const callBtn = document.getElementById('doc-btn-call-companion');

            if (widget) {
                widget.classList.remove('mobile-inactive');
                widget.classList.add('mobile-active');
            }
            if (callBtn) {
                callBtn.classList.add('hidden');
            }

            this.scheduleMobileInactivityCheck(activityDuration);
        }

        hideMobileCompanion() {
            if (!this.isMobile()) return;

            // Do not hide if within minimum activity duration
            if (Date.now() < this.activeActivityMinUntil) {
                const remaining = this.activeActivityMinUntil - Date.now();
                this.scheduleMobileInactivityCheck(remaining + 200);
                return;
            }

            this.isMobileHidden = true;
            this.calledByPlayer = false;
            const widget = document.getElementById('doc-companion-widget');
            const callBtn = document.getElementById('doc-btn-call-companion');

            if (widget) {
                widget.classList.remove('mobile-active');
                widget.classList.add('mobile-inactive');
            }
            if (callBtn) {
                callBtn.classList.remove('hidden');
            }
        }

        scheduleMobileInactivityCheck(delay = 3000) {
            if (!this.isMobile()) return;

            if (this.mobileInactivityTimer) {
                clearTimeout(this.mobileInactivityTimer);
                this.mobileInactivityTimer = null;
            }

            this.mobileInactivityTimer = setTimeout(() => {
                this.checkMobileInactivity();
            }, Math.max(delay, 500));
        }

        checkMobileInactivity() {
            if (!this.isMobile()) return;

            // 1. Check if min activity time has not passed yet
            if (Date.now() < this.activeActivityMinUntil) {
                const wait = this.activeActivityMinUntil - Date.now();
                this.scheduleMobileInactivityCheck(wait + 200);
                return;
            }

            // 2. Check if customizer modal is open
            const modal = document.getElementById('doc-customizer-modal');
            if (modal && (modal.classList.contains('active') || !modal.classList.contains('hidden'))) {
                this.scheduleMobileInactivityCheck(1500);
                return;
            }

            // 3. Check if an animation is currently playing (not idle)
            if (this.state !== 'idle' || this.currentPriority > 0) {
                this.scheduleMobileInactivityCheck(800);
                return;
            }

            // 4. Check if speaking via Web Speech API
            if (this.isSpeaking) {
                this.scheduleMobileInactivityCheck(800);
                return;
            }

            // 5. Check if speech bubble is currently showing/active
            const bubble = document.getElementById('doc-speech-bubble');
            if (bubble && bubble.classList.contains('active')) {
                this.scheduleMobileInactivityCheck(1000);
                return;
            }

            // All checks passed: no active animation, speech, dialogue or modal
            this.hideMobileCompanion();
        }

        handleCallCompanionClick() {
            if (!this.isMobileHidden) return;

            // Show companion with 3500ms initial active window
            this.showMobileCompanion(3500);

            // Play arrival greeting animation
            this.setState('greeting', 2500);

            // Display friendly guidance / greeting if dialogue is enabled & not dismissed
            if (!this.dialogueDismissedByUser) {
                const name = this.getDisplayName();
                const arrivalQuotes = [
                    `I'm here! What medical terms shall we explore?`,
                    `${name} reporting for duty! Let's solve this puzzle together!`,
                    `Ready to help! Connect letters on the wheel to form terms.`
                ];
                const quote = arrivalQuotes[Math.floor(Math.random() * arrivalQuotes.length)];
                this.speak(quote);
            }
        }

        setupResizeListener() {
            let resizeTimeout = null;
            window.addEventListener('resize', () => {
                if (resizeTimeout) clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(() => {
                    const widget = document.getElementById('doc-companion-widget');
                    const callBtn = document.getElementById('doc-btn-call-companion');
                    if (!this.isMobile()) {
                        // Desktop: ensure widget is visible, call button is hidden, clear timers
                        if (this.mobileInactivityTimer) {
                            clearTimeout(this.mobileInactivityTimer);
                            this.mobileInactivityTimer = null;
                        }
                        if (widget) {
                            widget.classList.remove('mobile-inactive', 'mobile-active');
                        }
                        if (callBtn) {
                            callBtn.classList.add('hidden');
                        }
                    } else {
                        // Mobile: restore current mobile hidden/active state
                        if (this.isMobileHidden) {
                            this.hideMobileCompanion();
                        } else {
                            this.showMobileCompanion(2500);
                        }
                    }
                }, 150);
            }, { passive: true });
        }

        /**
         * Integrates companion customizer button into the Profile/Settings modal
         */
        bindProfileIntegration() {
            const checkAndInjectProfileButton = () => {
                const profileCard = document.getElementById('profile-modal-card');
                if (profileCard && !document.getElementById('btn-profile-companion-customize')) {
                    const targetArea = profileCard.querySelector('#btn-profile-reset-game-data')?.closest('.p-6');
                    if (targetArea) {
                        const companionSectionHtml = `
                            <div class="mb-3 pt-2 border-t border-slate-200 text-left">
                                <div class="mb-2">
                                    <h3 class="text-xs font-black uppercase text-slate-700 tracking-wider">Red Panda Pet Companion</h3>
                                    <p class="text-[11px] text-slate-500 mt-0.5">Customize your Red Panda pet's name, fur tone, and accessories.</p>
                                </div>
                                <button type="button" id="btn-profile-companion-customize" class="w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2">
                                    <span>🐾 Customize Red Panda Pet</span>
                                </button>
                            </div>
                        `;
                        targetArea.insertAdjacentHTML('afterbegin', companionSectionHtml);
                        const btn = document.getElementById('btn-profile-companion-customize');
                        if (btn) {
                            btn.addEventListener('click', () => {
                                const overlay = document.getElementById('profile-modal-overlay');
                                if (overlay) overlay.remove();
                                this.openCustomizer();
                            });
                        }
                    }
                }
            };

            const observer = new MutationObserver(checkAndInjectProfileButton);
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    // Expose globally
    window.redPandaCompanion = new RedPandaCompanion();
    window.casualCompanion = window.redPandaCompanion; // Compatibility alias
    window.doctorCompanion = window.redPandaCompanion; // Compatibility alias

    // Boot on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.redPandaCompanion.init());
    } else {
        window.redPandaCompanion.init();
    }
})();
