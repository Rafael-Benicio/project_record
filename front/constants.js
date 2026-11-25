/**
 * Backend API configuration base URL.
 * @type {string}
 */
const BACK_URL = "http://localhost:3000";

/**
 * Output filename for merged audio download.
 * @type {string}
 */
const DOWNLOAD_FILENAME = "final_audio.mp3";

/**
 * Audio recording MIME type.
 * @type {string}
 */
const AUDIO_RECORDING_MIME = "audio/wav";

/**
 * HTTP 200 OK status code.
 * @type {number}
 */
const HTTP_STATUS_OK = 200;

/**
 * Base-10 radix for integer parsing.
 * @type {number}
 */
const DECIMAL_RADIX = 10;

/**
 * Delimiter used inside card DOM element IDs.
 * @type {string}
 */
const CARD_ID_DELIMITER = "-";

/**
 * Segment offset containing the numeric index inside card element IDs.
 * @type {number}
 */
const CARD_INDEX_SEGMENT = 1;

/**
 * Markdown heading prefix character.
 * @type {string}
 */
const HEADING_PREFIX = "#";

/**
 * Minimum HTML heading level.
 * @type {number}
 */
const MIN_HEADING_LEVEL = 1;

/**
 * Maximum HTML heading level.
 * @type {number}
 */
const MAX_HEADING_LEVEL = 6;

/**
 * Display label for checked paragraph cards.
 * @type {string}
 */
const STATUS_LABEL_OK = "OK";

/**
 * Display label for unchecked paragraph cards.
 * @type {string}
 */
const STATUS_LABEL_NO = "NO";

/**
 * Button label for starting audio capture.
 * @type {string}
 */
const BUTTON_TEXT_RECORD = "Gravar";

/**
 * Button label for stopping audio capture.
 * @type {string}
 */
const BUTTON_TEXT_STOP = "Parar";
