const { FINAL_DOWNLOAD_FILENAME, MIME_TYPE_WEBM, HTTP_STATUS } = require("../config/constants");

/**
 * Express Controller handling audio HTTP endpoints.
 */
class AudioController {
    /**
     * Initializes controller with an injected AudioService instance.
     * @param {import("../services/audio.service")} audioService - Audio service instance.
     * @example const controller = new AudioController(audioService);
     */
    constructor(audioService) {
        if (!audioService) {
            throw new Error("Missing audioService dependency; expected AudioService instance");
        }
        this.audioService = audioService;
    }

    /**
     * Handles single audio upload requests.
     * @param {import("express").Request} req - Express request object.
     * @param {import("express").Response} res - Express response object.
     * @returns {import("express").Response} JSON status response.
     * @example controller.uploadAudio(req, res);
     */
    uploadAudio(req, res) {
        if (!req.file) {
            return res
                .status(HTTP_STATUS.BAD_REQUEST)
                .json({ error: `Invalid file="${req.file}"; expected multipart audio upload` });
        }
        try {
            const filename = this.audioService.saveAudio(req.file, req.body.index);
            return res.status(HTTP_STATUS.OK).json({ message: "Upload successful", filename });
        } catch (error) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({ error: error.message });
        }
    }

    /**
     * Streams recorded audio for the requested paragraph index.
     * @param {import("express").Request} req - Express request object.
     * @param {import("express").Response} res - Express response object.
     * @returns {import("express").Response|void} Streamed audio or error response.
     * @example controller.getAudio(req, res);
     */
    getAudio(req, res) {
        try {
            const streamDetails = this.audioService.getAudioStreamDetails(
                req.params.index,
                req.headers.range
            );
            if (!streamDetails.exists) {
                return res.status(HTTP_STATUS.NOT_FOUND).send(
                    `Audio not found for index="${req.params.index}"; expected existing recording`
                );
            }
            return streamDetails.isPartial
                ? this.sendPartialContent(res, streamDetails)
                : this.sendFullContent(res, streamDetails);
        } catch (error) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({ error: error.message });
        }
    }

    /**
     * Sends HTTP 206 Partial Content stream response.
     * @param {import("express").Response} res - Express response object.
     * @param {import("../services/audio.service").AudioStreamDetails} streamDetails - Range details.
     * @example controller.sendPartialContent(res, streamDetails);
     */
    sendPartialContent(res, streamDetails) {
        res.writeHead(HTTP_STATUS.PARTIAL_CONTENT, {
            "Content-Range": `bytes ${streamDetails.start}-${streamDetails.end}/${streamDetails.fileSize}`,
            "Accept-Ranges": "bytes",
            "Content-Length": streamDetails.chunkSize,
            "Content-Type": MIME_TYPE_WEBM
        });
        streamDetails.stream.pipe(res);
    }

    /**
     * Sends HTTP 200 Full Content stream response.
     * @param {import("express").Response} res - Express response object.
     * @param {import("../services/audio.service").AudioStreamDetails} streamDetails - Stream details.
     * @example controller.sendFullContent(res, streamDetails);
     */
    sendFullContent(res, streamDetails) {
        res.writeHead(HTTP_STATUS.OK, {
            "Content-Length": streamDetails.fileSize,
            "Content-Type": MIME_TYPE_WEBM
        });
        streamDetails.stream.pipe(res);
    }

    /**
     * Merges all recorded audio segments and sends the MP3 file for download.
     * @param {import("express").Request} _req - Express request object.
     * @param {import("express").Response} res - Express response object.
     * @returns {Promise<import("express").Response|void>} Download stream or error JSON.
     * @example await controller.mergeAudios(req, res);
     */
    async mergeAudios(_req, res) {
        try {
            const { outputPath, cleanup } = await this.audioService.mergeAudioFiles();
            res.download(outputPath, FINAL_DOWNLOAD_FILENAME, () => cleanup());
        } catch (error) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ error: error.message });
        }
    }
}

module.exports = AudioController;
