const fs = require("fs");
const path = require("path");
const {
    UPLOADS_DIR,
    FILE_LIST_FILENAME,
    WEBM_EXTENSION,
    DECIMAL_RADIX
} = require("../config/constants");

/**
 * @typedef {object} IndexedAudioFile
 * @property {string} name - File name including extension.
 * @property {string} path - Absolute file path.
 * @property {number} number - Parsed numeric paragraph index.
 */

/**
 * Handles physical filesystem access for audio recordings.
 */
class AudioRepository {
    /**
     * Initializes repository and ensures the upload directory exists.
     * @param {string} [uploadsDir=UPLOADS_DIR] - Root directory for audio storage.
     * @example const repo = new AudioRepository();
     */
    constructor(uploadsDir = UPLOADS_DIR) {
        if (!uploadsDir || typeof uploadsDir !== "string") {
            throw new Error(`Invalid uploadsDir "${uploadsDir}"; expected non-empty path string`);
        }
        this.uploadsDir = uploadsDir;
        if (!fs.existsSync(this.uploadsDir)) {
            fs.mkdirSync(this.uploadsDir, { recursive: true });
        }
    }

    /**
     * Renames a temporary uploaded file to its target filename in storage.
     * @param {string} tempPath - Absolute path of uploaded temporary file.
     * @param {string} targetFilename - Destination filename.
     * @returns {string} Path of saved file.
     * @example repo.saveAudioFile("/tmp/123", "0.webm");
     */
    saveAudioFile(tempPath, targetFilename) {
        if (!tempPath || !targetFilename) {
            throw new Error(
                `Invalid save arguments (temp="${tempPath}", target="${targetFilename}"); expected non-empty paths`
            );
        }
        const destination = path.join(this.uploadsDir, targetFilename);
        fs.renameSync(tempPath, destination);
        return destination;
    }

    /**
     * Checks if an audio file exists in storage.
     * @param {string} filename - Target filename.
     * @returns {boolean} True if file exists.
     * @example repo.audioExists("0.webm");
     */
    audioExists(filename) {
        const filePath = path.join(this.uploadsDir, filename);
        return fs.existsSync(filePath);
    }

    /**
     * Gets file status metadata for an existing audio file.
     * @param {string} filename - Target filename.
     * @returns {fs.Stats} File stats object.
     * @example const stats = repo.getFileStats("0.webm");
     */
    getFileStats(filename) {
        const filePath = path.join(this.uploadsDir, filename);
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found at "${filePath}"; expected existing file`);
        }
        return fs.statSync(filePath);
    }

    /**
     * Creates a read stream for the specified audio file.
     * @param {string} filename - Target filename.
     * @param {fs.ReadStreamOptions} [streamOptions] - Optional byte range options.
     * @returns {fs.ReadStream} Readable file stream.
     * @example repo.createReadStream("0.webm", { start: 0, end: 100 });
     */
    createReadStream(filename, streamOptions) {
        const filePath = path.join(this.uploadsDir, filename);
        return fs.createReadStream(filePath, streamOptions);
    }

    /**
     * Retrieves all indexed .webm files sorted numerically in ascending order.
     * @returns {IndexedAudioFile[]} Sorted file metadata list.
     * @example const list = repo.getSortedWebmFiles();
     */
    getSortedWebmFiles() {
        const files = fs.readdirSync(this.uploadsDir);
        return files
            .filter((file) => file.endsWith(WEBM_EXTENSION))
            .map((file) => ({
                name: file,
                path: path.join(this.uploadsDir, file),
                number: parseInt(file.replace(WEBM_EXTENSION, ""), DECIMAL_RADIX)
            }))
            .filter((entry) => !Number.isNaN(entry.number))
            .sort((a, b) => a.number - b.number);
    }

    /**
     * Writes the concat manifest file consumed by ffmpeg.
     * @param {string} content - Newline-delimited ffmpeg concat entries.
     * @returns {string} Absolute path to concat manifest file.
     * @example repo.writeConcatListFile("file '0.mp3'");
     */
    writeConcatListFile(content) {
        const listPath = path.join(this.uploadsDir, FILE_LIST_FILENAME);
        fs.writeFileSync(listPath, content);
        return listPath;
    }

    /**
     * Deletes each existing file from the provided path list.
     * @param {string[]} filePaths - Array of file paths to remove.
     * @example repo.safeDeleteFiles(["/tmp/0.webm"]);
     */
    safeDeleteFiles(filePaths) {
        filePaths.forEach((filePath) => {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });
    }
}

module.exports = AudioRepository;
