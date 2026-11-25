const ffmpeg = require("fluent-ffmpeg");

/**
 * Thin project-owned wrapper around fluent-ffmpeg operations.
 */
class FfmpegAdapter {
    /**
     * Converts a WebM audio file to MP3 format.
     * @param {string} sourcePath - Input WebM file path.
     * @param {string} destinationPath - Output MP3 file path.
     * @returns {Promise<string>} Created MP3 file path.
     * @example await adapter.convertWebmToMp3("/tmp/0.webm", "/tmp/0.mp3");
     */
    convertWebmToMp3(sourcePath, destinationPath) {
        if (!sourcePath || !destinationPath) {
            throw new Error(
                `Invalid paths (source="${sourcePath}", dest="${destinationPath}"); expected non-empty paths`
            );
        }
        return new Promise((resolve, reject) => {
            ffmpeg(sourcePath)
                .output(destinationPath)
                .on("end", () => resolve(destinationPath))
                .on("error", (error) => reject(error))
                .run();
        });
    }

    /**
     * Concatenates multiple audio files listed in a manifest file.
     * @param {string} listFilePath - Path to ffmpeg concat list file.
     * @param {string} outputPath - Path for merged output file.
     * @returns {Promise<void>}
     * @example await adapter.concatenateMp3Files("/tmp/list.txt", "/tmp/out.mp3");
     */
    concatenateMp3Files(listFilePath, outputPath) {
        if (!listFilePath || !outputPath) {
            throw new Error(
                `Invalid concat paths (list="${listFilePath}", output="${outputPath}"); expected non-empty paths`
            );
        }
        return new Promise((resolve, reject) => {
            ffmpeg()
                .input(listFilePath)
                .inputOptions(["-f concat", "-safe 0"])
                .output(outputPath)
                .on("end", () => resolve())
                .on("error", (error) => reject(error))
                .run();
        });
    }
}

module.exports = FfmpegAdapter;
