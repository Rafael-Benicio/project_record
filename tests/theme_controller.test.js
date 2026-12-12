const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { ThemeController } = require("../public/js/theme_controller");

const TEST_THEME_CONFIG = {
    storageKey: "test_theme_key",
    attributeName: "data-bs-theme",
    lightValue: "light",
    darkValue: "dark",
    lightButtonLabel: "Tema Claro",
    darkButtonLabel: "Tema Escuro"
};

/**
 * Creates stubbed storage, root element, and button mocks for ThemeController tests.
 * @param {string|null} [savedTheme=null] - Initial persisted theme value.
 * @returns {object} Mock dependencies and controller instance.
 */
function createThemeTestHarness(savedTheme = null) {
    const store = new Map(savedTheme ? [[TEST_THEME_CONFIG.storageKey, savedTheme]] : []);
    const storage = {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, String(value))
    };
    const attributes = {};
    const rootElement = {
        setAttribute: (name, value) => {
            attributes[name] = value;
        }
    };
    const listeners = {};
    const button = {
        textContent: "",
        setAttribute: (name, value) => {
            attributes[`btn:${name}`] = value;
        },
        addEventListener: (eventName, handler) => {
            listeners[eventName] = handler;
        }
    };
    const controller = new ThemeController(storage, rootElement, button, TEST_THEME_CONFIG);
    return { controller, store, attributes, button, listeners };
}

describe("ThemeController", () => {
    it("defaults to light theme when storage has no preference", () => {
        const { controller, attributes, button } = createThemeTestHarness();

        controller.initialize();

        assert.equal(attributes["data-bs-theme"], "light");
        assert.equal(button.textContent, "Tema Escuro");
        assert.equal(attributes["btn:aria-pressed"], "false");
    });

    it("restores dark theme from storage on initialize", () => {
        const { controller, attributes, button } = createThemeTestHarness("dark");

        controller.initialize();

        assert.equal(attributes["data-bs-theme"], "dark");
        assert.equal(button.textContent, "Tema Claro");
        assert.equal(attributes["btn:aria-pressed"], "true");
    });

    it("toggles between light and dark on click and persists selection", () => {
        const { controller, attributes, store, listeners } = createThemeTestHarness();
        controller.initialize();

        listeners.click();
        assert.equal(attributes["data-bs-theme"], "dark");
        assert.equal(store.get("test_theme_key"), "dark");

        listeners.click();
        assert.equal(attributes["data-bs-theme"], "light");
        assert.equal(store.get("test_theme_key"), "light");
    });

    it("throws descriptive error when applying unsupported theme value", () => {
        const { controller } = createThemeTestHarness();

        assert.throws(
            () => controller.applyTheme("sepia"),
            /Invalid theme="sepia"; expected "light" or "dark"/
        );
    });
});
