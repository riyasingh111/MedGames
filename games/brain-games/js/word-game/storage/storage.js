// js/storage/storage.js
class StorageService {
    constructor() {
        this.prefix = 'mwq_';
        this.version = '20260917_v20_letterwheel';
        this._checkVersion();
    }

    _checkVersion() {
        try {
            if (typeof localStorage === 'undefined') return;
            const currentStoredVersion = localStorage.getItem(this.prefix + 'schema_version');
            if (currentStoredVersion !== this.version) {
                const savedUser = localStorage.getItem(this.prefix + 'user');
                this.reset();
                if (savedUser) {
                    localStorage.setItem(this.prefix + 'user', savedUser);
                }
                localStorage.setItem(this.prefix + 'schema_version', this.version);
            }
        } catch (e) {}
    }

    _getKey(key) {
        if (typeof key === 'string' && key.startsWith(this.prefix)) {
            return key;
        }
        return this.prefix + key;
    }

    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(this._getKey(key));
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.warn('Storage read error for key:', key, error);
            return defaultValue;
        }
    }

    set(key, value) {
        try {
            localStorage.setItem(this._getKey(key), JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Storage save error for key:', key, error);
            return false;
        }
    }

    update(key, updateFn, defaultValue = null) {
        const currentValue = this.get(key, defaultValue);
        const newValue = updateFn(currentValue);
        this.set(key, newValue);
        return newValue;
    }

    remove(key) {
        try {
            localStorage.removeItem(this._getKey(key));
            return true;
        } catch (error) {
            return false;
        }
    }

    reset() {
        try {
            // Only clear our specific keys
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith(this.prefix)) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));
            return true;
        } catch (error) {
            console.error('Storage reset error', error);
            return false;
        }
    }
}

// Export singleton instance
window.storage = new StorageService();
