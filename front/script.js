/**
 * @typedef {object} AudioApiClient
 * @property {(blob: Blob, index: number) => Promise<boolean>} sendAudioToServer
 * @property {(index: number) => Promise<boolean>} checkAudioExists
 * @property {() => Promise<void>} mergeAudios
 */

/**
 * Manages paragraph rendering, DOM state, and per-paragraph audio recording.
 */
class AudioRecorderWorkspace {
    /**
     * Initializes workspace with injected API client and DOM container.
     * @param {AudioApiClient} apiClient - Backend HTTP API functions.
     * @param {HTMLElement} contentContainer - DOM element receiving paragraph cards.
     * @example const app = new AudioRecorderWorkspace(apiClient, contentElement);
     */
    constructor(apiClient, contentContainer) {
        if (!apiClient || !contentContainer) {
            throw new Error("Missing workspace dependencies; expected apiClient and contentContainer");
        }
        this.apiClient = apiClient;
        this.contentContainer = contentContainer;
        this.paragraphs = [];
        this.mediaRecorders = new Map();
        this.chunksByIndex = new Map();
        this.activeRecorderIndex = null;
        this.audioStream = null;
    }

    /**
     * Retrieves or reuses the active microphone MediaStream.
     * @returns {Promise<MediaStream>} Active audio stream.
     * @example const stream = await workspace.getAudioStream();
     */
    async getAudioStream() {
        if (this.audioStream) {
            return this.audioStream;
        }
        this.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        return this.audioStream;
    }

    /**
     * Updates the audio element source for a card based on server availability.
     * @param {number} index - Paragraph index.
     * @returns {Promise<void>}
     * @example await workspace.updateAudioElement(0);
     */
    async updateAudioElement(index) {
        const audioElement = document.getElementById(`audio-${index}`);
        if (!audioElement) return;

        const audioExists = await this.apiClient.checkAudioExists(index);
        if (audioExists) {
            audioElement.src = `${BACK_URL}/audio/${index}?t=${Date.now()}`;
            audioElement.classList.remove("hidden");
            return;
        }
        audioElement.src = "";
        audioElement.classList.add("hidden");
    }

    /**
     * Renders all loaded paragraphs into ordered cards.
     * @param {string[]} loadedParagraphs - Non-empty text lines from loaded file.
     * @returns {Promise<void>}
     * @example await workspace.renderParagraphs(["# Title", "First paragraph"]);
     */
    async renderParagraphs(loadedParagraphs) {
        this.paragraphs = loadedParagraphs;
        this.contentContainer.innerHTML = "";
        const creations = this.paragraphs.map((text, index) => this.createAudioItem(index, text));
        await Promise.all(creations);
        this.sortAndReappendCards();
    }

    /**
     * Sorts rendered card elements numerically by their index ID.
     * @example workspace.sortAndReappendCards();
     */
    sortAndReappendCards() {
        const cards = Array.from(this.contentContainer.children);
        cards.sort((first, second) => {
            const firstIdx = parseInt(first.id.split(CARD_ID_DELIMITER)[CARD_INDEX_SEGMENT], DECIMAL_RADIX);
            const secondIdx = parseInt(second.id.split(CARD_ID_DELIMITER)[CARD_INDEX_SEGMENT], DECIMAL_RADIX);
            return firstIdx - secondIdx;
        });
        cards.forEach((card) => this.contentContainer.appendChild(card));
    }

    /**
     * Creates, appends, and hydrates a paragraph card element.
     * @param {number} index - Paragraph index.
     * @param {string} text - Paragraph or heading text.
     * @returns {Promise<HTMLElement>} Created card element.
     * @example await workspace.createAudioItem(0, "Hello world");
     */
    async createAudioItem(index, text) {
        const card = document.createElement("div");
        card.className = "card";
        card.id = `card-${index}`;
        this.populateCardElement(card, index, text);
        this.contentContainer.appendChild(card);
        await this.updateAudioElement(index);
        return card;
    }

    /**
     * Populates a card element safely without raw HTML string interpolation.
     * @param {HTMLElement} card - Card container element.
     * @param {number} index - Paragraph index.
     * @param {string} text - Paragraph or heading text.
     * @example workspace.populateCardElement(card, 0, "Sample line");
     */
    populateCardElement(card, index, text) {
        if (text.startsWith(HEADING_PREFIX)) {
            card.appendChild(this.createHeadingElement(text));
            return;
        }
        card.appendChild(this.createCardHeader(index, text));
        card.appendChild(this.createActionButton(
            BUTTON_TEXT_RECORD,
            "mx-3 btn btn-success record-button",
            () => this.startRecording(index)
        ));
        card.appendChild(this.createActionButton(
            BUTTON_TEXT_STOP,
            "mx-3 btn btn-danger record-button recording d-none",
            () => this.stopRecording(index)
        ));
        card.appendChild(this.createAudioElement(index));
    }

    /**
     * Builds a sanitized heading element clamped between h1 and h6.
     * @param {string} rawText - Markdown-prefixed heading line.
     * @returns {HTMLHeadingElement} Created heading element.
     * @example const h2 = workspace.createHeadingElement("## Chapter 1");
     */
    createHeadingElement(rawText) {
        const prefixCount = rawText.split(HEADING_PREFIX).length - MIN_HEADING_LEVEL;
        const clampedLevel = Math.min(Math.max(prefixCount, MIN_HEADING_LEVEL), MAX_HEADING_LEVEL);
        const heading = document.createElement(`h${clampedLevel}`);
        heading.textContent = rawText.slice(prefixCount).trim();
        return heading;
    }

    /**
     * Builds a card header with checkbox toggle and safe paragraph text.
     * @param {number} index - Card index.
     * @param {string} text - Paragraph text.
     * @returns {HTMLDivElement} Header container element.
     * @example const header = workspace.createCardHeader(0, "Line");
     */
    createCardHeader(index, text) {
        const header = document.createElement("div");
        header.className = "bg-white mb-3 card-header";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `checkbox-${index}`;
        checkbox.className = "btn-check card-checkbox";
        checkbox.addEventListener("change", () => this.toggleCardSelection(index));

        const label = document.createElement("label");
        label.id = `label-${index}`;
        label.className = "btn btn-danger";
        label.htmlFor = checkbox.id;
        label.textContent = STATUS_LABEL_NO;

        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        header.append(checkbox, label, paragraph);
        return header;
    }

    /**
     * Creates a styled button wired to an event handler.
     * @param {string} labelText - Visible button text.
     * @param {string} className - CSS class list.
     * @param {() => void} onClick - Click callback.
     * @returns {HTMLButtonElement} Configured button element.
     * @example const btn = workspace.createActionButton("Gravar", "btn", fn);
     */
    createActionButton(labelText, className, onClick) {
        const button = document.createElement("button");
        button.className = className;
        button.textContent = labelText;
        button.addEventListener("click", onClick);
        return button;
    }

    /**
     * Creates an initially hidden HTML5 audio player element.
     * @param {number} index - Paragraph index.
     * @returns {HTMLAudioElement} Audio element.
     * @example const audio = workspace.createAudioElement(0);
     */
    createAudioElement(index) {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.className = "hidden";
        audio.id = `audio-${index}`;
        return audio;
    }

    /**
     * Starts audio recording for a single paragraph card.
     * @param {number} index - Target paragraph index.
     * @returns {Promise<void>}
     * @example await workspace.startRecording(0);
     */
    async startRecording(index) {
        if (this.activeRecorderIndex !== null) {
            alert(`Recording active on card=${this.activeRecorderIndex}; expected stop before starting another`);
            return;
        }
        const stream = await this.getAudioStream();
        const mediaRecorder = new MediaRecorder(stream);
        this.chunksByIndex.set(index, []);
        mediaRecorder.ondataavailable = (event) => this.chunksByIndex.get(index).push(event.data);
        mediaRecorder.start();
        this.mediaRecorders.set(index, mediaRecorder);
        this.activeRecorderIndex = index;
        this.toggleButtons(index, true);
    }

    /**
     * Stops recording for the given card, uploads audio, and refreshes player.
     * @param {number} index - Target paragraph index.
     * @returns {Promise<void>}
     * @example await workspace.stopRecording(0);
     */
    async stopRecording(index) {
        const mediaRecorder = this.mediaRecorders.get(index);
        if (!mediaRecorder || this.activeRecorderIndex !== index) return;

        const audioBlob = await this.finalizeRecordingBlob(mediaRecorder, index);
        this.activeRecorderIndex = null;
        this.toggleButtons(index, false);
        await this.apiClient.sendAudioToServer(audioBlob, index);
        await this.updateAudioElement(index);
    }

    /**
     * Awaits MediaRecorder stop event and constructs the recorded audio Blob.
     * @param {MediaRecorder} mediaRecorder - Active recorder instance.
     * @param {number} index - Paragraph index.
     * @returns {Promise<Blob>} Recorded audio blob.
     * @example const blob = await workspace.finalizeRecordingBlob(recorder, 0);
     */
    finalizeRecordingBlob(mediaRecorder, index) {
        const chunks = this.chunksByIndex.get(index) || [];
        return new Promise((resolve) => {
            mediaRecorder.onstop = () => resolve(new Blob(chunks, { type: AUDIO_RECORDING_MIME }));
            mediaRecorder.stop();
        });
    }

    /**
     * Toggles visual completion state on a paragraph card.
     * @param {number} index - Card index.
     * @example workspace.toggleCardSelection(0);
     */
    toggleCardSelection(index) {
        const card = document.getElementById(`card-${index}`);
        const checkbox = document.getElementById(`checkbox-${index}`);
        const label = document.getElementById(`label-${index}`);
        if (!checkbox || !card || !label) return;

        const isChecked = checkbox.checked;
        card.classList.toggle("bg-success-subtle", isChecked);
        label.classList.toggle("btn-success", isChecked);
        label.classList.toggle("btn-danger", !isChecked);
        label.textContent = isChecked ? STATUS_LABEL_OK : STATUS_LABEL_NO;
    }

    /**
     * Toggles record vs stop button visibility for a card.
     * @param {number} index - Card index.
     * @param {boolean} isRecording - Active recording state.
     * @example workspace.toggleButtons(0, true);
     */
    toggleButtons(index, isRecording) {
        const card = document.getElementById(`card-${index}`);
        if (!card) return;
        const recordButton = card.querySelector(".record-button");
        const stopButton = card.querySelector(".recording");
        if (recordButton) recordButton.classList.toggle("d-none", isRecording);
        if (stopButton) stopButton.classList.toggle("d-none", !isRecording);
    }
}

/**
 * Creates the FileLoaderController wired to localStorage recent history.
 * @param {AudioRecorderWorkspace} workspace - Active recorder workspace.
 * @returns {FileLoaderController} Configured file loader controller.
 * @example const loader = createFileLoader(workspace);
 */
function createFileLoader(workspace) {
    const recentStorage = new RecentFilesStorage(
        window.localStorage,
        RECENT_FILES_STORAGE_KEY,
        MAX_RECENT_FILES
    );
    const loaderElements = {
        loaderToolbar: document.getElementById("loaderToolbar"),
        dropZone: document.getElementById("dropZone"),
        fileInput: document.getElementById("fileInput"),
        recentFilesList: document.getElementById("recentFilesList"),
        clearRecentsButton: document.getElementById("clearRecentsButton")
    };
    return new FileLoaderController(
        recentStorage,
        loaderElements,
        (lines) => workspace.renderParagraphs(lines)
    );
}

/**
 * Binds DOM components to initialize the recorder workspace and file loader.
 * @example initializeWorkspace();
 */
function initializeWorkspace() {
    const contentContainer = document.getElementById("content");
    const mergeButton = document.getElementById("mergeButton");
    const workspace = new AudioRecorderWorkspace(
        { sendAudioToServer, checkAudioExists, mergeAudios },
        contentContainer
    );
    createFileLoader(workspace).initialize();
    mergeButton.addEventListener("click", () => workspace.apiClient.mergeAudios());
}

initializeWorkspace();
