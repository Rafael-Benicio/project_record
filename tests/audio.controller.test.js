const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("stream");
const AudioController = require("../src/audio/audio.controller");
const { HTTP_STATUS } = require("../src/config/constants");

/**
 * Creates a lightweight Express response mock for controller assertions.
 * @returns {object} Mock response capturing status, payload, and headers.
 */
function createMockResponse() {
    const response = {
        statusCode: HTTP_STATUS.OK,
        body: null,
        headers: {},
        downloadArgs: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
        send(payload) {
            this.body = payload;
            return this;
        },
        writeHead(code, headers) {
            this.statusCode = code;
            this.headers = headers;
        },
        download(filePath, filename, callback) {
            this.downloadArgs = { filePath, filename };
            callback();
        }
    };
    return response;
}

describe("AudioController", () => {
    it("returns 400 when upload request has no file", () => {
        const controller = new AudioController({ saveAudio: () => "0.webm" });
        const res = createMockResponse();

        controller.uploadAudio({ body: { index: "0" } }, res);

        assert.equal(res.statusCode, HTTP_STATUS.BAD_REQUEST);
        assert.match(res.body.error, /expected multipart audio upload/);
    });

    it("returns 404 when requested audio index does not exist", () => {
        const controller = new AudioController({
            getAudioStreamDetails: () => ({ exists: false })
        });
        const res = createMockResponse();

        controller.getAudio({ params: { index: "9" }, headers: {} }, res);

        assert.equal(res.statusCode, HTTP_STATUS.NOT_FOUND);
    });

    it("streams partial content with HTTP 206 when range is provided", () => {
        const fakeStream = { pipe: () => {} };
        const controller = new AudioController({
            getAudioStreamDetails: () => ({
                exists: true,
                isPartial: true,
                start: 0,
                end: 4,
                fileSize: 10,
                chunkSize: 5,
                stream: fakeStream
            })
        });
        const res = createMockResponse();

        controller.getAudio({ params: { index: "0" }, headers: { range: "bytes=0-4" } }, res);

        assert.equal(res.statusCode, HTTP_STATUS.PARTIAL_CONTENT);
        assert.equal(res.headers["Content-Range"], "bytes 0-4/10");
    });

    it("triggers download and runs cleanup on mergeAudios", async () => {
        let cleanedUp = false;
        const controller = new AudioController({
            mergeAudioFiles: async () => ({
                outputPath: "/tmp/final_output.mp3",
                cleanup: () => {
                    cleanedUp = true;
                }
            })
        });
        const res = createMockResponse();

        await controller.mergeAudios({}, res);

        assert.equal(res.downloadArgs.filename, "final_audio.mp3");
        assert.equal(cleanedUp, true);
    });
});
