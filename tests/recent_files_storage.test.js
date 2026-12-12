const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { RecentFilesStorage } = require("../public/js/recent_files_storage");

const MAX_TEST_RECENTS = 2;

/**
 * Creates an in-memory Web Storage mock for testing RecentFilesStorage.
 * @param {Record<string, string>} [initialState] - Initial key-value pairs.
 * @returns {{getItem: (key: string) => string|null, setItem: (key: string, val: string) => void}} Mock storage.
 */
function createMemoryStorage(initialState = {}) {
    const store = new Map(Object.entries(initialState));
    return {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, String(value))
    };
}

describe("RecentFilesStorage", () => {
    it("saves opened files newest-first without duplicates and enforces max limit", () => {
        const storage = new RecentFilesStorage(createMemoryStorage(), "recent_key", MAX_TEST_RECENTS);

        storage.saveOpenedFile("first.txt", "line 1");
        storage.saveOpenedFile("second.txt", "line 2");
        storage.saveOpenedFile("first.txt", "line 1 updated");
        storage.saveOpenedFile("third.txt", "line 3");

        const entries = storage.loadRecentFiles();
        assert.deepEqual(
            entries.map((entry) => entry.name),
            ["third.txt", "first.txt"]
        );
        assert.equal(entries[1].content, "line 1 updated");
    });

    it("finds stored file by name and returns null when absent", () => {
        const storage = new RecentFilesStorage(createMemoryStorage(), "recent_key", MAX_TEST_RECENTS);
        storage.saveOpenedFile("notes.txt", "hello");

        const found = storage.findRecentFileByName("notes.txt");
        const missing = storage.findRecentFileByName("unknown.txt");

        assert.equal(found.content, "hello");
        assert.equal(missing, null);
    });

    it("returns empty array when stored JSON is corrupted", () => {
        const memory = createMemoryStorage({ recent_key: "{invalid-json" });
        const storage = new RecentFilesStorage(memory, "recent_key", MAX_TEST_RECENTS);

        const entries = storage.loadRecentFiles();

        assert.deepEqual(entries, []);
    });

    it("throws descriptive error when saving invalid entry", () => {
        const storage = new RecentFilesStorage(createMemoryStorage(), "recent_key", MAX_TEST_RECENTS);

        assert.throws(
            () => storage.saveOpenedFile("", "content"),
            /Invalid file entry.*expected name and string content/
        );
    });

    it("clears all stored recent files", () => {
        const storage = new RecentFilesStorage(createMemoryStorage(), "recent_key", MAX_TEST_RECENTS);
        storage.saveOpenedFile("notes.txt", "hello");

        const cleared = storage.clearRecentFiles();

        assert.deepEqual(cleared, []);
        assert.deepEqual(storage.loadRecentFiles(), []);
    });
});
