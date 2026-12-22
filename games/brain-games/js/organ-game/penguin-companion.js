/**
 * ============================================================================
 * Animated Slime Companion Controller
 * Healthy Body Challenge - Organ Health Game (Exclusive Implementation)
 * ============================================================================
 * Features:
 * - Expressive animated Slime companion floating at bottom-side of interface
 * - Glossy, translucent SVG artwork that scales cleanly without a background
 * - Fully visible, non-cropped, responsive sizing (Desktop: 118x152, Mobile: 86x112)
 * - Independent dialogue popup: close button dismisses speech bubble ONLY,
 *   slime character and controls dock remain 100% visible at all times
 * - Quick companion dock controls (Rename Pet 🐧, Chat / Tip 💬)
 * - Dynamic 3D parallax tracking, idle breathing, blinking, and head tilts
 * - Comprehensive animation suite (idle, blink, lookAround, headTilt, wingMove,
 *   happyBounce, wave, think, jump, doubleJump, spinJump, celebrationDance, victory, encouragement, walk)
 * - Visual effects: dust puffs, star sparkles, confetti shower, soft contact shadow
 * - Pet name personalization integrated with game profile forms and rename modal
 * - Connects directly to Organ Health Game events (answers, levels, completion)
 * - Stays visible across game screens and appears briefly on scorecards
 * ============================================================================
 */

(function () {
  'use strict';

  const STORAGE_KEY_PET_NAME = 'ohg_penguin_name';
  const SCORECARD_SCREENS = new Set(['levelCompleteScreen', 'finalScorecardScreen']);
  const SCORECARD_AVATAR_DURATION_MS = 4000;
  let slimeAvatarInstance = 0;

  function createSlimeAvatarSvg(className, label) {
    const id = `slime-${++slimeAvatarInstance}`;
    return `
      <svg class="${className}" viewBox="0 0 128 144" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${id}-body" x1="18%" y1="4%" x2="83%" y2="100%">
            <stop offset="0" stop-color="#c7ffff" stop-opacity=".94"/>
            <stop offset=".28" stop-color="#65e9f0" stop-opacity=".88"/>
            <stop offset=".68" stop-color="#12bad0" stop-opacity=".92"/>
            <stop offset="1" stop-color="#078ba9" stop-opacity=".96"/>
          </linearGradient>
          <radialGradient id="${id}-glow" cx="48%" cy="60%" r="56%">
            <stop offset="0" stop-color="#d8ffff" stop-opacity=".8"/>
            <stop offset=".58" stop-color="#70f7f2" stop-opacity=".32"/>
            <stop offset="1" stop-color="#23cbd9" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${id}-eye" cx="35%" cy="25%" r="76%">
            <stop offset="0" stop-color="#63dfff"/>
            <stop offset=".42" stop-color="#188fe9"/>
            <stop offset="1" stop-color="#1243ae"/>
          </radialGradient>
          <linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity=".95"/>
            <stop offset="1" stop-color="#d9ffff" stop-opacity=".08"/>
          </linearGradient>
          <filter id="${id}-shadow" x="-30%" y="-25%" width="160%" height="170%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2.2"/>
            <feOffset dy="2"/>
            <feComponentTransfer><feFuncA type="linear" slope=".17"/></feComponentTransfer>
            <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <g filter="url(#${id}-shadow)">
          <path class="slime-body" d="M13 112C7 107 8 99 12 88c5-14 9-25 13-39C31 24 43 10 64 9c22-1 36 14 43 40 4 14 7 26 10 39 4 14-1 23-15 27-24 7-66 7-89-3Z"
            fill="url(#${id}-body)" stroke="#d5ffff" stroke-opacity=".78" stroke-width="2"/>
          <ellipse cx="64" cy="86" rx="43" ry="34" fill="url(#${id}-glow)"/>
          <path d="M25 70c2-20 8-39 21-49 4-3 8 1 6 5-8 13-12 27-14 42-1 7-14 9-13 2Z"
            fill="url(#${id}-shine)" opacity=".72"/>
          <ellipse cx="99" cy="60" rx="4" ry="10" fill="#fff" opacity=".56" transform="rotate(-14 99 60)"/>
          <ellipse cx="88" cy="103" rx="10" ry="3.5" fill="#eaffff" opacity=".28" transform="rotate(-15 88 103)"/>
          <g class="slime-eye">
            <ellipse cx="42" cy="79" rx="14" ry="17" fill="#f8ffff"/>
            <ellipse cx="44" cy="80" rx="10.5" ry="13.5" fill="url(#${id}-eye)"/>
            <ellipse cx="45" cy="84" rx="5.2" ry="7.8" fill="#102d73"/>
            <ellipse cx="40" cy="74" rx="4.4" ry="5.2" fill="#fff"/>
            <circle cx="48" cy="87" r="2" fill="#baf8ff"/>
          </g>
          <g class="slime-eye">
            <ellipse cx="86" cy="79" rx="14" ry="17" fill="#f8ffff"/>
            <ellipse cx="84" cy="80" rx="10.5" ry="13.5" fill="url(#${id}-eye)"/>
            <ellipse cx="85" cy="84" rx="5.2" ry="7.8" fill="#102d73"/>
            <ellipse cx="80" cy="74" rx="4.4" ry="5.2" fill="#fff"/>
            <circle cx="88" cy="87" r="2" fill="#baf8ff"/>
          </g>
          <ellipse cx="25" cy="94" rx="9" ry="4.5" fill="#ff91b9" opacity=".56"/>
          <ellipse cx="103" cy="94" rx="9" ry="4.5" fill="#ff91b9" opacity=".56"/>
          <path d="M57 101q7 7 14 0" fill="none" stroke="#146a89" stroke-width="2.3" stroke-linecap="round"/>
          <path d="M17 108c15 12 76 14 96 0" fill="none" stroke="#d9ffff" stroke-opacity=".66" stroke-width="2"/>
        </g>
      </svg>`;
  }

  const SUBLEVEL_NAMES = {
    '1.1': 'Organ Health Game',
    '1.2': 'Moving Food Stream',
    '1.3': 'Choose Your Meals',
    '1.4': 'Health Decisions',
    '2.1': 'Build the Human Body',
    '2.2': 'Match Organs to Functions',
    '2.3': 'Guess the Organ',
    '2.4': 'Follow the Journey',
    '3.1': 'Helping Hands',
    '3.2': 'Emergency Response',
    '3.3': 'Triage Sorting Station',
    '3.4': 'Everyday Care Path',
    '4.1': 'Dot-to-Dot Health Explorer',
    '4.2': 'The Delivery Run',
    '4.3': 'Nephron Race',
    '4.4': 'Neural Signal Rush'
  };

  const MAIN_LEVEL_NAMES = {
    1: 'Eat Smart, Stay Healthy',
    2: 'Body Systems',
    3: 'Everyday Care & Safety',
    4: 'Body Pathways & Signals'
  };

  const INSTRUCTION_TIPS = {
    '1.1': "Welcome! Pick healthy foods that protect each organ and build your health combo! 🫀",
    '1.2': "Watch the food stream! Tap healthy foods so our champion comes and eats them! 🥦",
    '1.3': "Pick your cuisine preference! Then drag or tap foods to build a balanced plate! 🍱",
    '1.4': "Read each real-life story carefully and choose the smartest, healthiest choice! 💡",
    '2.1': "Build the human body! Place each vital organ into its matching position on the body board! 🧩",
    '2.2': "Match each vital organ with the incredible job it does inside our body! 🧠",
    '2.3': "Read each mystery health clue and guess which organ it describes! 🔍",
    '2.4': "Follow the journey! Guide food, air, and blood stop-by-stop through the body! 🌊",
    '3.1': "Choose comforting, helpful items to support each person's recovery! 🤝",
    '3.2': "Pick the safest first action for each emergency and always alert a grown-up! 🚨",
    '3.3': "Quickly sort each health situation into Home Care, Doctor, or Emergency! 🏥",
    '3.4': "Connect everyday health and hygiene habits in the right order! 🧼",
    '4.1': "Connect the numbered dots in order to uncover health diagrams, then ace the quiz! 🩺",
    '4.2': "Steer through the bloodstream, collect oxygen fuel, and deliver it to every organ! 🩸",
    '4.3': "Nephron Race! Steer through the track, collect healthy fuel, and steer clear of toxins! 🏁",
    '4.4': "Guide brain signals through neural pathways to their proper destinations! ⚡"
  };

  const GAMEPLAY_SCREENS = new Set([
    'hubScreen',
    'sublevelScreen',
    'level2SublevelScreen',
    'level3SublevelScreen',
    'level4SublevelScreen',
    'gameScreen',
    'screen1_2',
    'screen1_3',
    'screen1_4',
    'screen2_1',
    'screen2_2',
    'screen2_3',
    'screen2_4',
    'screen3_1',
    'screen3_2',
    'screen3_3',
    'screen3_4',
    'screen4_1',
    'screen4_2',
    'screen4_3',
    'screen4_4'
  ]);

  const ANIMATION_PRIORITY = {
    idle: 0,
    lookAround: 1,
    headTilt: 1,
    wingMove: 1,
    stretch: 1,
    blink: 1,
    walk: 2,
    wave: 2,
    think: 2,
    encouragement: 3,
    hop: 3,
    jump: 3,
    doubleJump: 3,
    spinJump: 4,
    happyBounce: 4,
    correctAnswer: 4,
    celebrationDance: 5,
    victory: 6
  };

  class PenguinCompanionController {
    constructor() {
      this.petName = this.loadPetName();
      this.currentState = 'idle';
      this.currentPriority = 0;
      this.stateTimer = null;
      this.blinkTimer = null;
      this.ambientTimer = null;
      this.dialogueDismissed = false;
      this.initialized = false;
      this.announcedSubLevels = new Set();
      this.announcedMainLevels = new Set();
      this.isGameplay = false;
      this._gameplayTuckTimer = null;
      this._scorecardHideTimer = null;
      this._shownScorecards = new Set();
    }

    syncInitialCompletedState() {
      if (window.AppState && window.AppState.subLevelStars) {
        for (const [subId, star] of Object.entries(window.AppState.subLevelStars)) {
          if (star === 1) {
            this.announcedSubLevels.add(subId);
          }
        }
      }
      if (typeof window.isMainLevelComplete === 'function') {
        [1, 2, 3, 4].forEach(levelId => {
          if (window.isMainLevelComplete(levelId)) {
            this.announcedMainLevels.add(levelId);
          }
        });
      }
    }

    loadPetName() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_PET_NAME);
        if (saved && typeof saved === 'string' && saved.trim()) {
          return saved.trim();
        }
      } catch (e) {}
      return 'Pip';
    }

    getDisplayName() {
      return this.petName || 'Pip';
    }

    setPetName(name) {
      if (!name || typeof name !== 'string') return;
      const clean = name.trim();
      if (!clean) return;
      this.petName = clean;
      try {
        localStorage.setItem(STORAGE_KEY_PET_NAME, clean);
      } catch (e) {}
      this.updatePetNameDisplay();
    }

    init() {
      if (this.initialized) return;
      if (document.getElementById('penguin-companion-widget')) return;

      this.createDOM();
      this.setupPointerTracking();
      this.setupBlinkingLoop();
      this.setupAmbientLoop();
      this.bindGameplayEvents();
      this.updatePetNameDisplay();
      this.syncInitialCompletedState();

      this.initialized = true;

      // Initial friendly greeting after page load
      setTimeout(() => {
        this.handleGreeting();
      }, 1200);
    }

    createDOM() {
      const widget = document.createElement('div');
      widget.id = 'penguin-companion-widget';
      widget.setAttribute('aria-label', 'Slime Companion');

      const displayName = this.getDisplayName();

      widget.innerHTML = `
        <!-- Speech Bubble (Independent element: Close hides ONLY the bubble) -->
        <div id="penguin-speech-bubble" class="penguin-speech-bubble hidden" role="status" aria-live="polite">
          <div class="penguin-bubble-header">
            <div class="penguin-name-badge">
              <span class="penguin-badge-icon slime-icon-slot" data-slime-icon></span>
              <span id="penguin-name-tag">${displayName}</span>
              <span class="penguin-badge-pill">Companion</span>
            </div>
            <div class="penguin-bubble-actions">
              <button type="button" id="penguin-btn-close" class="penguin-btn-icon" title="Close dialogue (slime stays visible)" aria-label="Close dialogue bubble">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>
          <p id="penguin-speech-text" class="penguin-speech-text">Hello! I'm ${displayName}, your Organ Health companion!</p>
        </div>

        <!-- Peeking tab visible when tucked on right edge in gameplay -->
        <div id="penguin-peek-tab" class="penguin-peek-tab" title="Tap Pip for motivation and tips" role="button" tabindex="0">
          <span class="slime-icon-slot" data-slime-icon></span>
        </div>

        <!-- 3D Avatar Stage Card (Permanently Visible) -->
        <div id="penguin-stage-card" class="penguin-stage-card" title="Click to interact with your slime companion!" role="button" tabindex="0">
          <!-- Soft Ground Contact Shadow -->
          <div class="penguin-pedestal-shadow" id="penguin-pedestal-shadow"></div>

          <!-- 3D Avatar Viewport -->
          <div class="penguin-avatar-viewport" id="penguin-avatar-viewport">
            <div class="penguin-rig anim-idle" id="penguin-rig">
              ${createSlimeAvatarSvg('slime-avatar-svg slime-avatar-main', 'Slime companion')}

              <!-- Overlay Layer for Blinking & Visual FX -->
              <div class="penguin-overlays-layer">
                <!-- Thinking 💡 Indicator -->
                <div class="penguin-thinking-indicator" id="penguin-thinking-indicator">💡</div>

                <!-- Dust Puffs Beneath Feet -->
                <div class="penguin-dust-container" id="penguin-dust-container">
                  <span class="penguin-dust-puff puff-left"></span>
                  <span class="penguin-dust-puff puff-right"></span>
                </div>

                <!-- Sparkles -->
                <div class="penguin-sparkles-container" id="penguin-sparkles-container">
                  <span class="penguin-sparkle-item psi-1">✦</span>
                  <span class="penguin-sparkle-item psi-2">★</span>
                  <span class="penguin-sparkle-item psi-3">✧</span>
                  <span class="penguin-sparkle-item psi-4">✦</span>
                </div>

                <!-- Confetti Shower -->
                <div class="penguin-confetti-container" id="penguin-confetti-container">
                  <span class="penguin-confetti-piece pcp-1"></span>
                  <span class="penguin-confetti-piece pcp-2"></span>
                  <span class="penguin-confetti-piece pcp-3"></span>
                  <span class="penguin-confetti-piece pcp-4"></span>
                  <span class="penguin-confetti-piece pcp-5"></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Companion Dock Controls (Matching Red Panda Pill Style) -->
        <div class="penguin-controls-dock" id="penguin-controls-dock">
          <button type="button" id="penguin-dock-name" class="penguin-dock-btn penguin-dock-btn-name" title="Personalize slime name" aria-label="Change slime name">
            <span class="slime-icon-slot" data-slime-icon></span>
          </button>
          <button type="button" id="penguin-dock-chat" class="penguin-dock-btn" title="Talk / Health Tip" aria-label="Talk with slime">
            <i class="bi bi-chat-dots-fill"></i>
          </button>
        </div>
      `;

      document.body.appendChild(widget);
      widget.querySelectorAll('[data-slime-icon]').forEach(icon => {
        icon.innerHTML = createSlimeAvatarSvg('slime-avatar-svg slime-avatar-small', 'Slime companion');
      });

      // Update the player and slime names in the profile forms
      const loginNameInput = document.getElementById('penguinNameInput');
      const loginNameLabel = document.querySelector('label[for="penguinNameInput"]');
      if (loginNameInput) {
        if (loginNameLabel) loginNameLabel.textContent = 'Slime Name';
        loginNameInput.placeholder = 'Give your slime a name!';
        const loginIcon = loginNameInput.parentElement?.querySelector('span');
        if (loginIcon) {
          loginIcon.className = 'slime-name-avatar';
          loginIcon.setAttribute('aria-hidden', 'true');
          loginIcon.innerHTML = createSlimeAvatarSvg('slime-avatar-svg slime-avatar-small', 'Slime');
        }
        const loginHint = loginNameInput.parentElement?.nextElementSibling;
        if (loginHint?.classList.contains('ne-entry-hint')) loginHint.textContent = 'Give your slime a name!';
      }

      const editNameInput = document.getElementById('editPenguinNameInput');
      const editNameLabel = document.querySelector('label[for="editPenguinNameInput"]');
      if (editNameInput) {
        if (editNameLabel) editNameLabel.textContent = 'Slime Name';
        editNameInput.placeholder = "Enter slime's name";
        const editNameHint = editNameInput.nextElementSibling;
        if (editNameHint?.classList.contains('ne-entry-hint')) editNameHint.textContent = 'Give your slime a name!';
      }

      // Bind dialogue controls
      const closeBtn = document.getElementById('penguin-btn-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.dismissDialogue();
        });
      }

      // Bind peek tab click
      const peekTab = document.getElementById('penguin-peek-tab');
      if (peekTab) {
        peekTab.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleUserInteraction();
        });
        peekTab.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.handleUserInteraction();
          }
        });
      }

      // Dock Name / Personalize button
      const dockName = document.getElementById('penguin-dock-name');
      if (dockName) {
        dockName.addEventListener('click', (e) => {
          e.stopPropagation();
          this.promptRenamePet();
        });
      }

      // Dock Chat / Tip button
      const dockChat = document.getElementById('penguin-dock-chat');
      if (dockChat) {
        dockChat.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleUserInteraction();
        });
      }

      // Interactive Click on Penguin Stage Card
      const stageCard = document.getElementById('penguin-stage-card');
      if (stageCard) {
        stageCard.addEventListener('click', () => {
          this.handleUserInteraction();
        });
        stageCard.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.handleUserInteraction();
          }
        });
      }
    }

    promptRenamePet() {
      const current = this.getDisplayName();
      const entered = window.prompt("Give your friendly slime companion a name:", current);
      if (entered && entered.trim() && entered.trim().length >= 2) {
        const newName = entered.trim();
        this.setPetName(newName);
        // Also sync to form inputs if present on page
        const nameInput1 = document.getElementById('penguinNameInput');
        if (nameInput1) nameInput1.value = newName;
        const nameInput2 = document.getElementById('editPenguinNameInput');
        if (nameInput2) nameInput2.value = newName;

        this.playAnimation('happyBounce', 1500);
        this.showDialogue(`Yay! I'm ${newName}! Ready to explore organ health! ✨`);
      }
    }

    updatePetNameDisplay() {
      const name = this.getDisplayName();
      const tag = document.getElementById('penguin-name-tag');
      if (tag) tag.textContent = name;
      const dockName = document.getElementById('penguin-dock-name');
      if (dockName) {
        dockName.title = `Slime Companion: ${name} (Click to rename)`;
      }
    }

    dismissDialogue() {
      this.dialogueDismissed = true;
      const bubble = document.getElementById('penguin-speech-bubble');
      if (bubble) bubble.classList.add('hidden');
      const widget = document.getElementById('penguin-companion-widget');
      if (widget) {
        if (this.isGameplay) {
          this.tuckIntoSide();
        }
      }
    }

    popupDialogue(text, animName = 'happyBounce', autoHideMs = 4500) {
      const widget = document.getElementById('penguin-companion-widget');
      if (widget && this.isGameplay) {
        widget.classList.remove('is-tucked');
        widget.classList.add('is-popped-up');
      }

      this.playAnimation(animName, 1800);
      this.showDialogue(text, autoHideMs);

      if (this.isGameplay) {
        clearTimeout(this._gameplayTuckTimer);
        this._gameplayTuckTimer = setTimeout(() => {
          this.tuckIntoSide();
        }, autoHideMs);
      }
    }

    tuckIntoSide() {
      if (!this.isGameplay) return;
      clearTimeout(this._gameplayTuckTimer);
      const widget = document.getElementById('penguin-companion-widget');
      const bubble = document.getElementById('penguin-speech-bubble');
      if (bubble) bubble.classList.add('hidden');
      if (widget) {
        widget.classList.remove('is-popped-up');
        widget.classList.add('is-tucked');
      }
    }

    showDialogue(text, autoDismissMs = 6000) {
      const bubble = document.getElementById('penguin-speech-bubble');
      const textEl = document.getElementById('penguin-speech-text');
      if (!bubble || !textEl) return;

      textEl.textContent = text;
      bubble.classList.remove('hidden');

      // Auto-hide bubble after a period if desired
      if (autoDismissMs > 0) {
        clearTimeout(this._bubbleDismissTimer);
        this._bubbleDismissTimer = setTimeout(() => {
          bubble.classList.add('hidden');
        }, autoDismissMs);
      }
    }

    playAnimation(animName, durationMs = 2000, onComplete = null) {
      const targetPriority = ANIMATION_PRIORITY[animName] || 0;
      if (targetPriority < this.currentPriority) {
        return false;
      }

      const rig = document.getElementById('penguin-rig');
      if (!rig) return false;

      if (this.stateTimer) {
        clearTimeout(this.stateTimer);
        this.stateTimer = null;
      }

      // Clear previous animation classes and apply target animation
      rig.className = 'penguin-rig';
      void rig.offsetWidth; // Force reflow
      rig.classList.add(`anim-${animName}`);

      this.currentState = animName;
      this.currentPriority = targetPriority;

      // Trigger animation-specific visual effects
      this.triggerEffectsForAnimation(animName);

      if (animName !== 'idle' && animName !== 'celebrationDance' && animName !== 'victory') {
        this.stateTimer = setTimeout(() => {
          this.returnToIdle();
          if (onComplete) onComplete();
        }, durationMs);
      }

      return true;
    }

    returnToIdle() {
      const rig = document.getElementById('penguin-rig');
      if (rig) {
        rig.className = 'penguin-rig anim-idle';
      }
      this.currentState = 'idle';
      this.currentPriority = 0;
      this.clearTemporaryEffects();
    }

    triggerEffectsForAnimation(animName) {
      const dust = document.getElementById('penguin-dust-container');
      const sparkles = document.getElementById('penguin-sparkles-container');
      const confetti = document.getElementById('penguin-confetti-container');
      const thinkInd = document.getElementById('penguin-thinking-indicator');

      if (animName === 'jump' || animName === 'hop' || animName === 'doubleJump') {
        if (dust) {
          dust.classList.add('active');
          setTimeout(() => dust.classList.remove('active'), 650);
        }
      }

      if (animName === 'correctAnswer' || animName === 'happyBounce') {
        if (sparkles) {
          sparkles.classList.add('active');
          setTimeout(() => sparkles.classList.remove('active'), 1200);
        }
      }

      if (animName === 'celebrationDance' || animName === 'victory') {
        if (confetti) confetti.classList.add('active');
        if (sparkles) sparkles.classList.add('active');
      }

      if (animName === 'think') {
        if (thinkInd) {
          thinkInd.classList.add('active');
          setTimeout(() => thinkInd.classList.remove('active'), 2000);
        }
      }
    }

    clearTemporaryEffects() {
      const confetti = document.getElementById('penguin-confetti-container');
      const sparkles = document.getElementById('penguin-sparkles-container');
      const thinkInd = document.getElementById('penguin-thinking-indicator');
      if (confetti) confetti.classList.remove('active');
      if (sparkles) sparkles.classList.remove('active');
      if (thinkInd) thinkInd.classList.remove('active');
    }

    setupPointerTracking() {
      const card = document.getElementById('penguin-stage-card');
      const viewport = document.getElementById('penguin-avatar-viewport');
      if (!card || !viewport) return;

      const handleMove = (clientX, clientY) => {
        const rect = card.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const deltaX = (clientX - centerX) / (window.innerWidth / 2);
        const deltaY = (clientY - centerY) / (window.innerHeight / 2);

        const rotateY = Math.max(-12, Math.min(12, deltaX * 16));
        const rotateX = Math.max(-8, Math.min(8, -deltaY * 12));

        viewport.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      };

      window.addEventListener('mousemove', (e) => {
        handleMove(e.clientX, e.clientY);
      }, { passive: true });

      card.addEventListener('mouseleave', () => {
        viewport.style.transform = 'rotateX(0deg) rotateY(0deg)';
      });
    }

    setupBlinkingLoop() {
      const doBlink = () => {
        const slime = document.querySelector('.slime-avatar-main');
        if (slime && this.currentState === 'idle') {
          slime.classList.add('slime-blinking');
          setTimeout(() => {
            slime.classList.remove('slime-blinking');
          }, 180);
        }
        const nextInterval = 3200 + Math.random() * 4200;
        this.blinkTimer = setTimeout(doBlink, nextInterval);
      };
      this.blinkTimer = setTimeout(doBlink, 3500);
    }

    setupAmbientLoop() {
      const ambientActions = ['lookAround', 'headTilt', 'wingMove', 'walk'];
      const doAmbient = () => {
        if (this.currentState === 'idle' && this.currentPriority === 0) {
          const action = ambientActions[Math.floor(Math.random() * ambientActions.length)];
          this.playAnimation(action, 2000);
        }
        const nextInterval = 7500 + Math.random() * 6500;
        this.ambientTimer = setTimeout(doAmbient, nextInterval);
      };
      this.ambientTimer = setTimeout(doAmbient, 8000);
    }

    handleUserInteraction() {
      const pName = this.getDisplayName();
      const playerName = (window.AppState && window.AppState.userName) ? window.AppState.userName : 'Friend';
      const actions = [
        { anim: 'happyBounce', msg: () => `Waddle on, ${playerName}! Let's protect your vital organs!` },
        { anim: 'wave', msg: () => `Hi! ${pName} is cheering for you every step of the way!` },
        { anim: 'spinJump', msg: () => `Wheee! Keep up the brilliant health learning!` },
        { anim: 'headTilt', msg: () => `Did you know? Drinking clean water helps kidneys filter smoothly!` },
        { anim: 'wingMove', msg: () => `Flap flap! Our hearts love daily active movement!` },
        { anim: 'jump', msg: () => `Bounce high! Balanced nutrition keeps your body glowing!` }
      ];
      const chosen = actions[Math.floor(Math.random() * actions.length)];
      if (this.isGameplay) {
        this.popupDialogue(chosen.msg(), chosen.anim, 4200);
      } else {
        this.playAnimation(chosen.anim, 1600);
        this.showDialogue(chosen.msg());
      }
    }

    // ========================================================================
    // GAMEPLAY EVENT HOOKS (ORGAN HEALTH GAME EVENTS ONLY)
    // ========================================================================

    bindGameplayEvents() {
      // 1. Hook into showFeedbackToast for correct/incorrect answers across all 4 levels
      const originalToast = window.showFeedbackToast;
      if (typeof originalToast === 'function') {
        window.showFeedbackToast = (isHealthy, title, body, durationMs) => {
          originalToast(isHealthy, title, body, durationMs);
          if (isHealthy) {
            this.handleCorrectAnswer(title, body);
          } else {
            this.handleIncorrectAnswer(title, body);
          }
        };
      }

      // 2. Hook into showCommonCompletion for sublevel and main level completion timing
      const originalShowCommonCompletion = window.showCommonCompletion;
      if (typeof originalShowCommonCompletion === 'function') {
        window.showCommonCompletion = (subLevelId, score, maxScore, streak, message, hasWon = true) => {
          originalShowCommonCompletion(subLevelId, score, maxScore, streak, message, hasWon);
          if (hasWon) {
            this.handleCompletionTiming(subLevelId);
          }
        };
      }

      // 3. Also hook onSessionComplete for all sublevels that complete a session
      const originalOnSessionComplete = window.onSessionComplete;
      if (typeof originalOnSessionComplete === 'function') {
        window.onSessionComplete = (subLevelId, score, bestStreak, hasWon = true) => {
          const result = originalOnSessionComplete(subLevelId, score, bestStreak, hasWon);
          if (hasWon) {
            this.handleCompletionTiming(subLevelId);
          }
          return result;
        };
      }

      // 4. Hook into showScreen to maintain visibility across ALL levels and screens
      const originalShowScreen = window.showScreen;
      if (typeof originalShowScreen === 'function') {
        window.showScreen = (screenId) => {
          originalShowScreen(screenId);
          this.handleScreenChange(screenId);
        };
      }
    }

    handleCompletionTiming(subLevelId) {
      if (!subLevelId) return;

      const mainLevelId = parseInt(String(subLevelId).split('.')[0], 10);
      const isLastSubLevel = String(subLevelId).endsWith('.4');
      const isMainComplete = typeof window.isMainLevelComplete === 'function' && window.isMainLevelComplete(mainLevelId);

      // ALWAYS announce the specific sublevel name completed (e.g. Organ Health Game, Moving Food Stream, etc.)
      this.handleSubLevelComplete(subLevelId);

      // Only celebrate the full main level if the last sublevel (.4) was completed AND the main level is newly complete
      if (isLastSubLevel && isMainComplete) {
        if (!this.announcedMainLevels.has(mainLevelId)) {
          this.announcedMainLevels.add(mainLevelId);
          setTimeout(() => {
            this.handleMainLevelComplete(mainLevelId);
          }, 5200);
        }
      }
    }

    handleGreeting() {
      const playerName = (window.AppState && window.AppState.userName) ? window.AppState.userName : 'Friend';
      this.playAnimation('wave', 1800);
      this.showDialogue(`Hi ${playerName}! I'm ${this.getDisplayName()}, your Organ Health companion!`);
    }

    onAnswerSelected(isCorrect, title, body) {
      if (body) {
        this.popupDialogue(body, isCorrect ? 'happyBounce' : 'encouragement', 4800);
        return;
      }
      if (isCorrect) {
        this.handleCorrectAnswer(title, body);
      } else {
        this.handleIncorrectAnswer(title, body);
      }
    }

    handleCorrectAnswer(title, body) {
      const cheering = [
        `Spot on! Excellent health choice! ⭐`,
        `Superb! Your organs are thanking you! ✨`,
        `Brilliant answer! Keep that streak going! 🌟`,
        `Fantastic! Healthy choices boost vitality! 🌿`,
        `Great job! Nourishing your body the right way!`
      ];
      const msg = cheering[Math.floor(Math.random() * cheering.length)];
      this.popupDialogue(msg, 'happyBounce', 3800);
    }

    handleIncorrectAnswer(title, body) {
      const encouraging = [
        `Don't worry! Every try helps you learn! 💙`,
        `Good effort! Let's choose the organ-healthy option next! 🌿`,
        `Keep going! You're discovering how to protect your body! ✨`,
        `Stay positive! Smart habits take practice to build! 🌱`
      ];
      const msg = encouraging[Math.floor(Math.random() * encouraging.length)];
      this.popupDialogue(msg, 'encouragement', 4200);
    }

    guideInstructions(subLevelId) {
      const tip = INSTRUCTION_TIPS[subLevelId] || "Let's read the instructions and conquer this challenge!";
      this.popupDialogue(tip, 'wave', 5500);
    }

    handleScreenChange(screenId) {
      const widget = document.getElementById('penguin-companion-widget');
      if (!widget) return;

      clearTimeout(this._scorecardHideTimer);
      this._scorecardHideTimer = null;

      // Hide companion only on initial start/landing screen before player begins
      if (screenId === 'startScreen' || screenId === 'nameEntryScreen') {
        widget.classList.add('hidden');
        widget.classList.remove('gameplay-mode', 'is-tucked', 'is-popped-up');
        this.isGameplay = false;
        return;
      }

      widget.classList.remove('hidden');

      if (SCORECARD_SCREENS.has(screenId)) {
        const scorecard = document.getElementById(screenId);
        const scorecardKey = `${screenId}:${scorecard?.textContent || ''}`;
        this.isGameplay = false;
        widget.classList.remove('gameplay-mode', 'is-tucked', 'is-popped-up');

        if (this._shownScorecards.has(scorecardKey)) {
          widget.classList.add('hidden');
        } else {
          this._shownScorecards.add(scorecardKey);
          this._scorecardHideTimer = setTimeout(() => {
            if (scorecard?.classList.contains('active')) {
              widget.classList.add('hidden');
            }
          }, SCORECARD_AVATAR_DURATION_MS);
        }
      }

      if (GAMEPLAY_SCREENS.has(screenId)) {
        this.isGameplay = true;
        widget.classList.add('gameplay-mode');
        // If not currently actively popped up, tuck to the right edge so the screen is 100% visible
        if (!widget.classList.contains('is-popped-up')) {
          widget.classList.add('is-tucked');
        }
      } else {
        this.isGameplay = false;
        widget.classList.remove('gameplay-mode', 'is-tucked', 'is-popped-up');
        clearTimeout(this._gameplayTuckTimer);
      }

      // Contextual dialogue and reaction per screen
      if (screenId === 'hubScreen') {
        this.popupDialogue(`World Map: Choose your next organ challenge!`, 'happyBounce', 3800);
      } else if (screenId === 'sublevelScreen' || screenId === 'level2SublevelScreen' || screenId === 'level3SublevelScreen' || screenId === 'level4SublevelScreen') {
        this.popupDialogue(`Ready for the challenge! Choose a game to play!`, 'hop', 3800);
      } else if (screenId === 'organCompleteScreen') {
        this.playAnimation('lookAround', 1200);
      } else if (screenId === 'finalScorecardScreen') {
        this.handleGameComplete();
      }
    }

    handleSubLevelComplete(subLevelId) {
      const name = SUBLEVEL_NAMES[subLevelId] || 'Health Challenge';
      this.popupDialogue(`${name} completed! Outstanding job earning health stars! 🌟`, 'spinJump', 5000);
    }

    handleMainLevelComplete(mainLevelId) {
      const name = MAIN_LEVEL_NAMES[mainLevelId] || 'Adventure';
      this.popupDialogue(`WOOHOO! ${name} Complete! Incredible dedication! 🎉`, 'celebrationDance', 6000);
    }

    handleGameComplete() {
      this.playAnimation('victory', 5000);
      const playerName = (window.AppState && window.AppState.userName) ? window.AppState.userName : 'Champion';
      this.popupDialogue(`VICTORY! All Organ Health levels mastered, ${playerName}! You are an Organ Health Champion! 🏆`, 'victory', 6000);
    }
  }

  // Export singleton globally
  window.PenguinCompanion = new PenguinCompanionController();

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.PenguinCompanion.init();
    });
  } else {
    window.PenguinCompanion.init();
  }
})();
