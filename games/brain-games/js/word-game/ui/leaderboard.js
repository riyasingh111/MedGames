// js/ui/leaderboard.js
// Clinical Word Challenge Leaderboard & Shareable Challenge System

class LeaderboardUI {
    constructor() {
        this.modal = null;
        this.defaultRoster = [
            { name: "Dr. Evelyn Reed", title: "Chief of Cardiology", xp: 5420, avatar: "🫀" },
            { name: "Dr. Arjun Patel", title: "Neurosurgeon", xp: 4890, avatar: "🧠" },
            { name: "Dr. Samantha Cole", title: "Internal Medicine", xp: 4210, avatar: "🩺" },
            { name: "Marcus Vance, RN", title: "Critical Care", xp: 3850, avatar: "💉" },
            { name: "Dr. Chen Wei", title: "Pulmonology", xp: 3520, avatar: "🫁" },
            { name: "Elena Rostova", title: "Emergency Medicine", xp: 3180, avatar: "🚑" },
            { name: "Dr. Lucas Romero", title: "Pediatrics", xp: 2940, avatar: "👶" },
            { name: "Priya Sharma, MD", title: "Dermatology", xp: 2650, avatar: "🩹" },
            { name: "David Miller", title: "Clinical Pharmacist", xp: 2380, avatar: "💊" },
            { name: "Dr. Aisha Mansoor", title: "Medical Genetics", xp: 2120, avatar: "🧬" }
        ];
    }

    /**
     * Resolves the current player's display name and total XP score
     */
    getPlayerStats() {
        let name = "Player";
        if (window.profileManager && typeof window.profileManager.getProfile === 'function') {
            const prof = window.profileManager.getProfile();
            if (prof && prof.name) name = prof.name;
        } else if (window.storage && typeof window.storage.get === 'function') {
            const stored = window.storage.get('mwq_user', null);
            if (stored && stored.name) name = stored.name;
        }

        let xp = 0;
        if (window.scoring && typeof window.scoring.getScore === 'function') {
            xp = window.scoring.getScore();
        } else if (window.storage && typeof window.storage.get === 'function') {
            xp = window.storage.get('mwq_score', 0);
        }

        return { name, xp: parseInt(xp, 10) || 0 };
    }

    /**
     * Generates a sorted leaderboard incorporating the active user
     */
    getRankedList() {
        const player = this.getPlayerStats();
        const userEntry = {
            name: `${player.name} (You)`,
            title: "Clinical Solver",
            xp: player.xp,
            avatar: "⭐",
            isUser: true
        };

        const list = [...this.defaultRoster, userEntry];
        list.sort((a, b) => b.xp - a.xp);

        let userRank = 1;
        return list.map((item, idx) => {
            const rank = idx + 1;
            if (item.isUser) userRank = rank;
            return { ...item, rank };
        });
    }

    /**
     * Constructs and opens the Leaderboard Modal
     */
    showLeaderboard() {
        this.hideLeaderboard();

        const player = this.getPlayerStats();
        const rankedList = this.getRankedList();
        const userItem = rankedList.find(i => i.isUser) || { rank: 11, xp: player.xp };

        const rowsHtml = rankedList.slice(0, 10).map(item => {
            const isUser = item.isUser;
            let rankBadge = `<span class="w-6 text-center font-black text-slate-400 text-xs sm:text-sm">#${item.rank}</span>`;
            if (item.rank === 1) rankBadge = `<span class="w-6 text-center text-base sm:text-lg">🥇</span>`;
            else if (item.rank === 2) rankBadge = `<span class="w-6 text-center text-base sm:text-lg">🥈</span>`;
            else if (item.rank === 3) rankBadge = `<span class="w-6 text-center text-base sm:text-lg">🥉</span>`;

            return `
                <div class="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl transition-all ${isUser ? 'bg-gradient-to-r from-blue-50 to-indigo-50/80 border-2 border-[#0084ff] shadow-sm' : 'bg-slate-50/80 border border-slate-100 hover:bg-slate-100/70'}">
                    <div class="flex items-center gap-2.5 min-w-0">
                        ${rankBadge}
                        <div class="w-8 h-8 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-sm shrink-0 shadow-2xs">
                            ${item.avatar}
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5">
                                <span class="font-extrabold text-xs sm:text-sm truncate ${isUser ? 'text-[#0084ff]' : 'text-slate-900'}">${item.name}</span>
                                ${isUser ? '<span class="px-1.5 py-0.2 rounded-md bg-[#0084ff] text-white text-[9px] font-black tracking-wider uppercase">YOU</span>' : ''}
                            </div>
                            <span class="text-[10px] text-slate-500 block truncate">${item.title}</span>
                        </div>
                    </div>
                    <div class="text-right shrink-0 ml-2">
                        <span class="font-black text-xs sm:text-sm ${isUser ? 'text-[#0084ff]' : 'text-slate-800'}">${item.xp.toLocaleString()}</span>
                        <span class="text-[10px] font-bold text-slate-400 block">XP</span>
                    </div>
                </div>
            `;
        }).join('');

        const modal = document.createElement('div');
        modal.id = 'medword-leaderboard-modal';
        modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in font-calibri text-slate-900';

        modal.innerHTML = `
            <div class="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl border border-slate-100 animate-scale-up flex flex-col max-h-[92vh]">
                <!-- Header -->
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div class="flex items-center gap-2.5">
                        <div class="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-xl shadow-xs">
                            🏆
                        </div>
                        <div>
                            <h3 class="text-lg sm:text-xl font-heading font-black text-slate-900 leading-tight">Clinical Leaderboard</h3>
                            <p class="text-[11px] text-slate-500 font-medium">Top diagnostic word solvers & ranks</p>
                        </div>
                    </div>
                    <button id="btn-close-leaderboard" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center text-xl transition-colors cursor-pointer" aria-label="Close Leaderboard">&times;</button>
                </div>

                <!-- User Rank Overview Pill -->
                <div class="my-3.5 p-3 rounded-2xl bg-gradient-to-r from-blue-500 to-[#0066cc] text-white flex items-center justify-between shadow-md shadow-blue-500/20">
                    <div class="flex items-center gap-2.5">
                        <div class="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-base font-black">
                            #${userItem.rank}
                        </div>
                        <div>
                            <span class="text-[10px] uppercase tracking-wider text-blue-100 font-extrabold block">Your Clinical Standing</span>
                            <span class="text-sm font-black">${player.name}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <span class="text-base sm:text-lg font-black tracking-tight">${player.xp.toLocaleString()} XP</span>
                    </div>
                </div>

                <!-- Leaderboard Roster -->
                <div class="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar min-h-[180px] max-h-[300px]">
                    ${rowsHtml}
                </div>

                <!-- Actions -->
                <div class="pt-4 border-t border-slate-100 mt-3 space-y-2">
                    <button id="btn-lb-share-challenge" class="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-98 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-amber-500/25 transition-all cursor-pointer">
                        <span>🔗 Challenge Friends (Copy Link)</span>
                    </button>
                    <button id="btn-lb-dismiss" class="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer">
                        <span>Back to Game</span>
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        this.modal = modal;

        // Listeners
        const closeBtn = modal.querySelector('#btn-close-leaderboard');
        const dismissBtn = modal.querySelector('#btn-lb-dismiss');
        const shareBtn = modal.querySelector('#btn-lb-share-challenge');

        if (closeBtn) closeBtn.onclick = () => this.hideLeaderboard();
        if (dismissBtn) dismissBtn.onclick = () => this.hideLeaderboard();
        if (shareBtn) {
            shareBtn.onclick = () => {
                this.copyGameUrl("🏆 Can you beat my clinical rank on MedWord? Solve medical crosswords and test your diagnostic vocabulary!");
                const originalHtml = shareBtn.innerHTML;
                shareBtn.innerHTML = '<span>✓ Challenge Link Copied!</span>';
                shareBtn.classList.remove('from-amber-500', 'to-amber-600');
                shareBtn.classList.add('from-emerald-500', 'to-emerald-600');
                setTimeout(() => {
                    if (shareBtn && shareBtn.parentNode) {
                        shareBtn.innerHTML = originalHtml;
                        shareBtn.classList.remove('from-emerald-500', 'to-emerald-600');
                        shareBtn.classList.add('from-amber-500', 'to-amber-600');
                    }
                }, 2500);
            };
        }

        // Close on backdrop click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.hideLeaderboard();
        });
    }

    hideLeaderboard() {
        if (this.modal) {
            this.modal.remove();
            this.modal = null;
        }
        const existing = document.getElementById('medword-leaderboard-modal');
        if (existing) existing.remove();
    }

    /**
     * Resolves the shareable game URL
     */
    getGameUrl() {
        try {
            if (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file')) {
                return window.location.origin + window.location.pathname;
            }
        } catch(e) {}
        return "https://www.medindia.net";
    }

    /**
     * Copies the game URL or triggers Web Share API for challenging friends
     */
    copyGameUrl(customMessage = null) {
        const gameUrl = this.getGameUrl();
        const player = this.getPlayerStats();
        const shareText = customMessage || `🧠 MedWord Medical Challenge: I'm currently at ${player.xp} XP! Can you beat my medical word score? Test your clinical vocabulary: ${gameUrl}`;

        // Attempt Web Share API on supported devices (Mobile Safari/Chrome)
        if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent || '')) {
            navigator.share({
                title: 'MedWord — The Medical Word Challenge',
                text: shareText,
                url: gameUrl
            }).catch(() => {
                // User cancelled or share failed, fallback to clipboard
                this.fallbackCopyToClipboard(shareText);
            });
            return;
        }

        this.fallbackCopyToClipboard(shareText);
    }

    fallbackCopyToClipboard(textToCopy) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(textToCopy).then(() => {
                this.showToast("Challenge link copied to clipboard!");
            }).catch(() => {
                this.legacyCopy(textToCopy);
            });
        } else {
            this.legacyCopy(textToCopy);
        }
    }

    legacyCopy(textToCopy) {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        try {
            document.execCommand('copy');
            this.showToast("Challenge link copied to clipboard!");
        } catch(e) {
            this.showToast("Link: " + textToCopy);
        }
        document.body.removeChild(textarea);
    }

    showToast(msg) {
        if (window.notifications && typeof window.notifications.show === 'function') {
            window.notifications.show(msg, 'success');
        }
    }
}

window.leaderboardUI = new LeaderboardUI();
