// js/ui/profile-manager.js
// Name-Only Player Profile Manager for Onboarding, Settings, and Milestone Badge Customization

class ProfileManager {
    constructor() {
        this.storageKey = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEYS && window.GAME_CONFIG.STORAGE_KEYS.USER_PROFILE) 
            ? window.GAME_CONFIG.STORAGE_KEYS.USER_PROFILE 
            : 'mwq_user';

        this.profile = this.loadProfile();
        this.onCompleteCallback = null;
    }

    init() {
        this.profile = this.loadProfile();
        this.renderHeaderProfile();
    }

    loadProfile() {
        let stored = null;
        if (window.storage && typeof window.storage.get === 'function') {
            stored = window.storage.get(this.storageKey, null);
        }

        if (stored && typeof stored === 'object' && stored.name) {
            const rawStored = stored.name || "Player";
            const userName = rawStored.length > 20 ? rawStored.slice(0, 20) : rawStored;
            const age = stored.age ? String(stored.age).trim() : '';
            return {
                id: stored.id || ('user_' + encodeURIComponent(userName.toLowerCase().trim())),
                name: userName,
                age: age,
                completedSetup: stored.completedSetup === true
            };
        }

        return {
            id: "user_player",
            name: "Player",
            age: "",
            completedSetup: false
        };
    }

    hasCompletedSetup() {
        return !!(this.profile && this.profile.completedSetup === true && this.profile.name && this.profile.name !== 'Player' && this.profile.age);
    }

    getProfile() {
        return this.profile;
    }

    saveProfile(newProfile) {
        const rawName = (newProfile && newProfile.name ? newProfile.name.trim() : '') || 'Player';
        const name = rawName.length > 20 ? rawName.slice(0, 20) : rawName;
        const rawAge = (newProfile && newProfile.age !== undefined) ? String(newProfile.age).trim() : '';
        const id = (newProfile && newProfile.id) || ('user_' + encodeURIComponent(name.toLowerCase().trim()));
        this.profile = {
            ...this.profile,
            id: id,
            name: name,
            age: rawAge,
            completedSetup: true,
            updatedAt: Date.now()
        };

        if (window.storage && typeof window.storage.set === 'function') {
            window.storage.set(this.storageKey, this.profile);
        }

        if (window.app) {
            window.app.user = {
                ...window.app.user,
                name: this.profile.name
            };
        }

        this.renderHeaderProfile();
        if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
            document.dispatchEvent(new CustomEvent('profileUpdated', { detail: this.profile }));
        }
        return this.profile;
    }

    renderHeaderProfile() {
        const name = this.profile ? this.profile.name : 'Player';
        const nameEl = document.getElementById('nav-user-name');
        const dashUserName = document.getElementById('dash-user-name');

        if (nameEl) nameEl.textContent = name;
        if (dashUserName) dashUserName.textContent = name;

        // Also update any badge or UI player name elements
        const badgePlayerNames = document.querySelectorAll('.badge-player-name, .profile-user-name');
        badgePlayerNames.forEach(el => { el.textContent = name; });
    }

    showSettingsModal() {
        this.showProfileModal(true, null, 'Settings & Profile', 'Save Changes');
    }

    showProfileModal(isEditing = false, onComplete = null, customTitle = null, customSubmitText = null) {
        this.onCompleteCallback = onComplete;
        let tempName = (this.profile.name === 'Player' && !isEditing) ? '' : this.profile.name;
        let tempAge = this.profile.age || '';

        // Remove old modals if existing
        const existing = document.getElementById('profile-modal-overlay');
        if (existing) existing.remove();
        const existingConfirm = document.getElementById('reset-confirm-modal-overlay');
        if (existingConfirm) existingConfirm.remove();

        const titleText = customTitle || (isEditing ? 'Settings & Profile' : 'Player Details');
        const submitBtnText = customSubmitText || (isEditing ? 'Save Changes' : 'Continue');

        const modalHTML = `
            <div id="profile-modal-overlay" class="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
                <div id="profile-modal-card" class="w-full max-w-md rounded-3xl overflow-hidden flex flex-col my-auto border border-white/20 shadow-2xl bg-white text-slate-900 relative">
                    
                    <!-- Close button in top-right corner -->
                    <button type="button" id="profile-modal-close-x" class="absolute right-4 top-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 hover:text-slate-700 text-xl font-bold transition-colors cursor-pointer" aria-label="Close modal">&times;</button>

                    <!-- Modal Header -->
                    <div class="px-6 pt-6 pb-2 text-center">
                        <div class="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 text-[#0084ff] flex items-center justify-center mx-auto mb-3 text-2xl shadow-xs">
                            <svg class="w-7 h-7 text-[#0084ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                        </div>
                        <h2 class="text-2xl font-heading font-black text-slate-900 tracking-tight">
                            ${titleText}
                        </h2>
                        <p class="text-xs text-slate-500 mt-1">
                            ${isEditing ? 'Edit your username or manage your Medical Word Game data' : 'Set your details for personalized progress and milestone badges'}
                        </p>
                    </div>

                    <!-- Modal Body / Form -->
                    <form id="profile-name-form" class="p-6 pt-3 flex flex-col gap-4">
                        <div class="text-left">
                            <label for="player-name-input" class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">
                                Username / Player Name <span class="text-red-500">*</span>
                            </label>
                            <div class="relative">
                                <input type="text" id="player-name-input" maxlength="20"
                                    value="${tempName}" 
                                    placeholder="Enter your username" 
                                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 text-sm focus:border-[#0084ff] focus:bg-white focus:outline-none transition-all shadow-inner">
                            </div>
                            <div id="profile-name-error" class="text-xs font-semibold text-red-500 mt-1.5 hidden flex items-center gap-1">
                                <svg class="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
                                <span id="profile-name-error-text">Username cannot be empty or contain only whitespace.</span>
                            </div>
                        </div>

                        <div class="text-left">
                            <label for="player-age-input" class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">
                                Age (Optional)
                            </label>
                            <div class="relative">
                                <input type="number" id="player-age-input" min="1" max="120"
                                    value="${tempAge}" 
                                    placeholder="Enter your age" 
                                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 text-sm focus:border-[#0084ff] focus:bg-white focus:outline-none transition-all shadow-inner">
                            </div>
                        </div>

                        <!-- Status message container -->
                        <div id="profile-save-feedback" class="text-xs font-bold text-center py-1 hidden"></div>

                        <!-- Footer Actions -->
                        <div class="flex items-center gap-3 pt-2">
                            <button type="button" id="profile-modal-cancel-btn" class="flex-1 py-3 px-4 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 text-xs transition-colors cursor-pointer text-center">
                                ${isEditing ? 'Cancel' : 'Skip for now'}
                            </button>

                            <button type="submit" id="profile-modal-save-btn" class="flex-1 py-3.5 px-6 bg-[#0084ff] hover:bg-[#0070db] active:scale-98 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-blue-500/25 flex items-center justify-center gap-1.5 cursor-pointer">
                                <span>${submitBtnText}</span>
                                <span class="text-sm">&rarr;</span>
                            </button>
                        </div>
                    </form>

                    <!-- Reset Game Data Section in Profile -->
                    <div class="p-6 pt-3 pb-6 bg-slate-50/80 border-t border-slate-100 text-left">
                        <div class="mb-2">
                            <h3 class="text-xs font-black uppercase text-slate-700 tracking-wider">Game Data Management</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">Reset your saved level progress, scores, and records for Medical Word Game.</p>
                        </div>
                        <button type="button" id="btn-profile-reset-game-data" class="w-full py-2.5 px-4 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2">
                            <svg class="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            <span>Reset Game Data</span>
                        </button>
                    </div>

                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.bindModalEvents(isEditing);
    }

    bindModalEvents(isEditing) {
        const overlay = document.getElementById('profile-modal-overlay');
        const form = document.getElementById('profile-name-form');
        const nameInput = document.getElementById('player-name-input');
        const ageInput = document.getElementById('player-age-input');
        const cancelBtn = document.getElementById('profile-modal-cancel-btn');
        const closeXBtn = document.getElementById('profile-modal-close-x');
        const saveBtn = document.getElementById('profile-modal-save-btn');
        const errorContainer = document.getElementById('profile-name-error');
        const errorText = document.getElementById('profile-name-error-text');
        const feedbackContainer = document.getElementById('profile-save-feedback');
        const resetBtn = document.getElementById('btn-profile-reset-game-data');

        if (nameInput) {
            setTimeout(() => {
                nameInput.focus();
                if (nameInput.value) {
                    nameInput.select();
                }
            }, 100);
            nameInput.addEventListener('input', () => {
                if (errorContainer) errorContainer.classList.add('hidden');
            });
        }

        const closeModal = () => {
            if (overlay) overlay.remove();
        };

        if (cancelBtn) {
            cancelBtn.addEventListener('click', closeModal);
        }
        if (closeXBtn) {
            closeXBtn.addEventListener('click', closeModal);
        }

        // Close on backdrop click
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) closeModal();
            });
        }

        let isSubmitting = false;
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                if (isSubmitting) return;

                const rawVal = nameInput ? nameInput.value : '';
                const trimmedName = rawVal.trim();

                // Validate: reject empty or whitespace-only
                if (!trimmedName || trimmedName.length === 0) {
                    if (errorContainer && errorText) {
                        errorText.textContent = 'Username cannot be empty or contain only whitespace.';
                        errorContainer.classList.remove('hidden');
                    }
                    if (nameInput) nameInput.focus();
                    return;
                }

                // Prevent accidental duplicate saves
                isSubmitting = true;
                if (saveBtn) {
                    saveBtn.disabled = true;
                    saveBtn.classList.add('opacity-75', 'cursor-not-allowed');
                }

                try {
                    const enteredAge = (ageInput ? ageInput.value.trim() : '');
                    const updated = this.saveProfile({
                        name: trimmedName,
                        age: enteredAge
                    });

                    if (feedbackContainer) {
                        feedbackContainer.className = 'text-xs font-bold text-center py-1 text-emerald-600 block';
                        feedbackContainer.textContent = 'Username updated successfully!';
                        feedbackContainer.classList.remove('hidden');
                    }

                    setTimeout(() => {
                        closeModal();
                        if (typeof this.onCompleteCallback === 'function') {
                            this.onCompleteCallback(updated);
                        }
                    }, 400);
                } catch (err) {
                    isSubmitting = false;
                    if (saveBtn) {
                        saveBtn.disabled = false;
                        saveBtn.classList.remove('opacity-75', 'cursor-not-allowed');
                    }
                    if (errorContainer && errorText) {
                        errorText.textContent = 'An error occurred while saving. Please try again.';
                        errorContainer.classList.remove('hidden');
                    }
                }
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.showResetConfirmationDialog();
            });
        }
    }

    showResetConfirmationDialog() {
        const existingConfirm = document.getElementById('reset-confirm-modal-overlay');
        if (existingConfirm) existingConfirm.remove();

        const confirmHTML = `
            <div id="reset-confirm-modal-overlay" class="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
                <div class="w-full max-w-sm rounded-3xl overflow-hidden bg-white text-slate-900 border border-slate-200 shadow-2xl p-6 text-center">
                    <div class="w-14 h-14 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto mb-4 text-2xl">
                        <svg class="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                    </div>
                    <h3 class="text-lg font-heading font-black text-slate-900 mb-2">Reset Medical Word Game Data?</h3>
                    <p class="text-xs text-slate-600 leading-relaxed mb-6">
                        Are you sure you want to reset your Medical Word Game data? Your saved progress, scores, and level completion records will be cleared. This action cannot be undone.
                    </p>
                    <div class="flex items-center gap-3">
                        <button type="button" id="btn-cancel-reset-data" class="flex-1 py-3 px-4 rounded-xl font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs transition-colors cursor-pointer">
                            Cancel
                        </button>
                        <button type="button" id="btn-confirm-reset-data" class="flex-1 py-3 px-4 rounded-xl font-extrabold text-white bg-red-600 hover:bg-red-700 active:scale-98 text-xs transition-colors cursor-pointer shadow-md shadow-red-600/25">
                            Confirm Reset
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', confirmHTML);
        const confirmOverlay = document.getElementById('reset-confirm-modal-overlay');
        const cancelResetBtn = document.getElementById('btn-cancel-reset-data');
        const confirmResetBtn = document.getElementById('btn-confirm-reset-data');

        const closeConfirm = () => {
            if (confirmOverlay) confirmOverlay.remove();
        };

        if (cancelResetBtn) {
            cancelResetBtn.addEventListener('click', closeConfirm);
        }
        if (confirmOverlay) {
            confirmOverlay.addEventListener('click', (e) => {
                if (e.target === confirmOverlay) closeConfirm();
            });
        }

        if (confirmResetBtn) {
            confirmResetBtn.addEventListener('click', () => {
                confirmResetBtn.disabled = true;
                this.resetMedicalWordGameData();
                closeConfirm();
                const profileOverlay = document.getElementById('profile-modal-overlay');
                if (profileOverlay) profileOverlay.remove();
            });
        }
    }

    resetMedicalWordGameData() {
        try {
            // Keep user profile intact
            const savedProfile = this.getProfile();
            const preserveKeys = [this.storageKey, 'mwq_user', 'mwq_schema_version'];

            // Clear all Medical Word Game keys except profile and schema version
            ['localStorage', 'sessionStorage'].forEach(storeName => {
                try {
                    const store = window[storeName];
                    if (!store) return;
                    const keysToRemove = [];
                    for (let i = 0; i < store.length; i++) {
                        const key = store.key(i);
                        if (key && key.indexOf('mwq_') === 0 && !preserveKeys.includes(key)) {
                            keysToRemove.push(key);
                        }
                    }
                    keysToRemove.forEach(k => store.removeItem(k));
                } catch (e) {}
            });

            // Ensure profile remains saved
            if (savedProfile && savedProfile.name) {
                if (window.storage && typeof window.storage.set === 'function') {
                    window.storage.set(this.storageKey, savedProfile);
                }
            }

            // Reset in-memory managers
            if (window.scoring && typeof window.scoring.resetScore === 'function') {
                window.scoring.resetScore();
            }
            if (window.streakManager) {
                window.streakManager.currentStreak = 0;
                window.streakManager.longestStreak = 0;
                window.streakManager.lastCompletedDate = null;
            }
            if (window.creditsManager) {
                window.creditsManager._initCredits();
            }
            if (window.achievementEngine && typeof window.achievementEngine.earnedAchievements === 'object') {
                try { window.achievementEngine.earnedAchievements = new Set(); } catch (e) {}
            }

            // Re-render user UI
            if (window.app && typeof window.app.updateUserUI === 'function') {
                window.app.updateUserUI();
            }

            // If game or dashboard is mounted, reload cleanly to Level 1
            if (window.app && typeof window.app.navigate === 'function') {
                window.app.navigate('dashboard', { level: 1, levelNumber: 1, category: 'Basic Body Parts', isReload: true });
            }

            // Display success notification
            if (window.notifications && typeof window.notifications.show === 'function') {
                window.notifications.show('Medical Word Game data has been reset successfully.', 'success', 3500);
            } else {
                alert('Medical Word Game data has been reset successfully.');
            }
        } catch (err) {
            console.error('Failed to reset game data:', err);
            alert('Failed to reset game data. Please try again.');
        }
    }
}

// Instantiate globally
window.profileManager = new ProfileManager();
