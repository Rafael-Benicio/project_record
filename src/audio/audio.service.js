const path = require("path");
const {
    WEBM_EXTENSION,
    MP3_EXTENSION,
    DECIMAL_RADIX,
    INDEX_OFFSET_UNIT,
    MIN_BYTE_OFFSET,
    EMPTY_COUNT,
    RANGE_HEADER_PREFIX,
    RANGE_SEPARATOR,
    NUMERIC_INDEX_PATTERN
} = require("../config/constants");

/**
 * @typedef {object} UploadedAudioFile
 * @property {string} path - Temporary filesystem path created by upload middleware.
 */

/**
 * @typedef {object} AudioStreamDetails
 * @property {boolean} exists - Whether the requested audio exists.
 * @property {number} [fileSize] - Total file size in bytes.
 * @property {boolean} [isPartial] - Whether HTTP 206 partial content applies.
 * @property {number} [start] - Inclusive start byte offset.
 * @property {number} [end] - Inclusive end byte offset.
 * @property {number} [chunkSize] - Byte length of chunk.
 * @property {import("fs").ReadStream} [stream] - Readable file stream.
 */

/**
 * @typedef {object} AudioServiceConfig
 * @property {string} uploadsDir - Storage directory path.
 * @property {string} finalOutputFilename - Output filename for merged audio.
 */

/**
 * Handles business operations for audio recording processing.
 */
class AudioService {
    /**
     * Creates an AudioService instance with injected repository, ffmpeg adapter, and config.
     * @param {import("../repositories/audio.repository")} audioRepository - Repository instance.
     * @param {import("../adapters/ffmpeg.adapter")} ffmpegAdapter - FFmpeg adapter instance.
     * @param {AudioServiceConfig} serviceConfig - Service path configuration.
     * @example const service = new AudioService(repo, ffmpegAdapter, config);
     */
    constructor(audioRepository, ffmpegAdapter, serviceConfig) {
        if (!audioRepository || !ffmpegAdapter || !serviceConfig) {
            throw new Error(
                "Missing AudioService dependency; expected audioRepository, ffmpegAdapter, and serviceConfig"
            );
        }
        this.audioRepository = audioRepository;
        this.ffmpegAdapter = ffmpegAdapter;
        this.uploadsDir = serviceConfig.uploadsDir;
        this.finalOutputFilename = serviceConfig.finalOutputFilename;
    }

    /**
     * Validates that an index is a non-negative integer string to prevent path traversal.
     * @param {string|number} rawIndex - Raw index from client input.
     * @returns {string} Validated numeric index string.
     * @example const safeIndex = service.validateAudioIndex("0");
     */
    validateAudioIndex(rawIndex) {
        const normalized = String(rawIndex ?? "").trim();
        if (!NUMERIC_INDEX_PATTERN.test(normalized)) {
            throw new Error(`Invalid audio index "${rawIndex}"; expected non-negative integer`);
        }
        return normalized;
    }

    /**
     * Processes an uploaded audio file and stores it under its numeric index.
     * @param {UploadedAudioFile} uploadedFile - Uploaded file metadata.
     * @param {string|number} rawIndex - Paragraph index.
     * @returns {string} Saved filename.
     * @example service.saveAudio({ path: "/tmp/upload_1" }, 0);
     */
    saveAudio(uploadedFile, rawIndex) {
        if (!uploadedFile || !uploadedFile.path) {
            throw new Error(
                `Invalid uploaded file "${typeof uploadedFile}"; expected file object with path`
            );
        }
        const validIndex = this.validateAudioIndex(rawIndex);
        const targetFilename = `${validIndex}${WEBM_EXTENSION}`;
        this.audioRepository.saveAudioFile(uploadedFile.path, targetFilename);
        return targetFilename;
    }

    /**
     * Resolves stream metadata and readable stream for a recorded audio index.
     * @param {string} rawIndex - Paragraph index parameter.
     * @param {string} [rangeHeader] - Optional HTTP Range header.
     * @returns {AudioStreamDetails} Stream details and file stream.
     * @example const details = service.getAudioStreamDetails("0", "bytes=0-100");
     */
    getAudioStreamDetails(rawIndex, rangeHeader) {
        const validIndex = this.validateAudioIndex(rawIndex);
        const filename = `${validIndex}${WEBM_EXTENSION}`;
        if (!this.audioRepository.audioExists(filename)) {
            return { exists: false };
        }
        const stats = this.audioRepository.getFileStats(filename);
        return this.buildRangeStreamDetails(filename, stats.size, rangeHeader);
    }

    /**
     * Builds full or byte-range stream metadata for a file.
     * @param {string} filename - Target filename.
     * @param {number} fileSize - Total file size in bytes.
     * @param {string} [rangeHeader] - Optional Range header value.
     * @returns {AudioStreamDetails} Calculated stream metadata.
     * @example service.buildRangeStreamDetails("0.webm", 1024, "bytes=0-511");
     */
    buildRangeStreamDetails(filename, fileSize, rangeHeader) {
        if (!rangeHeader) {
            const stream = this.audioRepository.createReadStream(filename);
            return { exists: true, fileSize, isPartial: false, stream };
        }
        const { start, end } = this.parseByteRange(rangeHeader, fileSize);
        const chunkSize = end - start + INDEX_OFFSET_UNIT;
        const stream = this.audioRepository.createReadStream(filename, { start, end });
        return { exists: true, fileSize, isPartial: true, start, end, chunkSize, stream };
    }

    /**
     * Parses and validates an HTTP byte range header against file size.
     * @param {string} rangeHeader - HTTP Range header string.
     * @param {number} fileSize - Total file size in bytes.
     * @returns {{start: number, end: number}} Validated inclusive byte offsets.
     * @example const range = service.parseByteRange("bytes=0-99", 500);
     */
    parseByteRange(rangeHeader, fileSize) {
        const cleanRange = rangeHeader.replace(RANGE_HEADER_PREFIX, "");
        const [rawStart, rawEnd] = cleanRange.split(RANGE_SEPARATOR);
        const start = parseInt(rawStart, DECIMAL_RADIX);
        const defaultEnd = fileSize > EMPTY_COUNT ? fileSize - INDEX_OFFSET_UNIT : EMPTY_COUNT;
        const end = rawEnd ? parseInt(rawEnd, DECIMAL_RADIX) : defaultEnd;
        const isInvalid =
            Number.isNaN(start) ||
            Number.isNaN(end) ||
            start < MIN_BYTE_OFFSET ||
            end >= fileSize ||
            start > end;
        if (isInvalid) {
            throw new Error(
                `Invalid Range "${rangeHeader}" for size=${fileSize}; expected valid byte range`
            );
        }
        return { start, end };
    }

    /**
     * Converts a single WebM file to MP3 using the ffmpeg adapter.
     * @param {string} webmPath - Source WebM file path.
     * @returns {Promise<string>} Created MP3 file path.
     * @example await service.convertToMp3("/tmp/0.webm");
     */
    convertToMp3(webmPath) {
        const mp3Path = webmPath.replace(WEBM_EXTENSION, MP3_EXTENSION);
        return this.ffmpegAdapter.convertWebmToMp3(webmPath, mp3Path);
    }

    /**
     * Converts and merges all recorded WebM files into one MP3 output file.
     * @returns {Promise<{outputPath: string, cleanup: () => void}>} Output path and cleanup handler.
     * @example const { outputPath, cleanup } = await service.mergeAudioFiles();
     */
    async mergeAudioFiles() {
        const files = this.audioRepository.getSortedWebmFiles();
        if (files.length === EMPTY_COUNT) {
            throw new Error("No WebM files found to merge (count=0); expected at least 1 audio file");
        }
        const mp3Files = await Promise.all(files.map((file) => this.convertToMp3(file.path)));
        const listContent = mp3Files.map((file) => `file '${file}'`).join("\n");
        const listPath = this.audioRepository.writeConcatListFile(listContent);
        const outputPath = path.join(this.uploadsDir, this.finalOutputFilename);
        await this.ffmpegAdapter.concatenateMp3Files(listPath, outputPath);
        const cleanupPaths = [...files.map((file) => file.path), ...mp3Files, listPath, outputPath];
        return { outputPath, cleanup: () => this.audioRepository.safeDeleteFiles(cleanupPaths) };
    }
}

module.exports = AudioService;
