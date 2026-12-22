// js/ui/notifications.js

class NotificationService {
    constructor() {
        this.container = document.getElementById('notification-container');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'notification-container';
            document.body.appendChild(this.container);
        }
    }

    show(message, type = 'info', duration = 3000) {
        // Suppress floating toasts during gameplay screens to prevent UI distraction
        if (window.app && window.app.currentScreen && ['hidden-clue', 'crossword', 'scramble', 'connect'].includes(window.app.currentScreen)) {
            return;
        }

        const notif = document.createElement('div');
        notif.className = `notification ${type}`;
        notif.textContent = message;

        this.container.appendChild(notif);

        // Animate in
        setTimeout(() => notif.classList.add('show'), 10);

        // Animate out
        setTimeout(() => {
            notif.classList.remove('show');
            setTimeout(() => {
                if (typeof notif.remove === 'function') {
                    notif.remove();
                } else if (this.container && typeof this.container.contains === 'function' && this.container.contains(notif)) {
                    this.container.removeChild(notif);
                }
            }, 300);
        }, duration);
    }
    
    showScoreUpdate(points) {
        // In-game score popup toasts removed
        return;
    }
}

window.notifications = new NotificationService();
