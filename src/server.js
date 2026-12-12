const fs = require("fs");
const http = require("http");
const https = require("https");
const { createApp } = require("./app");
const { DEFAULT_HOST, DEFAULT_PORT, TLS_KEY_PATH, TLS_CERT_PATH } = require("./config/constants");
const { openBrowser } = require("./utils/browser.util");

const PORT = Number(process.env.PORT) || DEFAULT_PORT;
const HOST = process.env.HOST || DEFAULT_HOST;
const TLS_ENABLED = Boolean(TLS_KEY_PATH && TLS_CERT_PATH);

/**
 * Creates an HTTP or HTTPS server depending on TLS environment configuration.
 * @param {import("express").Express} app - Configured Express app.
 * @returns {import("http").Server} HTTP or HTTPS server instance.
 * @example const server = createProtocolServer(app); server.listen(3000);
 */
function createProtocolServer(app) {
    if (!TLS_ENABLED) {
        return http.createServer(app);
    }
    return https.createServer(
        { key: fs.readFileSync(TLS_KEY_PATH), cert: fs.readFileSync(TLS_CERT_PATH) },
        app
    );
}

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
    const server = createProtocolServer(app);
    server.listen(PORT, HOST, () => {
        const protocol = TLS_ENABLED ? "https" : "http";
        const localUrl = `${protocol}://localhost:${PORT}`;
        console.log(`Server running at ${localUrl} (bound to ${HOST}:${PORT})`);
        if (shouldOpenBrowser()) openBrowser(localUrl);
    });
}

module.exports = { createApp, createProtocolServer, shouldOpenBrowser };
