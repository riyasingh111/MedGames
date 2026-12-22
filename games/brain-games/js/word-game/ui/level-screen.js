// js/ui/level-screen.js

class LevelScreenUI {
    render(container, params = {}) {
        // Direct redirect to Dashboard (single central hub)
        if (window.app) {
            window.app.navigate('dashboard');
        }
    }
}

window.levelScreenUI = new LevelScreenUI();
