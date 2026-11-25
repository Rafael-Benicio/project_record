const express = require("express");
const {
    UPLOADS_DIR,
    FINAL_OUTPUT_FILENAME,
    MAX_UPLOAD_FIELD_SIZE_BYTES,
    AUDIO_UPLOAD_FIELD
} = require("../constants");
const { createAudioUploadMiddleware } = require("../adapters/upload.adapter");
const FfmpegAdapter = require("../adapters/ffmpeg.adapter");
const AudioRepository = require("../repositories/audio.repository");
const AudioService = require("../services/audio.service");
const AudioController = require("../controllers/audio.controller");

/**
 * Composes audio dependencies and returns a configured Express router.
 * @returns {import("express").Router} Configured audio router.
 * @example app.use("/", createAudioRouter());
 */
function createAudioRouter() {
    const router = express.Router();
    const uploadMiddleware = createAudioUploadMiddleware(
        UPLOADS_DIR,
        MAX_UPLOAD_FIELD_SIZE_BYTES,
        AUDIO_UPLOAD_FIELD
    );
    const audioRepository = new AudioRepository(UPLOADS_DIR);
    const ffmpegAdapter = new FfmpegAdapter();
    const audioService = new AudioService(audioRepository, ffmpegAdapter, {
        uploadsDir: UPLOADS_DIR,
        finalOutputFilename: FINAL_OUTPUT_FILENAME
    });
    const audioController = new AudioController(audioService);

    router.post("/upload", uploadMiddleware, (req, res) => audioController.uploadAudio(req, res));
    router.get("/audio/:index", (req, res) => audioController.getAudio(req, res));
    router.post("/merge", (req, res) => audioController.mergeAudios(req, res));
    return router;
}

module.exports = createAudioRouter();
module.exports.createAudioRouter = createAudioRouter;
