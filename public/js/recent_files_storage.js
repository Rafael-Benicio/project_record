/**
 * @typedef {object} RecentFileEntry
 * @property {string} name - Original file name.
 * @property {string} content - Full UTF-8 text content of the file.
 * @property {string} openedAt - ISO-8601 timestamp when the file was last opened.
 */

/**
 * @typedef {object} StorageLike
 * @property {(key: string) => string|null} getItem - Reads stored string by key.
 * @property {(key: string, value: string) => void} setItem - Writes stored string by key.
 */

const DEFAULT_MIN_RECENT_LIMIT = 1;
const EMPTY_RECENT_INDEX = 0;

/**
 * Manages persistent storage of recently opened text files.
 */
class RecentFilesStorage {
    /**
     * Creates a RecentFilesStorage instance with an injected storage backend.
     * @param {StorageLike} storageAdapter - Web Storage compatible object.
     * @param {string} storageKey - Key used to store recent entries JSON.
     * @param {number} maxEntries - Maximum number of recent files to retain.
     * @example const storage = new RecentFilesStorage(window.localStorage, "recent_files", 5);
     */
    constructor(storageAdapter, storageKey, maxEntries) {
        if (!storageAdapter || typeof storageAdapter.getItem !== "function") {
            throw new Error(
                `Invalid storageAdapter "${typeof storageAdapter}"; expected getItem/setItem interface`
            );
        }
        if (!storageKey || typeof storageKey !== "string") {
            throw new Error(`Invalid storageKey "${storageKey}"; expected non-empty string`);
        }
        if (!Number.isInteger(maxEntries) || maxEntries < DEFAULT_MIN_RECENT_LIMIT) {
            throw new Error(`Invalid maxEntries "${maxEntries}"; expected positive integer`);
        }
        this.storageAdapter = storageAdapter;
        this.storageKey = storageKey;
        this.maxEntries = maxEntries;
    }

    /**
     * Loads and validates the list of recently opened files ordered from newest to oldest.
     * @returns {RecentFileEntry[]} Persisted recent file entries.
     * @example const recents = recentStorage.loadRecentFiles();
     */
    loadRecentFiles() {
        const rawValue = this.storageAdapter.getItem(this.storageKey);
        if (!rawValue) {
            return [];
        }
        try {
            const parsed = JSON.parse(rawValue);
            return Array.isArray(parsed) ? parsed.filter((entry) => this.isValidEntry(entry)) : [];
        } catch (error) {
            console.error(`Failed to parse recent files for key="${this.storageKey}":`, error);
            return [];
        }
    }

    /**
     * Checks whether a parsed entry matches the RecentFileEntry shape.
     * @param {unknown} entry - Candidate object from storage.
     * @returns {boolean} True when entry has valid name and content strings.
     * @example recentStorage.isValidEntry({ name: "script.txt", content: "Hi" });
     */
    isValidEntry(entry) {
        return Boolean(
            entry &&
            typeof entry.name === "string" &&
            typeof entry.content === "string"
        );
    }

    /**
     * Records an opened file at the top of the recent list without duplicates.
     * @param {string} fileName - File name shown to the user.
     * @param {string} content - Full text content of the file.
     * @returns {RecentFileEntry[]} Updated recent file list.
     * @example recentStorage.saveOpenedFile("chapter1.txt", "Line 1\nLine 2");
     */
    saveOpenedFile(fileName, content) {
        if (!fileName || typeof content !== "string") {
            throw new Error(
                `Invalid file entry (name="${fileName}", contentType="${typeof content}"); expected name and string content`
            );
        }
        const existingEntries = this.loadRecentFiles();
        const filtered = existingEntries.filter((entry) => entry.name !== fileName);
        const nextEntry = { name: fileName, content, openedAt: new Date().toISOString() };
        const updated = [nextEntry, ...filtered].slice(EMPTY_RECENT_INDEX, this.maxEntries);
        this.persistEntries(updated);
        return updated;
    }

    /**
     * Finds a stored recent file by its exact name.
     * @param {string} fileName - Target file name.
     * @returns {RecentFileEntry|null} Matching entry or null when absent.
     * @example const entry = recentStorage.findRecentFileByName("chapter1.txt");
     */
    findRecentFileByName(fileName) {
        const entries = this.loadRecentFiles();
        return entries.find((entry) => entry.name === fileName) || null;
    }

    /**
     * Clears all stored recent file entries.
     * @returns {RecentFileEntry[]} Empty array after clearing.
     * @example recentStorage.clearRecentFiles();
     */
    clearRecentFiles() {
        this.persistEntries([]);
        return [];
    }

    /**
     * Serializes and writes recent file entries to the storage adapter.
     * @param {RecentFileEntry[]} entries - Entries to persist.
     * @example recentStorage.persistEntries([]);
     */
    persistEntries(entries) {
        try {
            this.storageAdapter.setItem(this.storageKey, JSON.stringify(entries));
        } catch (error) {
            console.error(`Failed to persist recent files for key="${this.storageKey}":`, error);
        }
    }
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { RecentFilesStorage };
}
