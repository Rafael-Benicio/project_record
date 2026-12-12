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
    constructor(apiClient, contentContainer, onParagraphsChanged = null) {
        if (!apiClient || !contentContainer) {
            throw new Error("Missing workspace dependencies; expected apiClient and contentContainer");
        }
        this.apiClient = apiClient;
        this.contentContainer = contentContainer;
        this.onParagraphsChanged = onParagraphsChanged;
        this.currentFileName = null;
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
        this.audioStream = await requestMicrophoneStream(navigator, window.location.origin);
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
            audioElement.src = `${API_BASE_PATH}/audio/${index}?t=${Date.now()}`;
            audioElement.classList.remove("hidden");
            return;
        }
        audioElement.src = "";
        audioElement.classList.add("hidden");
    }

    /**
     * Renders all loaded paragraphs into ordered cards.
     * @param {string[]} loadedParagraphs - Non-empty text lines from loaded file.
     * @param {string|null} [fileName=null] - Source file name for persistence updates.
     * @returns {Promise<void>}
     * @example await workspace.renderParagraphs(["# Title", "First paragraph"], "script.txt");
     */
    async renderParagraphs(loadedParagraphs, fileName = null) {
        this.currentFileName = fileName;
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
     * Builds a card header with status controls below-aligned edit button and paragraph body.
     * @param {number} index - Card index.
     * @param {string} text - Paragraph text.
     * @returns {HTMLDivElement} Header container element.
     * @example const header = workspace.createCardHeader(0, "Line");
     */
    createCardHeader(index, text) {
        const header = document.createElement("div");
        header.className = "bg-transparent mb-3 card-header";
        header.append(this.createStatusControls(index), this.createParagraphBody(index, text));
        return header;
    }

    /**
     * Builds the left control column containing completion toggle and edit button.
     * @param {number} index - Card index.
     * @returns {HTMLDivElement} Controls column element.
     * @example const controls = workspace.createStatusControls(0);
     */
    createStatusControls(index) {
        const controls = document.createElement("div");
        controls.className = "card-header__controls";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `checkbox-${index}`;
        checkbox.className = "btn-check card-checkbox";
        checkbox.addEventListener("change", () => this.toggleCardSelection(index));
        controls.append(checkbox, this.createStatusLabel(index, checkbox.id), this.createEditButton(index));
        return controls;
    }

    /**
     * Builds the "NO"/"OK" toggle label for a paragraph card.
     * @param {number} index - Card index.
     * @param {string} checkboxId - Associated checkbox element ID.
     * @returns {HTMLLabelElement} Configured label element.
     * @example const label = workspace.createStatusLabel(0, "checkbox-0");
     */
    createStatusLabel(index, checkboxId) {
        const label = document.createElement("label");
        label.id = `label-${index}`;
        label.className = "btn btn-danger";
        label.htmlFor = checkboxId;
        label.textContent = STATUS_LABEL_NO;
        return label;
    }

    /**
     * Builds the inline edit button positioned below the "NO"/"OK" toggle.
     * @param {number} index - Card index.
     * @returns {HTMLButtonElement} Configured edit button.
     * @example const editBtn = workspace.createEditButton(0);
     */
    createEditButton(index) {
        const button = this.createActionButton(
            BUTTON_TEXT_EDIT,
            "btn btn-outline-secondary btn-sm card-edit-button",
            () => this.toggleParagraphEdit(index)
        );
        button.type = "button";
        button.id = `edit-${index}`;
        button.setAttribute("aria-pressed", "false");
        return button;
    }

    /**
     * Builds the initially read-only paragraph text box container.
     * @param {number} index - Card index.
     * @param {string} text - Initial paragraph text.
     * @returns {HTMLDivElement} Body container element.
     * @example const body = workspace.createParagraphBody(0, "Line");
     */
    createParagraphBody(index, text) {
        const body = document.createElement("div");
        body.className = "card-header__body";
        const editor = document.createElement("textarea");
        editor.id = `text-${index}`;
        editor.rows = MIN_EDITOR_ROWS;
        editor.readOnly = true;
        editor.className = "form-control card-text-editor";
        editor.value = text;
        body.appendChild(editor);
        return body;
    }

    /**
     * Toggles a paragraph text box between locked (read-only) and editable states.
     * @param {number} index - Card index.
     * @example workspace.toggleParagraphEdit(0);
     */
    toggleParagraphEdit(index) {
        const editor = document.getElementById(`text-${index}`);
        const editButton = document.getElementById(`edit-${index}`);
        if (!editor || !editButton) return;

        if (editor.readOnly) {
            this.unlockParagraphEditor(editor, editButton);
            return;
        }
        this.lockParagraphEditor(index, editor, editButton);
    }

    /**
     * Unlocks a paragraph text box so the user can edit its text.
     * @param {HTMLTextAreaElement} editor - Textarea editor element.
     * @param {HTMLButtonElement} editButton - Edit toggle button.
     * @example workspace.unlockParagraphEditor(textarea, btn);
     */
    unlockParagraphEditor(editor, editButton) {
        editor.readOnly = false;
        editButton.classList.replace("btn-outline-secondary", "btn-primary");
        editButton.setAttribute("aria-pressed", "true");
        editor.focus();
    }

    /**
     * Saves modified text, locks the text box again, and syncs recent files.
     * @param {number} index - Card index.
     * @param {HTMLTextAreaElement} editor - Textarea editor element.
     * @param {HTMLButtonElement} editButton - Edit toggle button.
     * @example workspace.lockParagraphEditor(0, textarea, btn);
     */
    lockParagraphEditor(index, editor, editButton) {
        const updatedText = editor.value.trim();
        if (!updatedText) {
            alert(`Invalid empty paragraph at index=${index}; expected non-empty text`);
            editor.focus();
            return;
        }
        this.paragraphs[index] = updatedText;
        editor.value = updatedText;
        editor.readOnly = true;
        editButton.classList.replace("btn-primary", "btn-outline-secondary");
        editButton.setAttribute("aria-pressed", "false");
        this.notifyParagraphsUpdated();
    }

    /**
     * Notifies listener when paragraph text is edited so recent history stays in sync.
     * @example workspace.notifyParagraphsUpdated();
     */
    notifyParagraphsUpdated() {
        if (!this.onParagraphsChanged || !this.currentFileName) return;
        this.onParagraphsChanged(this.currentFileName, this.paragraphs.join("\n"));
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
        try {
            await this.startMediaRecorder(index);
        } catch (error) {
            alert(`Failed to start recording for index=${index}: ${error.message}`);
        }
    }

    /**
     * Opens the microphone stream and starts a MediaRecorder for a card.
     * @param {number} index - Target paragraph index.
     * @returns {Promise<void>}
     * @example await workspace.startMediaRecorder(0);
     */
    async startMediaRecorder(index) {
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
 * @param {RecentFilesStorage} recentStorage - Recent files persistence store.
 * @returns {FileLoaderController} Configured file loader controller.
 * @example const loader = createFileLoader(workspace, recentStorage);
 */
function createFileLoader(workspace, recentStorage) {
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
        (lines, fileName) => workspace.renderParagraphs(lines, fileName)
    );
}

/**
 * Creates the ThemeController wired to localStorage and the floating toggle button.
 * @returns {ThemeController} Configured theme controller instance.
 * @example const themeController = createThemeController();
 */
function createThemeController() {
    return new ThemeController(
        window.localStorage,
        document.documentElement,
        document.getElementById("themeToggleButton"),
        {
            storageKey: THEME_STORAGE_KEY,
            attributeName: BOOTSTRAP_THEME_ATTRIBUTE,
            lightValue: THEME_LIGHT,
            darkValue: THEME_DARK,
            lightButtonLabel: BUTTON_TEXT_LIGHT_THEME,
            darkButtonLabel: BUTTON_TEXT_DARK_THEME
        }
    );
}

/**
 * Binds DOM components to initialize the recorder workspace, theme, and file loader.
 * @example initializeWorkspace();
 */
function initializeWorkspace() {
    const contentContainer = document.getElementById("content");
    const mergeButton = document.getElementById("mergeButton");
    const recentStorage = new RecentFilesStorage(
        window.localStorage,
        RECENT_FILES_STORAGE_KEY,
        MAX_RECENT_FILES
    );
    const workspace = new AudioRecorderWorkspace(
        { sendAudioToServer, checkAudioExists, mergeAudios },
        contentContainer,
        (fileName, updatedContent) => recentStorage.saveOpenedFile(fileName, updatedContent)
    );
    createThemeController().initialize();
    createFileLoader(workspace, recentStorage).initialize();
    mergeButton.addEventListener("click", () => workspace.apiClient.mergeAudios());
}

initializeWorkspace();
