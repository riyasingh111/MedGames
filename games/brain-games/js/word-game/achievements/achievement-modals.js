// js/achievements/achievement-modals.js

class AchievementModals {
    constructor() {
        this.unlockQueue = [];
        this.isShowingUnlock = false;
        this.currentDetailBadge = null;
        this.setupEscapeListener();
    }

    setupEscapeListener() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    /**
     * Renders high-quality SVG artwork for each badge tier
     */
    renderBadgeSVG(badge, sizeClass = '') {
        const isLocked = !badge.isEarned;
        const tier = badge.tier || 'standard';

        if (badge.id === 'game_master') {
            return `
                <div class="badge-art-container ${sizeClass} badge-tier-legendary ${isLocked ? 'grayscale opacity-60' : ''}" style="display:flex; align-items:center; justify-content:center;">
                    <img src="/MedGames/games/brain-games/images/badges/badge-100-percent.png" alt="Game Master" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;" />
                </div>
            `;
        } else if (badge.id === 'halfway_hero') {
            return `
                <div class="badge-art-container ${sizeClass} badge-tier-gold ${isLocked ? 'grayscale opacity-60' : ''}" style="display:flex; align-items:center; justify-content:center;">
                    <img src="/MedGames/games/brain-games/images/badges/badge-50-percent.png" alt="Halfway Hero" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;" />
                </div>
            `;
        } else {
            // Standard Level Medal with Medical Symbol
            const levelNum = badge.levelNumber || 1;
            return `
                <div class="badge-art-container ${sizeClass} badge-tier-standard ${isLocked ? 'grayscale opacity-60' : ''}">
                    <svg class="badge-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="ribbon_${badge.id}" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#0284C7"/>
                                <stop offset="100%" stop-color="#0369A1"/>
                            </linearGradient>
                            <linearGradient id="medal_${badge.id}" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#FFFFFF"/>
                                <stop offset="50%" stop-color="#F1F5F9"/>
                                <stop offset="100%" stop-color="#CBD5E1"/>
                            </linearGradient>
                        </defs>
                        <!-- Ribbon tails -->
                        <path d="M42 20 L30 65 L44 58 L54 65 Z" fill="#0284C7"/>
                        <path d="M78 20 L90 65 L76 58 L66 65 Z" fill="#0369A1"/>
                        <!-- Medal Round Body -->
                        <circle cx="60" cy="62" r="36" fill="url(#medal_${badge.id})" stroke="#0284C7" stroke-width="3.5"/>
                        <circle cx="60" cy="62" r="28" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
                        <!-- Medical Cross Accent -->
                        <rect x="57" y="38" width="6" height="14" rx="2" fill="#0284C7" opacity="0.25"/>
                        <rect x="53" y="42" width="14" height="6" rx="2" fill="#0284C7" opacity="0.25"/>
                        <!-- Level Number Text -->
                        <text x="60" y="70" text-anchor="middle" dominant-baseline="central" fill="#0F172A" font-family="system-ui, -apple-system, 'Inter', 'Outfit', sans-serif" font-weight="900" font-size="20">${levelNum}</text>
                        <!-- Small Check badge at bottom if earned -->
                        ${badge.isEarned ? '<circle cx="60" cy="84" r="5" fill="#10B981"/><path d="M58 84 L59.5 85.5 L62.5 82.5" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>' : ''}
                    </svg>
                </div>
            `;
        }
    }

    /**
     * Queues newly unlocked achievements and triggers presentation safely
     */
    queueUnlocks(achievements, autoShow = false) {
        if (!achievements || achievements.length === 0) return;
        this.unlockQueue.push(...achievements);
        if (autoShow && !this.isShowingUnlock) {
            this.processNextUnlock();
        }
    }

    processNextUnlock() {
        if (this.unlockQueue.length === 0) {
            this.isShowingUnlock = false;
            if (typeof this.onAllDismissed === 'function') {
                const cb = this.onAllDismissed;
                this.onAllDismissed = null;
                cb();
            }
            return;
        }

        this.isShowingUnlock = true;
        const badge = this.unlockQueue.shift();
        this.showUnlockPopup(badge);
    }

    /**
     * Renders and displays the Achievement Unlock Celebration Popup
     */
    showUnlockPopup(badge) {
        let modalContainer = document.getElementById('achievement-unlock-modal');
        if (!modalContainer) {
            modalContainer = document.createElement('div');
            modalContainer.id = 'achievement-unlock-modal';
            document.body.appendChild(modalContainer);
        }

        const badgeHtml = this.renderBadgeSVG({ ...badge, isEarned: true }, 'xlarge');

        modalContainer.innerHTML = `
            <div class="achievement-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="unlock-title">
                <div class="achievement-modal-panel p-8 text-center relative overflow-hidden border-2 border-primary/20">
                    <!-- Background Glow Beam -->
                    <div class="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-accent/20 rounded-full blur-3xl pointer-events-none"></div>

                    <!-- Celebration Header -->
                    <div class="inline-flex items-center gap-1.5 bg-accent/20 text-amber-900 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider mb-4 border border-amber-300 shadow-sm">
                        <span>🎉</span> Achievement Unlocked!
                    </div>

                    <!-- Badge Visual -->
                    <div class="my-4 transform transition-transform hover:scale-105 animate-gold-glow">
                        ${badgeHtml}
                    </div>

                    <!-- Badge Title & Details -->
                    <h3 id="unlock-title" class="text-2xl sm:text-3xl font-heading font-black text-on-surface mb-2 tracking-tight">${badge.name}</h3>
                    <p class="text-sm font-semibold text-on-surface-variant max-w-xs mx-auto mb-6">${badge.description}</p>

                    <!-- Action Buttons -->
                    <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button id="btn-unlock-view" class="w-full sm:w-auto flex-1 bg-primary text-white py-3 px-6 rounded-2xl font-black text-sm hover:bg-primary-dark transition-all transform hover:-translate-y-0.5 shadow-md">
                            View Achievements
                        </button>
                        <button id="btn-unlock-close" class="w-full sm:w-auto bg-surface-variant text-on-surface py-3 px-6 rounded-2xl font-bold text-sm hover:bg-surface-variant/80 transition-colors">
                            Continue
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Confetti burst
        if (window.modalUI && typeof window.modalUI.fireConfetti === 'function') {
            window.modalUI.fireConfetti();
        }

        // Attach buttons
        const viewBtn = modalContainer.querySelector('#btn-unlock-view');
        const closeBtn = modalContainer.querySelector('#btn-unlock-close');

        if (viewBtn) {
            viewBtn.onclick = () => {
                modalContainer.innerHTML = '';
                this.isShowingUnlock = false;
                if (window.app) window.app.navigate('achievements');
                this.processNextUnlock();
            };
        }

        if (closeBtn) {
            closeBtn.onclick = () => {
                modalContainer.innerHTML = '';
                this.isShowingUnlock = false;
                this.processNextUnlock();
            };
        }
    }

    /**
     * Renders and displays the Badge Detail Modal
     */
    getUserProfile() {
        if (window.profileManager && typeof window.profileManager.getProfile === 'function') {
            const p = window.profileManager.getProfile();
            return {
                name: p.name || 'Player',
                avatar: p.avatar || '/MedGames/games/brain-games/images/avatars/science_brain.png',
                title: 'Elite Diagnostician'
            };
        }
        if (window.profileManager && window.profileManager.profile) {
            return {
                name: window.profileManager.profile.name || 'Player',
                avatar: window.profileManager.profile.avatar || '/MedGames/games/brain-games/images/avatars/science_brain.png',
                title: 'Elite Diagnostician'
            };
        }
        return {
            name: 'Player',
            avatar: '/MedGames/games/brain-games/images/avatars/science_brain.png',
            title: 'Elite Diagnostician'
        };
    }

    getMedicalEmblemSVG(seed = '') {
        const emblems = [
            // 1. DNA Helix
            `<svg viewBox="0 0 100 100" class="badge-med-emblem w-full h-full p-2.5">
                <circle cx="50" cy="50" r="44" fill="#005A7A" stroke="#00A6D6" stroke-width="2.5"/>
                <path d="M 32 24 Q 50 50 32 76" stroke="#38bdf8" stroke-width="4.5" fill="none" stroke-linecap="round"/>
                <path d="M 68 24 Q 50 50 68 76" stroke="#00A6D6" stroke-width="4.5" fill="none" stroke-linecap="round"/>
                <line x1="35" y1="32" x2="65" y2="32" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
                <line x1="43" y1="44" x2="57" y2="44" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
                <line x1="43" y1="56" x2="57" y2="56" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
                <line x1="35" y1="68" x2="65" y2="68" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
                <circle cx="35" cy="32" r="3" fill="#38bdf8"/>
                <circle cx="65" cy="32" r="3" fill="#00A6D6"/>
                <circle cx="35" cy="68" r="3" fill="#38bdf8"/>
                <circle cx="65" cy="68" r="3" fill="#00A6D6"/>
            </svg>`,
            // 2. Clinical Medical Cross
            `<svg viewBox="0 0 100 100" class="badge-med-emblem w-full h-full p-2.5">
                <circle cx="50" cy="50" r="44" fill="#005A7A" stroke="#00A6D6" stroke-width="2.5"/>
                <path d="M 40 24 L 60 24 L 60 40 L 76 40 L 76 60 L 60 60 L 60 76 L 40 76 L 40 60 L 24 60 L 24 40 L 40 40 Z" fill="#FFFFFF" stroke="#38bdf8" stroke-width="2"/>
                <circle cx="50" cy="50" r="5" fill="#00A6D6"/>
            </svg>`,
            // 3. Stethoscope
            `<svg viewBox="0 0 100 100" class="badge-med-emblem w-full h-full p-2.5">
                <circle cx="50" cy="50" r="44" fill="#005A7A" stroke="#00A6D6" stroke-width="2.5"/>
                <path d="M 32 26 C 32 60, 68 60, 68 26" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round"/>
                <path d="M 50 51 L 50 68" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round"/>
                <circle cx="50" cy="74" r="8" fill="#38bdf8" stroke="#FFFFFF" stroke-width="2"/>
                <circle cx="50" cy="74" r="3.5" fill="#005A7A"/>
                <circle cx="32" cy="24" r="3.5" fill="#38bdf8"/>
                <circle cx="68" cy="24" r="3.5" fill="#38bdf8"/>
            </svg>`,
            // 4. Laboratory Microscope
            `<svg viewBox="0 0 100 100" class="badge-med-emblem w-full h-full p-2.5">
                <circle cx="50" cy="50" r="44" fill="#005A7A" stroke="#00A6D6" stroke-width="2.5"/>
                <path d="M 28 80 L 72 80 L 68 74 L 32 74 Z" fill="#38bdf8"/>
                <path d="M 58 74 C 74 70, 74 44, 58 38" stroke="#FFFFFF" stroke-width="4.5" fill="none" stroke-linecap="round"/>
                <line x1="34" y1="58" x2="58" y2="58" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
                <rect x="42" y="24" width="10" height="24" rx="2" transform="rotate(-20 47 36)" fill="#FFFFFF"/>
                <rect x="43" y="18" width="14" height="6" rx="2" transform="rotate(-20 47 36)" fill="#38bdf8"/>
                <circle cx="48" cy="46" r="3.5" fill="#00A6D6"/>
            </svg>`
        ];
        if (typeof window !== 'undefined') {
            if (window.__badgeEmblemIdx === undefined) {
                window.__badgeEmblemIdx = Math.floor(Math.random() * emblems.length);
            } else {
                window.__badgeEmblemIdx = (window.__badgeEmblemIdx + 1) % emblems.length;
            }
            return emblems[window.__badgeEmblemIdx];
        }
        let idx = 0;
        if (seed && typeof seed === 'string') {
            for (let i = 0; i < seed.length; i++) idx += seed.charCodeAt(i);
        } else {
            idx = Math.floor(Math.random() * emblems.length);
        }
        return emblems[idx % emblems.length];
    }

    /**
     * Calculates natural font size for the 50% milestone badge username ribbon
     * Prevents any text stretching or squashing while guaranteeing 1-13 chars fit cleanly
     */
    get50PercentBadgeUsernameFontSize(name) {
        const len = (name || '').length;
        if (len <= 4) return 26;      // e.g. "A", "BABU"
        if (len <= 6) return 25;      // e.g. "DINESH"
        if (len <= 8) return 23;      // e.g. "MEDINDIA"
        if (len <= 10) return 21;     // e.g. "WORDQUEST"
        return 19;                   // for 11-13 chars e.g. "ABCDEFGHIJKLM"
    }

    get50PercentBadgeUsernameLetterSpacing(name) {
        const len = (name || '').length;
        if (len <= 6) return '1.5';
        if (len <= 9) return '1.0';
        return '0.5';
    }

    /**
     * Pure Vector SVG Generator for the 50% Milestone Achievement Badge / Share Card
     * Zero background text, single line natural typography, dynamic username placement.
     */
    render50PercentBadgeSVG(rawUsername = 'DOCTOR', width = 500, height = 500) {
        const safeRaw = (rawUsername || 'DOCTOR').trim();
        // HARD MAXIMUM OF 13 CHARACTERS ENFORCED
        const username = (safeRaw.length > 13 ? safeRaw.slice(0, 13) : safeRaw).toUpperCase();
        const fontSize = this.get50PercentBadgeUsernameFontSize(username);
        const letterSpacing = this.get50PercentBadgeUsernameLetterSpacing(username);

        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="${width}" height="${height}" class="milestone-badge-50-svg" role="img" aria-label="50% Completion Milestone Badge - ${username}">
  <defs>
    <!-- Deep Navy Radial Background -->
    <radialGradient id="bgGrad50" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#00447C"/>
      <stop offset="40%" stop-color="#002447"/>
      <stop offset="75%" stop-color="#001428"/>
      <stop offset="100%" stop-color="#000914"/>
    </radialGradient>
    
    <!-- Outer Cyan Glow -->
    <linearGradient id="cyanGlow50" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#00A6D6"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>

    <!-- Metallic Gold Rim -->
    <linearGradient id="goldRim50" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFBEB"/>
      <stop offset="25%" stop-color="#FDE68A"/>
      <stop offset="50%" stop-color="#D97706"/>
      <stop offset="75%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#78350F"/>
    </linearGradient>

    <!-- Ribbon Deep Navy Gradient -->
    <linearGradient id="ribbonGrad50" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0369A1"/>
      <stop offset="20%" stop-color="#0C4A6E"/>
      <stop offset="50%" stop-color="#082F49"/>
      <stop offset="80%" stop-color="#0C4A6E"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>

    <!-- Ribbon Border Highlight -->
    <linearGradient id="ribbonBorder50" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="30%" stop-color="#E0F2FE"/>
      <stop offset="50%" stop-color="#38BDF8"/>
      <stop offset="70%" stop-color="#E0F2FE"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>

    <!-- Gauge Progress Arc Gradient -->
    <linearGradient id="gaugeGrad50" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0284C7"/>
      <stop offset="50%" stop-color="#00D4FF"/>
      <stop offset="100%" stop-color="#E0F2FE"/>
    </linearGradient>

    <!-- Shadow & Glow Filters -->
    <filter id="badgeShadow50" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#001122" flood-opacity="0.6"/>
    </filter>
    <filter id="textGlow50" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#00E5FF" flood-opacity="0.8"/>
    </filter>
  </defs>

  <!-- Base Outer Shadows & Rings -->
  <circle cx="250" cy="250" r="236" fill="none" stroke="url(#cyanGlow50)" stroke-width="4" opacity="0.9" filter="url(#badgeShadow50)"/>
  <circle cx="250" cy="250" r="230" fill="url(#bgGrad50)"/>
  
  <!-- Outer Bevel Ring (Gold Metallic) -->
  <circle cx="250" cy="250" r="228" fill="none" stroke="url(#goldRim50)" stroke-width="5" opacity="0.95"/>
  <!-- Inner Cyan Glow Ring -->
  <circle cx="250" cy="250" r="222" fill="none" stroke="#00D4FF" stroke-width="2" opacity="0.7"/>
  <!-- Concentric Pattern Ring -->
  <circle cx="250" cy="250" r="214" fill="none" stroke="#0284C7" stroke-width="1" stroke-opacity="0.35" stroke-dasharray="4 3"/>

  <!-- 1. MEDINDIA BRANDING PILL -->
  <g transform="translate(250, 72)">
    <rect x="-72" y="-18" width="144" height="36" rx="18" fill="#FFFFFF" stroke="url(#goldRim50)" stroke-width="2" filter="drop-shadow(0 2px 6px rgba(0,0,0,0.3))"/>
    <text x="-40" y="4" font-family="'Outfit', 'Nunito', Arial, sans-serif" font-weight="900" font-size="14" fill="#E11D48" text-anchor="middle">M&amp;D</text>
    <text x="16" y="4" font-family="'Outfit', 'Nunito', Arial, sans-serif" font-weight="900" font-size="13.5" fill="#003764" letter-spacing="1" text-anchor="middle">MEDINDIA</text>
  </g>

  <!-- 2. OFFICIAL MILESTONE BADGE HEADER -->
  <text x="250" y="116" font-family="'Outfit', 'Nunito', Arial, sans-serif" font-weight="900" font-size="11.5" fill="#FBBF24" letter-spacing="2" text-anchor="middle">OFFICIAL MILESTONE BADGE</text>

  <!-- 3. 50% GAUGE & CADUCEUS EMBLEM -->
  <!-- Outer Circular Gauge Track -->
  <circle cx="250" cy="195" r="62" fill="none" stroke="#334155" stroke-width="8" opacity="0.6"/>
  <!-- 50% Progress Arc (Right half glowing cyan) -->
  <path d="M 250 133 A 62 62 0 0 1 250 257" fill="none" stroke="url(#gaugeGrad50)" stroke-width="8" stroke-linecap="round" filter="url(#textGlow50)"/>
  <!-- Remaining Arc (Left half silver/white) -->
  <path d="M 250 133 A 62 62 0 0 0 250 257" fill="none" stroke="#CBD5E1" stroke-width="8" opacity="0.8" stroke-linecap="round"/>
  
  <!-- Gauge Inner Medallion -->
  <circle cx="250" cy="195" r="52" fill="#001833" stroke="#0284C7" stroke-width="2"/>

  <!-- Laurel Leaves framing the gauge (Left & Right) -->
  <g fill="#E2E8F0" opacity="0.85">
    <path d="M 194 165 C 188 175 190 185 198 188 C 195 180 196 172 194 165 Z"/>
    <path d="M 188 180 C 180 190 184 200 192 202 C 188 194 190 186 188 180 Z"/>
    <path d="M 188 198 C 182 208 187 218 195 218 C 191 210 192 202 188 198 Z"/>
    <path d="M 194 215 C 190 225 196 232 205 230 C 200 224 200 217 194 215 Z"/>
    <path d="M 306 165 C 312 175 310 185 302 188 C 305 180 304 172 306 165 Z"/>
    <path d="M 312 180 C 320 190 316 200 308 202 C 312 194 310 186 312 180 Z"/>
    <path d="M 312 198 C 318 208 313 218 305 218 C 309 210 308 202 312 198 Z"/>
    <path d="M 306 215 C 310 225 304 232 295 230 C 300 224 300 217 306 215 Z"/>
  </g>

  <!-- Big '50%' text -->
  <text x="250" y="188" font-family="'Outfit', 'Nunito', Arial, sans-serif" font-weight="900" font-size="40" fill="#FFFFFF" text-anchor="middle" letter-spacing="-1" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.8))">50%</text>

  <!-- Medical Caduceus Icon below 50% -->
  <g transform="translate(250, 222) scale(0.65)" fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
    <line x1="0" y1="-22" x2="0" y2="16" stroke-width="2" stroke="#E0F2FE"/>
    <circle cx="0" cy="-23" r="2.5" fill="#E0F2FE"/>
    <path d="M 0 -18 C -10 -28 -24 -18 -26 -8 C -16 -12 -8 -14 0 -14 C 8 -14 16 -12 26 -8 C 24 -18 10 -28 0 -18 Z" fill="#E0F2FE" stroke="none" opacity="0.9"/>
    <path d="M -8 -8 C -14 -2 0 4 0 8 C 0 12 -12 14 0 16" stroke-width="1.8" stroke="#38BDF8"/>
    <path d="M 8 -8 C 14 -2 0 4 0 8 C 0 12 12 14 0 16" stroke-width="1.8" stroke="#38BDF8"/>
  </g>

  <!-- 4. HIGHLIGHTED USERNAME RIBBON (100% CLEAN - ZERO BACKGROUND TEXT) -->
  <!-- Left Ribbon Tail -->
  <path d="M 55 272 L 95 260 L 95 302 L 55 316 L 70 294 Z" fill="#0284C7" stroke="#0369A1" stroke-width="1.5"/>
  <path d="M 60 276 L 95 264 L 95 298 L 60 310 L 72 294 Z" fill="#075985"/>
  <!-- Right Ribbon Tail -->
  <path d="M 445 272 L 405 260 L 405 302 L 445 316 L 430 294 Z" fill="#0284C7" stroke="#0369A1" stroke-width="1.5"/>
  <path d="M 440 276 L 405 264 L 405 298 L 440 310 L 428 294 Z" fill="#075985"/>

  <!-- Main Ribbon Body (Clean dedicated vector container) -->
  <path d="M 85 274 Q 250 257 415 274 L 415 316 Q 250 327 85 316 Z" 
        fill="url(#ribbonGrad50)" 
        stroke="url(#ribbonBorder50)" 
        stroke-width="3.5" 
        filter="drop-shadow(0 4px 8px rgba(0,0,0,0.6))"/>

  <!-- Inner Border Highlight -->
  <path d="M 90 278 Q 250 262 410 278" fill="none" stroke="#7DD3FC" stroke-width="1.2" opacity="0.7"/>
  <path d="M 90 312 Q 250 322 410 312" fill="none" stroke="#0369A1" stroke-width="1.5" opacity="0.9"/>

  <!-- DYNAMIC USERNAME: ZERO BACKGROUND TEXT, ONE LINE, NATURAL PROPORTIONS -->
  <text id="badge-username-text" x="250" y="293" 
        font-family="'Outfit', 'Nunito', 'Inter', -apple-system, sans-serif" 
        font-weight="900" 
        font-size="${fontSize}" 
        fill="#FFFFFF" 
        text-anchor="middle" 
        dominant-baseline="central" 
        letter-spacing="${letterSpacing}" 
        filter="drop-shadow(0 2px 4px rgba(0, 15, 45, 0.95))">${username}</text>

  <!-- 5. 50% COMPLETED (PRIMARY SUPPORTING TITLE) -->
  <text x="250" y="354" 
        font-family="'Outfit', 'Nunito', Arial, sans-serif" 
        font-weight="900" 
        font-size="24" 
        fill="#00E5FF" 
        letter-spacing="1.5" 
        text-anchor="middle" 
        filter="url(#textGlow50)">50% COMPLETED</text>

  <!-- 6. ALL CATEGORIES IN PROGRESS -->
  <text x="250" y="378" 
        font-family="'Outfit', 'Nunito', Arial, sans-serif" 
        font-weight="900" 
        font-size="12.5" 
        fill="#FFFFFF" 
        letter-spacing="1.8" 
        text-anchor="middle" 
        filter="drop-shadow(0 1px 3px rgba(0,0,0,0.8))">ALL CATEGORIES IN PROGRESS</text>

  <!-- 7. ACHIEVEMENT PILLS -->
  <!-- Pill 1: HALFWAY HERO -->
  <g transform="translate(250, 404)">
    <rect x="-105" y="-10" width="210" height="20" rx="10" fill="rgba(0, 50, 90, 0.6)" stroke="#00A6D6" stroke-width="1.2"/>
    <circle cx="-88" cy="0" r="5.5" fill="#00D4FF"/>
    <text x="-88" y="3" font-family="sans-serif" font-weight="900" font-size="9" fill="#002447" text-anchor="middle">+</text>
    <text x="4" y="3.5" font-family="'Outfit', sans-serif" font-weight="800" font-size="9.5" fill="#FFFFFF" letter-spacing="0.8" text-anchor="middle">HALFWAY HERO</text>
  </g>

  <!-- Pill 2: 50% MEDICAL WORD MASTERY -->
  <g transform="translate(250, 430)">
    <rect x="-120" y="-11" width="240" height="22" rx="11" fill="rgba(0, 70, 120, 0.75)" stroke="#38BDF8" stroke-width="1.4" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.4))"/>
    <circle cx="-102" cy="0" r="6" fill="#00E5FF"/>
    <text x="-102" y="3.5" font-family="sans-serif" font-weight="900" font-size="10" fill="#002447" text-anchor="middle">+</text>
    <text x="5" y="3.5" font-family="'Outfit', sans-serif" font-weight="800" font-size="10" fill="#FFFFFF" letter-spacing="0.8" text-anchor="middle">50% MEDICAL WORD MASTERY</text>
  </g>

  <!-- 8. FOOTER -->
  <text x="250" y="465" font-family="'Outfit', sans-serif" font-weight="700" font-size="9.5" fill="#7DD3FC" letter-spacing="0.8" text-anchor="middle">Verified Milestone • www.medindia.net</text>
</svg>`;
    }

    /**
     * Renders the circular completion badge matching the user-uploaded badge specification
     * (Medindia palette #008BCB, #00A6D6, #005A7A, fixed dimension logo, game milestone text)
     */
    renderCircularCompletionBadge(badge = {}, profile = null, overall = null) {
        const isEarned = !!badge.isEarned;
        const actualProfile = profile || this.getUserProfile();
        const actualOverall = overall || (window.achievementEngine ? window.achievementEngine.getOverallProgress() : { completed: 20, total: 20, percentage: 100 });
        const isMaster = badge.id === 'game_master' || (badge.threshold && badge.threshold >= 100);
        const rawName = (actualProfile.name || 'DOCTOR').trim();
        const playerName = (rawName.length > 13 ? rawName.slice(0, 13) : rawName).toUpperCase();
        const mainTitle = isMaster ? 'GAME MASTER' : (badge.name || 'HALFWAY HERO');
        const statsLine = isMaster ? '100% COMPLETED | ALL CATEGORIES MASTERED' : '50% COMPLETED | ALL CATEGORIES IN PROGRESS';
        const badgeImgSrc = isMaster ? '/MedGames/games/brain-games/images/badges/badge-100-percent.png' : '/MedGames/games/brain-games/images/badges/badge-50-percent.png';
        const nameLen = playerName.length;
        const svgFontSize = nameLen > 10 ? 26 : (nameLen > 6 ? 30 : 34);
        const letterSpacing = nameLen > 10 ? 1.6 : (nameLen > 6 ? 2.2 : 3.0);
        const curveId = isMaster ? 'nameCurve100' : 'nameCurve50';
        const unlockText = isMaster ? 'Unlock at Level 20' : 'Unlock at Level 10';

        return `
            <div class="completion-badge-disc ${!isEarned ? 'badge-locked' : 'badge-earned'}" role="img" aria-label="${badge.name || mainTitle} Badge">
                <img src="${badgeImgSrc}" alt="${badge.name || mainTitle}" class="completion-badge-art-img" />
                <svg class="badge-curved-name-svg" viewBox="0 0 760 760" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2;">
                    <defs>
                        <path id="${curveId}" d="M 212 498 A 204 204 0 0 0 548 498" fill="none" />
                    </defs>
                    <text class="badge-curved-name-text" style="font-family: 'Outfit', 'Arial Black', 'Montserrat', 'Segoe UI', Arial, sans-serif; font-size: ${svgFontSize}px; font-weight: 900; fill: #0F2454; letter-spacing: ${letterSpacing}px; text-anchor: middle; filter: drop-shadow(0 1.5px 1px rgba(255,255,255,0.95)) drop-shadow(0 -0.5px 0.5px rgba(0,20,60,0.25));">
                        <textPath href="#${curveId}" startOffset="50%">${playerName}</textPath>
                    </text>
                </svg>
                ${!isEarned ? `
                    <div class="badge-lock-overlay" style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(0,30,50,0.5); border-radius:50%; z-index:3;">
                        <span style="font-size:36px; filter:drop-shadow(0 2px 8px rgba(0,0,0,0.6));">🔒</span>
                        <span style="font-size:11px; font-weight:800; color:#FFFFFF; letter-spacing:0.08em; text-transform:uppercase; margin-top:4px; text-shadow:0 1px 4px rgba(0,0,0,0.8);">${unlockText}</span>
                    </div>
                ` : ''}
                <div class="badge-meta-hidden" style="display:none;" aria-hidden="true">
                    <div class="badge-logo-pill"><img src="/MedGames/games/brain-games/images/logo.png" alt="logo"/></div>
                    <span>OFFICIAL MILESTONE BADGE</span>
                    <span class="badge-player-name">${actualProfile.name}</span>
                    <span class="badge-main-title">${mainTitle}</span>
                    <span class="badge-stats-line">${statsLine}</span>
                    <span class="badge-footer">Verified Milestone • www.medindia.net</span>
                </div>
            </div>
        `;
    }

    /**
     * Renders and displays the Badge Detail Modal with User Profile info
     */
    showDetail(badge) {
        this.currentDetailBadge = badge;
        let modalContainer = document.getElementById('achievement-detail-modal');
        if (!modalContainer) {
            modalContainer = document.createElement('div');
            modalContainer.id = 'achievement-detail-modal';
            document.body.appendChild(modalContainer);
        }

        const isMaster = badge.id === 'game_master' || (badge.threshold && badge.threshold >= 100);
        const profile = this.getUserProfile();
        const overall = window.achievementEngine ? window.achievementEngine.getOverallProgress() : { completed: 20, total: 20, percentage: 100 };
        const isEarned = isMaster
            ? (overall.completed >= 20 || overall.percentage >= 100 || !!badge.isEarned)
            : (overall.completed >= 10 || overall.percentage >= 50 || !!badge.isEarned);
        const badgeWithEarned = { ...badge, isEarned };
        const isCompletionBadge = badge.id === 'game_master' || badge.id === 'halfway_hero' || badge.type === 'milestone';
        
        const badgeHtml = isCompletionBadge
            ? this.renderCircularCompletionBadge(badgeWithEarned, profile, overall)
            : this.renderBadgeSVG(badgeWithEarned, 'large');
        
        const dateFormatted = badge.earnedAt 
            ? new Date(badge.earnedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
            : 'September 8, 2026';

        modalContainer.innerHTML = `
            <div class="achievement-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="detail-title">
                <div class="achievement-modal-panel p-6 sm:p-7 text-center relative border border-slate-200/80 max-w-[440px] shadow-xl">
                    <!-- Close X Button -->
                    <button id="btn-detail-x" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-lg leading-none transition-colors cursor-pointer" aria-label="Close">
                        &times;
                    </button>

                    <!-- Player Identity Header (Name Only) -->
                    <div class="flex items-center justify-center gap-2 mb-3 bg-slate-100/90 border border-slate-200/80 py-1 px-3.5 rounded-full mx-auto w-fit">
                        <span class="text-xs">👤</span>
                        <span class="text-xs font-black text-slate-800">${profile.name}</span>
                        <span class="text-[9px] bg-primary text-white font-bold px-1.5 py-0.5 rounded tracking-wider">PLAYER</span>
                    </div>

                    <!-- Achievement Badge Visual -->
                    <div class="my-2.5 flex justify-center items-center">
                        ${badgeHtml}
                    </div>

                    ${isCompletionBadge ? '' : `
                    <!-- "MILESTONE BADGE" Label -->
                    <div class="inline-block bg-slate-100 text-slate-600 border border-slate-200 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5">
                        MILESTONE BADGE
                    </div>

                    <!-- Achievement Title -->
                    <h3 id="detail-title" class="text-2xl font-heading font-black text-slate-900 tracking-tight mb-1.5">${badge.name}</h3>

                    <!-- Achievement Description -->
                    <p class="text-xs sm:text-sm font-normal text-slate-600 max-w-xs mx-auto mb-5 leading-relaxed">${badge.description}</p>
                    `}

                    <!-- Two-Column Information Panel -->
                    <div class="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 mb-5 text-left flex flex-col divide-y divide-slate-200/70">
                        <!-- Row 1: Awarded To -->
                        <div class="flex justify-between items-center py-2 text-xs">
                            <span class="font-bold text-slate-500 uppercase tracking-wider text-[11px]">AWARDED TO</span>
                            <span class="font-bold text-slate-900 text-xs">${profile.name}</span>
                        </div>

                        <!-- Row 2: Status -->
                        <div class="flex justify-between items-center py-2 text-xs">
                            <span class="font-bold text-slate-500 uppercase tracking-wider text-[11px]">STATUS</span>
                            <span class="font-bold text-xs ${isEarned ? 'text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded' : 'text-slate-500 bg-slate-200 px-2 py-0.5 rounded'}">
                                ${isEarned ? '✓ EARNED' : 'LOCKED'}
                            </span>
                        </div>

                        <!-- Row 3: Progress -->
                        <div class="flex justify-between items-center py-2 text-xs">
                            <span class="font-bold text-slate-500 uppercase tracking-wider text-[11px]">PROGRESS</span>
                            <div class="text-right">
                                <span class="font-bold text-slate-900 text-xs">${overall.completed >= (overall.total || 20) || overall.percentage >= 100 ? 'All Levels Completed (100%)' : `Levels Completed (${overall.percentage}%)`}</span>
                                <div class="text-[10px] font-bold ${isEarned ? 'text-emerald-600' : 'text-slate-500'} mt-0.5">
                                    ${isEarned ? (isMaster ? '100% Game Mastery Achieved' : '50% Milestone Achieved &amp; Unlocked') : (isMaster ? 'Unlock at Level 20 (100%)' : 'Unlock at Level 10 (50%)')}
                                </div>
                                <div class="w-32 h-1.5 bg-slate-200 rounded-full mt-1.5 overflow-hidden ml-auto">
                                    <div class="h-full bg-primary rounded-full transition-all duration-300" style="width: ${Math.min(100, overall.percentage)}%;"></div>
                                </div>
                            </div>
                        </div>

                        <!-- Row 4: Earned Date -->
                        <div class="flex justify-between items-center py-2 text-xs">
                            <span class="font-bold text-slate-500 uppercase tracking-wider text-[11px]">EARNED DATE</span>
                            <span class="font-semibold text-slate-800 text-xs">${dateFormatted}</span>
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="flex flex-col sm:flex-row gap-2.5">
                        ${isEarned ? `
                        <button id="btn-detail-share" class="flex-1 bg-[#0084ff] hover:bg-[#0070db] active:scale-98 text-white py-3 px-5 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer">
                            <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
                            </svg>
                            <span>Share Achievement</span>
                        </button>
                        ` : `
                        <button id="btn-detail-share" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 px-5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer border border-slate-200 transition-colors" title="Preview badge card">
                            <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
                            </svg>
                            <span>Share Achievement</span>
                        </button>
                        `}
                        <button id="btn-detail-close" class="bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 py-3 px-6 rounded-xl font-bold text-xs transition-colors cursor-pointer">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Handlers
        const closeX = modalContainer.querySelector('#btn-detail-x');
        const closeBtn = modalContainer.querySelector('#btn-detail-close');
        const shareBtn = modalContainer.querySelector('#btn-detail-share');

        const closeFn = () => { modalContainer.innerHTML = ''; };
        if (closeX) closeX.onclick = closeFn;
        if (closeBtn) closeBtn.onclick = closeFn;

        if (shareBtn) {
            shareBtn.onclick = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                closeFn();
                this.showShareModal(badge);
            };
        }
    }

    /**
     * Builds clean, neutral share message text
     */
    generateShareText(badge) {
        const overall = window.achievementEngine ? window.achievementEngine.getOverallProgress() : { percentage: 0 };
        const profile = this.getUserProfile();
        const score = window.scoring ? window.scoring.getScore() : 0;
        
        return `${profile.name} earned the "${badge.name}" achievement in Medical Word Quest (Score: +${score} XP, Completed: ${overall.percentage || 100}%). Play games at Medindia: ${window.location.origin}${window.location.pathname}`;
    }

    /**
     * Renders and displays the Share Achievement Modal
     */
    showShareModal(badge) {
        let modalContainer = document.getElementById('achievement-share-modal');
        if (!modalContainer) {
            modalContainer = document.createElement('div');
            modalContainer.id = 'achievement-share-modal';
            document.body.appendChild(modalContainer);
        }

        const shareUrl = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file')) 
            ? (window.location.origin + window.location.pathname) 
            : 'https://riyasingh111.github.io/MedGames/brain-games/medical-word-game.htm';
        const displayUrl = 'Medindia Brain Games';
        const overall = window.achievementEngine ? window.achievementEngine.getOverallProgress() : { completed: 20, total: 20, percentage: 100 };
        const profile = this.getUserProfile();
        const score = window.scoring ? window.scoring.getScore() : 52025;
        const isCompletionBadge = badge.id === 'game_master' || badge.id === 'halfway_hero' || badge.type === 'milestone';
        const badgeHtml = isCompletionBadge
            ? this.renderCircularCompletionBadge({ ...badge, isEarned: true }, profile, overall)
            : this.renderBadgeSVG({ ...badge, isEarned: true }, 'large');

        modalContainer.innerHTML = `
            <div class="achievement-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="share-title">
                <div class="achievement-modal-panel p-5 sm:p-7 text-center relative border border-slate-200/80 max-w-lg shadow-xl">
                    <!-- Close X Button -->
                    <button id="btn-share-x" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-lg leading-none transition-colors cursor-pointer" aria-label="Close">
                        &times;
                    </button>

                    <h3 id="share-title" class="text-xl sm:text-2xl font-heading font-black text-slate-900 mb-1">Share Achievement</h3>
                    <p class="text-xs font-medium text-slate-600 mb-4">Official Medical Word Quest Achievement Card</p>

                    <!-- CIRCULAR BADGE TEMPLATE PREVIEW (ONLY BADGE, NO BANNER) -->
                    <div id="achievement-card-preview" class="p-4 sm:p-5 mb-4 text-center relative flex flex-col items-center justify-center">
                        <div class="my-2.5 relative flex justify-center items-center">
                            <div class="relative z-10 scale-100">
                                ${badgeHtml}
                            </div>
                        </div>
                        <div class="mt-3 text-xs font-bold text-slate-500 flex items-center gap-1.5 justify-center">
                            <span>Official Milestone Badge</span>
                            <span>&bull;</span>
                            <a href="https://www.medindia.net" target="_blank" rel="noopener noreferrer" class="text-[#008BCB] hover:underline font-extrabold">www.medindia.net</a>
                        </div>
                    </div>

                    <!-- Download Action Button -->
                    <div class="flex flex-col gap-2.5 mb-4">
                        <button id="btn-download-banner" class="w-full bg-[#008BCB] hover:bg-[#0070db] text-white py-3.5 px-4 rounded-xl font-bold text-xs hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                            <span>Download Badge (PNG)</span>
                        </button>
                    </div>

                    <!-- Social Sharing Quick Actions -->
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                        <!-- WhatsApp -->
                        <button id="share-whatsapp" type="button" class="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366]/20 transition-all font-bold text-xs border border-[#25D366]/20 cursor-pointer">
                            <svg class="w-5 h-5 mb-1" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.16 12.04 20.16C10.66 20.16 9.3 19.8 8.1 19.11L7.74 18.9L4.62 19.72L5.46 16.67L5.22 16.29C4.46 15.07 4.06 13.51 4.06 11.91C4.06 7.37 7.76 3.67 12.05 3.67M9.07 7.82C8.91 7.82 8.65 7.88 8.43 8.12C8.21 8.36 7.6 8.93 7.6 10.09C7.6 11.25 8.45 12.37 8.57 12.53C8.69 12.69 10.22 15.04 12.56 16.05C14.51 16.89 14.91 16.72 15.33 16.68C15.75 16.64 16.71 16.11 16.91 15.55C17.11 14.99 17.11 14.51 17.05 14.41C16.99 14.31 16.83 14.25 16.59 14.13C16.35 14.01 15.17 13.43 14.95 13.35C14.73 13.27 14.57 13.23 14.41 13.47C14.25 13.71 13.79 14.25 13.65 14.41C13.51 14.57 13.37 14.59 13.13 14.47C12.89 14.35 11.88 14.02 10.68 12.95C9.75 12.12 9.12 11.09 9 10.85C8.88 10.61 8.99 10.48 9.11 10.36C9.22 10.25 9.35 10.08 9.47 9.94C9.59 9.8 9.63 9.7 9.71 9.54C9.79 9.38 9.75 9.24 9.69 9.12C9.63 9 9.17 7.87 8.98 7.41C8.79 6.96 8.6 7.02 8.46 7.01C8.33 7.01 8.17 7.01 8.01 7.01L9.07 7.82Z"/></svg>
                            <span>WhatsApp</span>
                        </button>

                        <!-- X / Twitter -->
                        <button id="share-twitter" type="button" class="flex flex-col items-center justify-center p-2.5 rounded-xl bg-sky-50 text-sky-600 hover:bg-sky-100 transition-all font-bold text-xs border border-sky-200 cursor-pointer">
                            <svg class="w-4 h-4 mb-1" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                            <span>X / Twitter</span>
                        </button>

                        <!-- LinkedIn -->
                        <button id="share-linkedin" type="button" class="flex flex-col items-center justify-center p-2.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all font-bold text-xs border border-blue-200 cursor-pointer">
                            <svg class="w-4 h-4 mb-1" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.64a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28z"/></svg>
                            <span>LinkedIn</span>
                        </button>

                        <!-- Facebook -->
                        <button id="share-facebook" type="button" class="flex flex-col items-center justify-center p-2.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all font-bold text-xs border border-indigo-200 cursor-pointer">
                            <svg class="w-4 h-4 mb-1" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>
                            <span>Facebook</span>
                        </button>
                    </div>

                    <!-- Web Share Action (Direct Image + Caption Sharing) -->
                    <div class="flex">
                        <button id="btn-web-share" class="w-full bg-[#0d2847] hover:bg-[#153c69] active:scale-98 text-white py-3 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer border border-[#1e4b7a]">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/></svg>
                            <span>Share</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        const closeX = modalContainer.querySelector('#btn-share-x');
        const webShareBtn = modalContainer.querySelector('#btn-web-share');
        const downloadBtn = modalContainer.querySelector('#btn-download-banner');

        const closeFn = () => { modalContainer.innerHTML = ''; };
        if (closeX) closeX.onclick = closeFn;

        if (downloadBtn) {
            downloadBtn.onclick = () => {
                this.downloadAchievementImage(badge, profile, overall, score);
            };
        }

        const shareCaption = `I unlocked the "${badge.name}" Milestone Badge in the Medical Word Game!\n\nPlay games at Medindia: ${shareUrl}`;

        // Handle Image Sharing via Web Share API or Auto-Download fallback with caption
        const shareImageDirectly = async (platformName = '', fallbackUrl = '') => {
            try {
                if (window.notifications) {
                    window.notifications.show("Preparing circular achievement badge...", "info");
                }
                const blob = await this.renderCircleBadgeBlob(badge, profile, overall);
                if (!blob) return;

                const fileName = `MedWord_Badge_${profile.name.replace(/\s+/g, '_')}_${badge.id}.png`;
                const file = new File([blob], fileName, { type: 'image/png' });

                // If native share with files is supported, share image file first followed by caption
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        text: shareCaption
                    });
                    if (window.notifications) {
                        window.notifications.show("Official circular badge shared successfully!", "success");
                    }
                    return;
                }

                // Fallback: Copy image to clipboard and trigger instant download
                try {
                    if (navigator.clipboard && window.ClipboardItem) {
                        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    }
                } catch (clipErr) {}

                // Trigger file download
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 1500);

                if (window.notifications) {
                    window.notifications.show(`Circular badge downloaded. Caption ready for sharing.`, "info");
                }

                if (fallbackUrl) {
                    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
                }
            } catch (e) {
                // User cancelled share
            }
        };

        if (webShareBtn) {
            webShareBtn.onclick = () => shareImageDirectly();
        }

        // Setup Social Buttons to Share Image and Game URL
        const waBtn = modalContainer.querySelector('#share-whatsapp');
        if (waBtn) {
            waBtn.onclick = () => shareImageDirectly('WhatsApp', `https://api.whatsapp.com/send?text=${encodeURIComponent(shareCaption)}`);
        }

        const twBtn = modalContainer.querySelector('#share-twitter');
        if (twBtn) {
            twBtn.onclick = () => shareImageDirectly('X / Twitter', `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCaption)}`);
        }

        const liBtn = modalContainer.querySelector('#share-linkedin');
        if (liBtn) {
            liBtn.onclick = () => shareImageDirectly('LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`);
        }

        const fbBtn = modalContainer.querySelector('#share-facebook');
        if (fbBtn) {
            fbBtn.onclick = () => shareImageDirectly('Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`);
        }
    }

    /**
     * Renders badge SVG directly onto canvas
     */
    async renderBadgeToCanvas(ctx, badge, x, y, width, height) {
        try {
            const svgMarkup = this.renderBadgeSVG(badge, 'large');
            const match = svgMarkup.match(/<svg[\s\S]*<\/svg>/);
            if (match) {
                const svgBlob = new Blob([match[0]], { type: 'image/svg+xml;charset=utf-8' });
                const url = URL.createObjectURL(svgBlob);
                const img = new Image();
                await new Promise(resolve => {
                    img.onload = () => {
                        try {
                            ctx.drawImage(img, x, y, width, height);
                        } catch (e) {}
                        URL.revokeObjectURL(url);
                        resolve();
                    };
                    img.onerror = () => {
                        URL.revokeObjectURL(url);
                        resolve();
                    };
                    img.src = url;
                });
            }
        } catch (e) {
            console.warn("Could not draw badge to canvas:", e);
        }
    }

    /**
     * Renders avatar image with circular clipping onto canvas
     */
    async renderAvatarToCanvas(ctx, avatarSrc, x, y, size) {
        if (!avatarSrc) return;
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            await new Promise(resolve => {
                img.onload = () => {
                    try {
                        ctx.save();
                        ctx.beginPath();
                        ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
                        ctx.closePath();
                        ctx.clip();
                        ctx.drawImage(img, x, y, size, size);
                        ctx.restore();
                    } catch (e) {}
                    resolve();
                };
                img.onerror = () => resolve();
                img.src = avatarSrc;
            });
        } catch (e) {}
    }

    /**
     * Ensures the embedded Outfit 900 webfont is registered and ready in document.fonts
     */
    async ensureBadgeFontLoaded() {
        if (typeof FontFace !== 'undefined' && typeof document !== 'undefined') {
            try {
                if (!document.fonts.check('900 16px "Outfit"')) {
                    const ttf = (typeof window !== 'undefined' && window.OUTFIT_FONT_TTF_BASE64) ? window.OUTFIT_FONT_TTF_BASE64 : '';
                    const woff2 = (typeof window !== 'undefined' && window.OUTFIT_FONT_WOFF2_BASE64) ? window.OUTFIT_FONT_WOFF2_BASE64 : '';
                    if (ttf) {
                        const font = new FontFace('Outfit', `url(data:font/truetype;base64,${ttf})`, { weight: '900', style: 'normal' });
                        await font.load();
                        document.fonts.add(font);
                    } else if (woff2) {
                        const font = new FontFace('Outfit', `url(data:font/woff2;base64,${woff2})`, { weight: '900', style: 'normal' });
                        await font.load();
                        document.fonts.add(font);
                    }
                }
            } catch (e) {}
        }
        if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
            try { await document.fonts.ready; } catch (e) {}
        }
    }

    /**
     * Renders circular completion medallion matching the user-uploaded badge specification on canvas
     */
    async renderCircularBadgeToCanvas(ctx, badge, profile, overall, cx, cy, radius) {
        ctx.save();
        const isMaster = badge.id === 'game_master' || (badge.threshold && badge.threshold >= 100);
        const actualProfile = profile || this.getUserProfile();
        const rawName = (actualProfile.name || 'DOCTOR').trim();
        const name = (rawName.length > 13 ? rawName.slice(0, 13) : rawName).toUpperCase();

        const badgeImgSrc = isMaster ? '/MedGames/games/brain-games/images/badges/badge-100-percent.png' : '/MedGames/games/brain-games/images/badges/badge-50-percent.png';
        try {
            await new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                    ctx.closePath();
                    ctx.clip();
                    ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
                    ctx.restore();
                    resolve();
                };
                img.onerror = () => resolve();
                img.src = badgeImgSrc;
            });
        } catch (e) {}

        // Ensure font layout is ready
        await this.ensureBadgeFontLoaded();

        // Render user's name dynamically using precise canvas arc mathematics with Outfit 900
        const nameLen = name.length;
        const baseFont = nameLen > 10 ? 26 : (nameLen > 6 ? 30 : 34);
        const fontSize = Math.round(radius * (baseFont / 380));
        const arcRadius = Math.round(radius * (204 / 380));
        const arcCy = cy + Math.round(radius * ((382.2762 - 380) / 380));
        this._drawCurvedText(ctx, name, cx, arcCy, arcRadius, fontSize);

        ctx.restore();
    }

    /**
     * Helper to render text along a graceful concentric bottom arc on canvas
     */
    _drawCurvedText(ctx, text, cx, cy, arcRadius, fontSize) {
        ctx.save();
        ctx.font = `900 ${fontSize}px "Outfit", "Arial Black", "Montserrat", "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const charWidths = [];
        let totalWidth = 0;
        const scale = fontSize / 34;
        const letterSpacingPx = (text.length > 10 ? 1.6 : (text.length > 6 ? 2.2 : 3.0)) * scale;
        for (let i = 0; i < text.length; i++) {
            const w = ctx.measureText(text[i]).width + letterSpacingPx;
            charWidths.push(w);
            totalWidth += w;
        }
        totalWidth -= letterSpacingPx;

        const totalAngle = totalWidth / arcRadius;
        let currentAngle = Math.PI / 2 + (totalAngle / 2);

        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const halfCharAngle = (charWidths[i] / 2) / arcRadius;
            const charAngle = currentAngle - halfCharAngle;
            currentAngle -= (charWidths[i] / arcRadius);

            const x = cx + arcRadius * Math.cos(charAngle);
            const y = cy + arcRadius * Math.sin(charAngle);
            const rot = charAngle - Math.PI / 2; // Correct concentric tangent rotation

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rot);
            // Silver bevel highlight shadow
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fillText(char, 0, 1.5 * scale);
            // Deep Navy Text matching badge palette
            ctx.fillStyle = '#0F2454';
            ctx.fillText(char, 0, 0);
            ctx.restore();
        }
        ctx.restore();
    }

    /**
     * Renders ONLY the circular badge (circle template, no banner) on a square canvas
     */
    async renderCircleBadgeBlob(badge, profile, overall) {
        const actualProfile = profile || this.getUserProfile();
        const isMaster = badge.id === 'game_master' || (badge.threshold && badge.threshold >= 100);
        const rawName = (actualProfile.name || 'DOCTOR').trim();
        const name = (rawName.length > 13 ? rawName.slice(0, 13) : rawName).toUpperCase();
        const size = 800;

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, size, size);

        const badgeImgSrc = isMaster ? '/MedGames/games/brain-games/images/badges/badge-100-percent.png' : '/MedGames/games/brain-games/images/badges/badge-50-percent.png';
        const padding = 20;
        const radius = (size - padding * 2) / 2;
        const cx = size / 2;
        const cy = size / 2;

        await new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();
                ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
                ctx.restore();
                resolve();
            };
            img.onerror = () => resolve();
            img.src = badgeImgSrc;
        });

        // Ensure Outfit 900 font is loaded before rendering text on canvas
        await this.ensureBadgeFontLoaded();

        // Render user's name dynamically along the concentric bottom arch
        const nameLen = name.length;
        const baseFont = nameLen > 10 ? 26 : (nameLen > 6 ? 30 : 34);
        const fontSize = Math.round(radius * (baseFont / 380));
        const arcRadius = Math.round(radius * (204 / 380));
        const arcCy = cy + Math.round(radius * ((382.2762 - 380) / 380));
        this._drawCurvedText(ctx, name, cx, arcCy, arcRadius, fontSize);

        return new Promise(resolve => {
            canvas.toBlob(blob => resolve(blob), 'image/png');
        });
    }

    /**
     * Renders badge for sharing - strictly circular template only (banner removed per user instruction)
     */
    async renderBannerCanvasBlob(badge, profile, overall, streakInfo, score) {
        return this.renderCircleBadgeBlob(badge, profile, overall);
    }

    /**
     * Downloads the achievement circular badge as PNG
     */
    async downloadAchievementImage(badge, profile, overall, score) {
        try {
            if (window.notifications) {
                window.notifications.show("Generating circular achievement badge...", "info");
            }
            const blob = await this.renderCircleBadgeBlob(badge, profile, overall);
            if (!blob) return;

            const safeName = (profile && profile.name ? profile.name : 'Player').replace(/\s+/g, '_');
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `MedWord_Badge_${safeName}_${badge.id}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1500);

            if (window.notifications) {
                window.notifications.show("Official circular badge downloaded successfully.", "success");
            }
        } catch (e) {
            console.error(e);
            if (window.notifications) {
                window.notifications.show("Failed to download achievement badge.", "error");
            }
        }
    }

    /**
     * Legacy method alias for backwards compatibility
     */
    async downloadFreeFireBanner(badge, profile, overall, streakInfo, score) {
        return this.downloadAchievementImage(badge, profile, overall, score);
    }

    closeAllModals() {
        const unlock = document.getElementById('achievement-unlock-modal');
        const detail = document.getElementById('achievement-detail-modal');
        const share = document.getElementById('achievement-share-modal');
        if (unlock) unlock.innerHTML = '';
        if (detail) detail.innerHTML = '';
        if (share) share.innerHTML = '';
        this.isShowingUnlock = false;
    }
}

window.achievementModals = new AchievementModals();
