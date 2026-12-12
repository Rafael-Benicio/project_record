const path = require("path");

const PROJECT_ROOT_DIR = path.join(__dirname, "..", "..");
const DEFAULT_PORT = 3000;
const DEFAULT_HOST = "0.0.0.0";
const API_PREFIX = "/api";
const PUBLIC_DIR = path.join(PROJECT_ROOT_DIR, "public");
const KILOBYTE_BYTES = 1024;
const MEGABYTE_BYTES = KILOBYTE_BYTES * KILOBYTE_BYTES;
const MAX_UPLOAD_MEGABYTES = 25;
const MAX_UPLOAD_FIELD_SIZE_BYTES = MAX_UPLOAD_MEGABYTES * MEGABYTE_BYTES;
const MIME_TYPE_WEBM = "audio/webm";
const UPLOADS_DIR = process.env.UPLOADS_DIR
    ? path.resolve(PROJECT_ROOT_DIR, process.env.UPLOADS_DIR)
    : path.join(PROJECT_ROOT_DIR, "uploads");
const TLS_KEY_PATH = process.env.TLS_KEY_PATH
    ? path.resolve(PROJECT_ROOT_DIR, process.env.TLS_KEY_PATH)
    : "";
const TLS_CERT_PATH = process.env.TLS_CERT_PATH
    ? path.resolve(PROJECT_ROOT_DIR, process.env.TLS_CERT_PATH)
    : "";
const FINAL_OUTPUT_FILENAME = "final_output.mp3";
const FINAL_DOWNLOAD_FILENAME = "final_audio.mp3";
const FILE_LIST_FILENAME = "file-list.txt";
const WEBM_EXTENSION = ".webm";
const MP3_EXTENSION = ".mp3";
const AUDIO_UPLOAD_FIELD = "audio";
const DECIMAL_RADIX = 10;
const INDEX_OFFSET_UNIT = 1;
const MIN_BYTE_OFFSET = 0;
const EMPTY_COUNT = 0;
const RANGE_HEADER_PREFIX = "bytes=";
const RANGE_SEPARATOR = "-";
const NUMERIC_INDEX_PATTERN = /^\d+$/;

const HTTP_STATUS = Object.freeze({
    OK: 200,
    PARTIAL_CONTENT: 206,
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500
});

module.exports = {
    PROJECT_ROOT_DIR,
    DEFAULT_PORT,
    DEFAULT_HOST,
    API_PREFIX,
    PUBLIC_DIR,
    MAX_UPLOAD_FIELD_SIZE_BYTES,
    MIME_TYPE_WEBM,
    UPLOADS_DIR,
    TLS_KEY_PATH,
    TLS_CERT_PATH,
    FINAL_OUTPUT_FILENAME,
    FINAL_DOWNLOAD_FILENAME,
    FILE_LIST_FILENAME,
    WEBM_EXTENSION,
    MP3_EXTENSION,
    AUDIO_UPLOAD_FIELD,
    DECIMAL_RADIX,
    INDEX_OFFSET_UNIT,
    MIN_BYTE_OFFSET,
    EMPTY_COUNT,
    RANGE_HEADER_PREFIX,
    RANGE_SEPARATOR,
    NUMERIC_INDEX_PATTERN,
    HTTP_STATUS
};
