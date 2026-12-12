/**
 * @typedef {object} ThemeConfig
 * @property {string} storageKey - Web storage key for theme preference.
 * @property {string} attributeName - HTML root attribute name for Bootstrap theme.
 * @property {string} lightValue - Attribute value representing light theme.
 * @property {string} darkValue - Attribute value representing dark theme.
 * @property {string} lightButtonLabel - Label shown when dark mode is active.
 * @property {string} darkButtonLabel - Label shown when light mode is active.
 */

/**
 * Manages light/dark theme toggling and persistence via a floating toggle button.
 */
class ThemeController {
    /**
     * Initializes the theme controller with storage, root element, button, and config.
     * @param {{getItem: (k: string) => string|null, setItem: (k: string, v: string) => void}} storageAdapter - Storage backend.
     * @param {HTMLElement} rootElement - Document root element receiving theme attribute.
     * @param {HTMLButtonElement} toggleButton - Floating theme toggle button.
     * @param {ThemeConfig} themeConfig - Theme labels and attribute configuration.
     * @example const theme = new ThemeController(localStorage, document.documentElement, btn, config);
     */
    constructor(storageAdapter, rootElement, toggleButton, themeConfig) {
        if (!storageAdapter || !rootElement || !toggleButton || !themeConfig) {
            throw new Error(
                "Missing ThemeController dependencies; expected storageAdapter, rootElement, toggleButton, and themeConfig"
            );
        }
        this.storageAdapter = storageAdapter;
        this.rootElement = rootElement;
        this.toggleButton = toggleButton;
        this.themeConfig = themeConfig;
        this.currentTheme = themeConfig.lightValue;
    }

    /**
     * Applies persisted theme preference and binds click listener on toggle button.
     * @example themeController.initialize();
     */
    initialize() {
        const initialTheme = this.resolveInitialTheme();
        this.applyTheme(initialTheme);
        this.toggleButton.addEventListener("click", () => this.toggleTheme());
    }

    /**
     * Reads saved theme preference from storage or defaults to light theme.
     * @returns {string} Resolved theme identifier.
     * @example const theme = themeController.resolveInitialTheme();
     */
    resolveInitialTheme() {
        try {
            const saved = this.storageAdapter.getItem(this.themeConfig.storageKey);
            return saved === this.themeConfig.darkValue
                ? this.themeConfig.darkValue
                : this.themeConfig.lightValue;
        } catch (error) {
            console.error(`Failed to read theme key="${this.themeConfig.storageKey}":`, error);
            return this.themeConfig.lightValue;
        }
    }

    /**
     * Toggles between light and dark themes.
     * @returns {string} Newly applied theme identifier.
     * @example themeController.toggleTheme();
     */
    toggleTheme() {
        const isDark = this.currentTheme === this.themeConfig.darkValue;
        const nextTheme = isDark ? this.themeConfig.lightValue : this.themeConfig.darkValue;
        this.applyTheme(nextTheme);
        return nextTheme;
    }

    /**
     * Applies the specified theme to the root element, button UI, and storage.
     * @param {string} themeName - Target theme value ("light" or "dark").
     * @example themeController.applyTheme("dark");
     */
    applyTheme(themeName) {
        const { lightValue, darkValue, attributeName } = this.themeConfig;
        if (themeName !== lightValue && themeName !== darkValue) {
            throw new Error(`Invalid theme="${themeName}"; expected "${lightValue}" or "${darkValue}"`);
        }
        this.currentTheme = themeName;
        this.rootElement.setAttribute(attributeName, themeName);
        this.updateToggleButton(themeName === darkValue);
        this.persistTheme(themeName);
    }

    /**
     * Updates the floating toggle button label and accessibility state.
     * @param {boolean} isDark - Whether dark theme is currently active.
     * @example themeController.updateToggleButton(true);
     */
    updateToggleButton(isDark) {
        this.toggleButton.textContent = isDark
            ? this.themeConfig.lightButtonLabel
            : this.themeConfig.darkButtonLabel;
        this.toggleButton.setAttribute("aria-pressed", String(isDark));
    }

    /**
     * Persists the selected theme to storage safely.
     * @param {string} themeName - Theme identifier to store.
     * @example themeController.persistTheme("dark");
     */
    persistTheme(themeName) {
        try {
            this.storageAdapter.setItem(this.themeConfig.storageKey, themeName);
        } catch (error) {
            console.error(`Failed to save theme key="${this.themeConfig.storageKey}":`, error);
        }
    }
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { ThemeController };
}
