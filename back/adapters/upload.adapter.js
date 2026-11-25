const multer = require("multer");

/**
 * Creates an Express middleware for single audio file uploads using multer.
 * @param {string} uploadsDir - Destination directory for uploaded files.
 * @param {number} maxFieldSizeBytes - Maximum allowed field size in bytes.
 * @param {string} fieldName - Form field name carrying the audio file.
 * @returns {import("express").RequestHandler} Configured upload middleware.
 * @example const uploadMiddleware = createAudioUploadMiddleware("/tmp/uploads", 1048576, "audio");
 */
function createAudioUploadMiddleware(uploadsDir, maxFieldSizeBytes, fieldName) {
    if (!uploadsDir || !fieldName) {
        throw new Error(
            `Invalid upload config (dir="${uploadsDir}", field="${fieldName}"); expected non-empty values`
        );
    }
    const storage = multer.diskStorage({
        destination: (_req, _file, callback) => callback(null, uploadsDir),
        filename: (_req, file, callback) => callback(null, `${Date.now()}-${file.originalname}`)
    });
    const uploader = multer({
        storage,
        limits: { fieldSize: maxFieldSizeBytes }
    });
    return uploader.single(fieldName);
}

module.exports = { createAudioUploadMiddleware };
