/**
 * Same-origin API base path served by the monolith Express process.
 * @type {string}
 */
const API_BASE_PATH = "/api";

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

/**
 * LocalStorage key for persisting recently opened text files.
 * @type {string}
 */
const RECENT_FILES_STORAGE_KEY = "project_record_recent_files";

/**
 * Maximum number of recent files retained in localStorage.
 * @type {number}
 */
const MAX_RECENT_FILES = 5;

/**
 * Accepted file extensions for text and markdown scripts.
 * @type {readonly string[]}
 */
const ACCEPTED_TEXT_EXTENSIONS = Object.freeze([".txt", ".md"]);

/**
 * CSS class applied to the drop zone while dragging files over the page.
 * @type {string}
 */
const DROP_ZONE_ACTIVE_CLASS = "drop-zone--active";

/**
 * Placeholder message shown when no recent files have been opened yet.
 * @type {string}
 */
const EMPTY_RECENT_FILES_TEXT = "Nenhum arquivo recente";

/**
 * Zero-based index for accessing the first item in a FileList.
 * @type {number}
 */
const FIRST_FILE_INDEX = 0;

/**
 * Initial and reset value for nested dragenter/dragleave counter.
 * @type {number}
 */
const INITIAL_DRAG_DEPTH = 0;

/**
 * CSS class applied to hide elements from layout.
 * @type {string}
 */
const HIDDEN_CLASS = "hidden";

/**
 * Step size for incrementing or decrementing drag depth counter.
 * @type {number}
 */
const DRAG_DEPTH_STEP = 1;

/**
 * Button label for toggling inline paragraph text editing.
 * @type {string}
 */
const BUTTON_TEXT_EDIT = "Editar";

/**
 * Minimum visible rows for the inline paragraph editor textarea.
 * @type {number}
 */
const MIN_EDITOR_ROWS = 3;

/**
 * LocalStorage key for persisting selected UI theme.
 * @type {string}
 */
const THEME_STORAGE_KEY = "project_record_theme";

/**
 * HTML root attribute name used by Bootstrap 5.3 color modes.
 * @type {string}
 */
const BOOTSTRAP_THEME_ATTRIBUTE = "data-bs-theme";

/**
 * Light theme identifier.
 * @type {string}
 */
const THEME_LIGHT = "light";

/**
 * Dark theme identifier.
 * @type {string}
 */
const THEME_DARK = "dark";

/**
 * Floating toggle button label when dark theme is currently active.
 * @type {string}
 */
const BUTTON_TEXT_LIGHT_THEME = "☀️ Tema Claro";

/**
 * Floating toggle button label when light theme is currently active.
 * @type {string}
 */
const BUTTON_TEXT_DARK_THEME = "🌙 Tema Escuro";
