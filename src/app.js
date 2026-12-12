const express = require("express");
const { API_PREFIX, PUBLIC_DIR } = require("./config/constants");
const audioRoutes = require("./audio/audio.routes");

/**
 * Creates and configures the Express application for the monolith.
 * Serves the HTTP API under /api and the static frontend (including the
 * vendored Bootstrap assets) from public/.
 * @returns {import("express").Express} Configured Express app.
 * @example const app = createApp(); app.listen(3000);
 */
function createApp() {
    const app = express();
    app.use(express.json());
    app.use(API_PREFIX, audioRoutes);
    app.use(express.static(PUBLIC_DIR));
    return app;
}

module.exports = { createApp };
