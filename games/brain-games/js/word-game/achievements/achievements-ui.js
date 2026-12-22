// js/achievements/achievements-ui.js

class AchievementsUI {
    constructor() {
        this.container = null;
    }

    render(container) {
        this.container = container;
        if (!window.achievementEngine) return;

        const overall = window.achievementEngine.getOverallProgress();
        const allBadges = window.achievementEngine.getAllBadges();
        const milestoneBadges = allBadges.filter(b => b.type === 'milestone');
        const earnedBadgesCount = allBadges.filter(b => b.isEarned).length;
        const totalBadgesCount = allBadges.length;

        // Categories progress list
        let categoryStats = [];
        if (window.dataLoader && typeof window.dataLoader.getCategoryStats === 'function') {
            categoryStats = window.dataLoader.getCategoryStats();
        } else if (window.dataLoader && typeof window.dataLoader.getAllCategories === 'function') {
            categoryStats = window.dataLoader.getAllCategories().map(cat => ({
                name: cat,
                totalLevels: 4
            }));
        }

        // 1. Render Milestones List HTML
        let milestonesHTML = '';
        milestoneBadges.forEach(badge => {
            const isEarned = !!badge.isEarned;
            const isMaster = badge.id === 'game_master';

            // Milestone badge thumbnail image
            const badgeImg = isMaster ? '/MedGames/games/brain-games/images/badges/badge-100-percent.png' : '/MedGames/games/brain-games/images/badges/badge-50-percent.png';
            const iconSvg = `<img src="${badgeImg}" alt="${badge.name}" class="w-full h-full object-cover rounded-full ${!isEarned ? 'grayscale opacity-50' : ''}" />`;

            const ringBorder = isEarned 
                ? (isMaster ? 'border-amber-400 bg-amber-50/40' : 'border-sky-400 bg-sky-50/40')
                : 'border-slate-300 bg-slate-50';

            const innerDashed = isEarned
                ? (isMaster ? 'border-amber-300' : 'border-sky-300')
                : 'border-slate-200';

            milestonesHTML += `
                <div class="achievement-card bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer select-none" data-badge-id="${badge.id}" onclick="window.openAchievementDetail('${badge.id}')" role="button" tabindex="0">
                    <div class="flex items-center gap-4">
                        <!-- Circular Icon with Double Ring -->
                        <div class="w-12 h-12 rounded-full border-2 ${ringBorder} flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                            <div class="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                                ${iconSvg}
                            </div>
                        </div>

                        <div>
                            <div class="flex items-center gap-2.5">
                                <h3 class="text-base font-bold text-slate-900">${badge.name}</h3>
                                <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${isEarned ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}">
                                    ${isEarned ? 'Completed' : 'Locked'}
                                </span>
                            </div>
                            <p class="text-xs text-slate-500 mt-1">${badge.description}</p>
                        </div>
                    </div>

                    <div class="text-xs text-slate-400 sm:text-right shrink-0">
                        ${badge.threshold === 50 ? 'Requires 50% game completion' : 'Requires 100% complete game mastery'}
                    </div>
                </div>
            `;
        });

        // 2. Render Category Progress Grid HTML
        let categoriesHTML = '';
        categoryStats.forEach(cat => {
            const catProg = window.achievementEngine.getCategoryProgress(cat.name);
            categoriesHTML += `
                <div class="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between shadow-xs hover:border-slate-300 transition-all">
                    <div>
                        <div class="flex items-center justify-between gap-2 mb-1">
                            <h4 class="font-bold text-sm text-slate-900 truncate" title="${cat.name}">${cat.name}</h4>
                            <span class="text-xs font-bold text-[#0b3b60] shrink-0">${catProg.percentage}%</span>
                        </div>
                        <p class="text-xs text-slate-500 mb-3">${catProg.completed} / ${catProg.total} Levels</p>
                    </div>
                    <div class="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full bg-[#0b3b60] rounded-full transition-all duration-500" style="width: ${catProg.percentage}%;"></div>
                    </div>
                </div>
            `;
        });

        // 3. Assemble Full Page
        container.innerHTML = `
            <div class="max-w-5xl mx-auto w-full flex flex-col gap-6 pb-20 pt-2">
                <!-- Header & Global Progress -->
                <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-6 border-b border-slate-200/80">
                    <div>
                        <h1 class="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">Achievements</h1>
                        <p class="text-sm font-medium text-slate-500 mt-1.5">Earn badges as you complete medical challenges and master clinical terminology.</p>
                    </div>

                    <!-- Global Progress Widget -->
                    <div class="w-full md:w-80 shrink-0">
                        <div class="flex justify-between items-center text-xs font-semibold mb-1.5">
                            <span class="text-slate-600">Global Progress</span>
                            <span class="font-bold text-[#0b3b60] text-sm">${overall.percentage}%</span>
                        </div>
                        <div class="h-2 w-full bg-slate-200 rounded-full overflow-hidden mb-1.5">
                            <div class="h-full bg-[#0b3b60] rounded-full transition-all duration-500" style="width: ${overall.percentage}%;"></div>
                        </div>
                        <p class="text-[11px] font-medium text-slate-500 text-left">
                            ${overall.completed} of ${overall.total} Levels Completed (${earnedBadgesCount} of ${totalBadgesCount} Badges)
                        </p>
                    </div>
                </div>

                <!-- Milestones Section -->
                <div>
                    <h2 class="text-lg font-bold text-slate-900 mb-3">Milestones</h2>
                    <div class="flex flex-col gap-3" id="milestones-container">
                        ${milestonesHTML}
                    </div>
                </div>

                <!-- Category Progress Section -->
                <div class="mt-2">
                    <h2 class="text-lg font-bold text-slate-900 mb-3">Category Progress</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                        ${categoriesHTML}
                    </div>
                </div>
            </div>
        `;

        // Attach direct programmatic click & keyboard handlers
        container.querySelectorAll('.achievement-card').forEach(card => {
            const badgeId = card.getAttribute('data-badge-id');
            if (badgeId) {
                card.addEventListener('click', () => {
                    window.openAchievementDetail(badgeId);
                });
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        window.openAchievementDetail(badgeId);
                    }
                });
            }
        });
    }

    openBadgeDetail(badgeId) {
        window.openAchievementDetail(badgeId);
    }
}

// Global click handler to guarantee modal opens from any context
window.openAchievementDetail = function(badgeId) {
    if (!badgeId) badgeId = 'halfway_hero';
    
    let badge = null;
    if (window.achievementEngine && typeof window.achievementEngine.getAllBadges === 'function') {
        const allBadges = window.achievementEngine.getAllBadges();
        badge = allBadges.find(b => b.id === badgeId);
    }

    if (!badge) {
        const overall = window.achievementEngine ? window.achievementEngine.getOverallProgress() : { completed: 0, total: 56, percentage: 0 };
        if (badgeId === 'halfway_hero') {
            badge = {
                id: 'halfway_hero',
                type: 'milestone',
                name: 'Halfway Hero',
                description: 'Complete 50% of all levels across the entire game',
                threshold: 50,
                tier: 'gold',
                isEarned: overall.percentage >= 50
            };
        } else if (badgeId === 'game_master') {
            badge = {
                id: 'game_master',
                type: 'milestone',
                name: 'Game Master',
                description: 'Complete every level in Medical Word Quest (100% Mastery)',
                threshold: 100,
                tier: 'legendary',
                isEarned: overall.percentage >= 100 || (overall.completed >= overall.total && overall.total > 0)
            };
        }
    }

    if (badge && window.achievementModals && typeof window.achievementModals.showDetail === 'function') {
        window.achievementModals.showDetail(badge);
    }
};

window.achievementsUI = new AchievementsUI();
