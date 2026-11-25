const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const AudioRepository = require("../repositories/audio.repository");

describe("AudioRepository", () => {
    let tempDir;
    let repository;

    beforeEach(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "audio-repo-test-"));
        repository = new AudioRepository(tempDir);
    });

    afterEach(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    it("saves uploaded file under target filename", () => {
        const sourcePath = path.join(tempDir, "raw-upload.tmp");
        fs.writeFileSync(sourcePath, "audio-bytes");

        const savedPath = repository.saveAudioFile(sourcePath, "0.webm");

        assert.equal(repository.audioExists("0.webm"), true);
        assert.equal(fs.readFileSync(savedPath, "utf8"), "audio-bytes");
    });

    it("throws descriptive error when requesting stats for missing file", () => {
        assert.throws(
            () => repository.getFileStats("missing.webm"),
            /File not found.*missing\.webm.*expected existing file/
        );
    });

    it("returns webm files sorted numerically and ignores non-numeric names", () => {
        fs.writeFileSync(path.join(tempDir, "10.webm"), "ten");
        fs.writeFileSync(path.join(tempDir, "2.webm"), "two");
        fs.writeFileSync(path.join(tempDir, "invalid.webm"), "bad");

        const sorted = repository.getSortedWebmFiles();

        assert.deepEqual(
            sorted.map((entry) => entry.name),
            ["2.webm", "10.webm"]
        );
    });

    it("writes concat manifest and safely deletes listed files", () => {
        const fileA = path.join(tempDir, "0.webm");
        fs.writeFileSync(fileA, "data");
        const listPath = repository.writeConcatListFile("file '0.mp3'");

        repository.safeDeleteFiles([fileA, listPath, path.join(tempDir, "absent.webm")]);

        assert.equal(fs.existsSync(fileA), false);
        assert.equal(fs.existsSync(listPath), false);
    });
});
