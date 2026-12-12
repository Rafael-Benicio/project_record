const { createApp } = require("./app");
const { DEFAULT_HOST, DEFAULT_PORT } = require("./config/constants");
const { openBrowser } = require("./utils/browser.util");

const PORT = Number(process.env.PORT) || DEFAULT_PORT;
const HOST = process.env.HOST || DEFAULT_HOST;

/**
 * Decides whether the local browser should open on startup.
 * Defaults to local-only behavior: disabled in production unless explicitly enabled.
 * @returns {boolean} True when the browser should be opened.
 * @example if (shouldOpenBrowser()) openBrowser("http://localhost:3000");
 */
function shouldOpenBrowser() {
    if (process.env.OPEN_BROWSER === "true") return true;
    if (process.env.OPEN_BROWSER === "false") return false;
    return process.env.NODE_ENV !== "production";
}

if (require.main === module) {
    const app = createApp();
    app.listen(PORT, HOST, () => {
        const localUrl = `http://localhost:${PORT}`;
        console.log(`Server running at ${localUrl} (bound to ${HOST}:${PORT})`);
        if (shouldOpenBrowser()) openBrowser(localUrl);
    });
}

module.exports = { createApp, shouldOpenBrowser };
