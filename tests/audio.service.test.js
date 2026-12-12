const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("stream");
const AudioService = require("../src/audio/audio.service");

const TEST_SERVICE_CONFIG = {
    uploadsDir: "/tmp/test-uploads",
    finalOutputFilename: "final_output.mp3"
};

/**
 * Creates an AudioService with stubbed dependencies for unit testing.
 * @param {object} [repoOverrides] - Repository method overrides.
 * @param {object} [ffmpegOverrides] - FFmpeg adapter overrides.
 * @returns {AudioService} Configured AudioService under test.
 */
function createServiceWithStubs(repoOverrides = {}, ffmpegOverrides = {}) {
    const repoStub = {
        saveAudioFile: () => "/tmp/test-uploads/0.webm",
        audioExists: () => true,
        getFileStats: () => ({ size: 100 }),
        createReadStream: () => Readable.from(["chunk"]),
        getSortedWebmFiles: () => [],
        writeConcatListFile: () => "/tmp/test-uploads/file-list.txt",
        safeDeleteFiles: () => {},
        ...repoOverrides
    };
    const ffmpegStub = {
        convertWebmToMp3: async (_src, dest) => dest,
        concatenateMp3Files: async () => {},
        ...ffmpegOverrides
    };
    return new AudioService(repoStub, ffmpegStub, TEST_SERVICE_CONFIG);
}

describe("AudioService", () => {
    it("rejects path traversal and non-numeric indices", () => {
        const service = createServiceWithStubs();
        assert.throws(() => service.validateAudioIndex("../evil"), /Invalid audio index/);
        assert.throws(() => service.validateAudioIndex(""), /Invalid audio index/);
        assert.equal(service.validateAudioIndex(12), "12");
    });

    it("saves valid uploaded audio under numeric webm filename", () => {
        let capturedTarget = "";
        const service = createServiceWithStubs({
            saveAudioFile: (_src, target) => {
                capturedTarget = target;
            }
        });

        const filename = service.saveAudio({ path: "/tmp/upload" }, "3");

        assert.equal(filename, "3.webm");
        assert.equal(capturedTarget, "3.webm");
    });

    it("calculates byte range stream details and rejects invalid ranges", () => {
        const service = createServiceWithStubs();
        const partial = service.getAudioStreamDetails("0", "bytes=10-19");

        assert.equal(partial.exists, true);
        assert.equal(partial.isPartial, true);
        assert.equal(partial.chunkSize, 10);
        assert.throws(() => service.getAudioStreamDetails("0", "bytes=50-10"), /Invalid Range/);
        assert.throws(() => service.getAudioStreamDetails("0", "bytes=0-200"), /Invalid Range/);
    });

    it("merges webm files in order and cleans all artifacts", async () => {
        let deletedPaths = [];
        const service = createServiceWithStubs({
            getSortedWebmFiles: () => [
                { name: "0.webm", path: "/tmp/test-uploads/0.webm", number: 0 },
                { name: "1.webm", path: "/tmp/test-uploads/1.webm", number: 1 }
            ],
            safeDeleteFiles: (paths) => {
                deletedPaths = paths;
            }
        });

        const { outputPath, cleanup } = await service.mergeAudioFiles();
        cleanup();

        assert.equal(outputPath, "/tmp/test-uploads/final_output.mp3");
        assert.equal(deletedPaths.length, 6);
    });
});
