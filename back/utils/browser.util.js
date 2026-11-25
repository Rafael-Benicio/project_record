const { exec } = require("child_process");

/**
 * Resolves the platform-specific shell command to open a URL.
 * @returns {string} Executable shell command for the current platform.
 * @example const command = getPlatformOpenCommand();
 */
function getPlatformOpenCommand() {
    if (process.platform === "win32") {
        return 'start ""';
    }
    if (process.platform === "darwin") {
        return "open";
    }
    return "xdg-open";
}

/**
 * Automatically opens the specified URL in the system's default web browser.
 * @param {string} url - Target URL to open in the browser.
 * @example openBrowser("http://localhost:3000");
 */
function openBrowser(url) {
    if (!url || typeof url !== "string") {
        throw new Error(`Invalid url="${url}"; expected non-empty URL string`);
    }
    const command = getPlatformOpenCommand();
    exec(`${command} "${url}"`, (error) => {
        if (error) {
            console.error(`Failed to open browser for "${url}":`, error.message);
        }
    });
}

module.exports = { openBrowser, getPlatformOpenCommand };
