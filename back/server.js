const express = require("express");
const cors = require("cors");
const { DEFAULT_PORT, FRONTEND_DIR } = require("./constants");
const audioRoutes = require("./routes/audio.routes");
const { openBrowser } = require("./utils/browser.util");

/**
 * Creates and configures the Express application instance.
 * @returns {import("express").Express} Configured Express app.
 * @example const app = createApp();
 */
function createApp() {
    const app = express();
    app.use(cors({
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"]
    }));
    app.use(express.json());
    app.use(express.static(FRONTEND_DIR));
    app.use("/", audioRoutes);
    return app;
}

if (require.main === module) {
    const app = createApp();
    app.listen(DEFAULT_PORT, () => {
        const serverUrl = `http://localhost:${DEFAULT_PORT}`;
        console.log(`Server running at ${serverUrl}`);
        openBrowser(serverUrl);
    });
}

module.exports = { createApp };
