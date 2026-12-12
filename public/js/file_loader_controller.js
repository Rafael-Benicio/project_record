/**
 * @typedef {object} FileLoaderElements
 * @property {HTMLElement} loaderToolbar - Top toolbar containing upload controls and recent list.
 * @property {HTMLElement} dropZone - Drop target container around the load button.
 * @property {HTMLInputElement} fileInput - Hidden file input element.
 * @property {HTMLUListElement} recentFilesList - List element displaying recent files.
 * @property {HTMLButtonElement} clearRecentsButton - Button to clear recent files history.
 */

/**
 * Coordinates text file selection, page-wide drag & drop, and recent files UI.
 */
class FileLoaderController {
    /**
     * Initializes the file loader controller with storage, DOM references, and callback.
     * @param {RecentFilesStorage} recentStorage - Recent files persistence instance.
     * @param {FileLoaderElements} elements - Required DOM element references.
     * @param {(lines: string[], fileName: string) => Promise<void>} onTextLoaded - Callback invoked with parsed lines.
     * @example const loader = new FileLoaderController(storage, elements, onLoaded);
     */
    constructor(recentStorage, elements, onTextLoaded) {
        if (!recentStorage || !elements?.loaderToolbar || !elements?.clearRecentsButton || typeof onTextLoaded !== "function") {
            throw new Error(
                "Missing FileLoaderController dependencies; expected recentStorage, toolbar elements, and onTextLoaded"
            );
        }
        this.recentStorage = recentStorage;
        this.elements = elements;
        this.onTextLoaded = onTextLoaded;
        this.dragDepth = INITIAL_DRAG_DEPTH;
        this.isTextLoaded = false;
    }

    /**
     * Registers input/drag-and-drop listeners and renders existing recent files.
     * @example loader.initialize();
     */
    initialize() {
        this.elements.fileInput.addEventListener("change", (ev) => this.handleFileInputChange(ev));
        this.elements.clearRecentsButton.addEventListener("click", () => this.clearRecentFiles());
        this.bindDragAndDropEvents();
        this.renderRecentFiles();
    }

    /**
     * Attaches dragenter, dragover, dragleave, and drop listeners to the document.
     * @example loader.bindDragAndDropEvents();
     */
    bindDragAndDropEvents() {
        document.addEventListener("dragenter", (ev) => this.handleDragEnter(ev));
        document.addEventListener("dragover", (ev) => this.handleDragOver(ev));
        document.addEventListener("dragleave", (ev) => this.handleDragLeave(ev));
        document.addEventListener("drop", (ev) => this.handleDrop(ev));
    }

    /**
     * Highlights the drop zone when a dragged file enters the page.
     * @param {DragEvent} dragEvent - Browser dragenter event.
     * @example document.addEventListener("dragenter", (ev) => loader.handleDragEnter(ev));
     */
    handleDragEnter(dragEvent) {
        dragEvent.preventDefault();
        if (this.isTextLoaded) return;
        this.dragDepth += DRAG_DEPTH_STEP;
        this.elements.dropZone.classList.add(DROP_ZONE_ACTIVE_CLASS);
    }

    /**
     * Prevents default browser file navigation while dragging over the page.
     * @param {DragEvent} dragEvent - Browser dragover event.
     * @example document.addEventListener("dragover", (ev) => loader.handleDragOver(ev));
     */
    handleDragOver(dragEvent) {
        dragEvent.preventDefault();
        if (this.isTextLoaded || !dragEvent.dataTransfer) return;
        dragEvent.dataTransfer.dropEffect = "copy";
    }

    /**
     * Removes drop zone highlight once the dragged cursor leaves the page.
     * @param {DragEvent} dragEvent - Browser dragleave event.
     * @example document.addEventListener("dragleave", (ev) => loader.handleDragLeave(ev));
     */
    handleDragLeave(dragEvent) {
        dragEvent.preventDefault();
        if (this.isTextLoaded) return;
        this.dragDepth = Math.max(INITIAL_DRAG_DEPTH, this.dragDepth - DRAG_DEPTH_STEP);
        if (this.dragDepth === INITIAL_DRAG_DEPTH) {
            this.elements.dropZone.classList.remove(DROP_ZONE_ACTIVE_CLASS);
        }
    }

    /**
     * Extracts and loads a dropped text file from anywhere on the page.
     * @param {DragEvent} dropEvent - Browser drop event.
     * @example document.addEventListener("drop", (ev) => loader.handleDrop(ev));
     */
    handleDrop(dropEvent) {
        dropEvent.preventDefault();
        if (this.isTextLoaded) return;
        this.dragDepth = INITIAL_DRAG_DEPTH;
        this.elements.dropZone.classList.remove(DROP_ZONE_ACTIVE_CLASS);
        const droppedFile = dropEvent.dataTransfer?.files?.[FIRST_FILE_INDEX];
        if (!droppedFile) return;
        this.loadTextFromFile(droppedFile);
    }

    /**
     * Handles file selection triggered via the "Carregar Texto" button.
     * @param {Event} changeEvent - Input change event.
     * @example fileInput.addEventListener("change", (ev) => loader.handleFileInputChange(ev));
     */
    handleFileInputChange(changeEvent) {
        const selectedFile = changeEvent.target?.files?.[FIRST_FILE_INDEX];
        if (!selectedFile) return;
        this.loadTextFromFile(selectedFile);
        changeEvent.target.value = "";
    }

    /**
     * Checks whether a filename ends with one of the supported text extensions.
     * @param {string} fileName - Candidate file name.
     * @returns {boolean} True if file extension is supported.
     * @example loader.isSupportedTextFile("notes.md");
     */
    isSupportedTextFile(fileName) {
        const normalized = String(fileName || "").toLowerCase();
        return ACCEPTED_TEXT_EXTENSIONS.some((extension) => normalized.endsWith(extension));
    }

    /**
     * Validates a .txt or .md File object, reads its content, and opens it in the workspace.
     * @param {File} file - Selected or dropped File instance.
     * @example loader.loadTextFromFile(file);
     */
    loadTextFromFile(file) {
        if (!this.isSupportedTextFile(file.name)) {
            const expectedExtensions = ACCEPTED_TEXT_EXTENSIONS.join(", ");
            alert(`Invalid file "${file.name}"; expected one of: ${expectedExtensions}`);
            return;
        }
        const reader = new FileReader();
        reader.onload = (loadEvent) => {
            this.openTextContent(file.name, String(loadEvent.target.result));
        };
        reader.readAsText(file);
    }

    /**
     * Persists opened text into recent history and renders paragraphs in workspace.
     * @param {string} fileName - Name of the opened file.
     * @param {string} rawContent - Raw text content.
     * @returns {Promise<void>}
     * @example await loader.openTextContent("notes.txt", "Line 1\nLine 2");
     */
    async openTextContent(fileName, rawContent) {
        this.recentStorage.saveOpenedFile(fileName, rawContent);
        this.renderRecentFiles();
        const lines = rawContent.split(/\r?\n/).filter((line) => line.trim() !== "");
        await this.onTextLoaded(lines, fileName);
        this.hideLoaderToolbar();
    }

    /**
     * Hides the loader toolbar (upload button and recent suggestions) after text loads.
     * @example loader.hideLoaderToolbar();
     */
    hideLoaderToolbar() {
        this.isTextLoaded = true;
        this.dragDepth = INITIAL_DRAG_DEPTH;
        this.elements.dropZone.classList.remove(DROP_ZONE_ACTIVE_CLASS);
        this.elements.loaderToolbar.classList.add(HIDDEN_CLASS);
    }

    /**
     * Reopens a previously opened file stored in recent history.
     * @param {string} fileName - Recent file name clicked by the user.
     * @returns {Promise<void>}
     * @example await loader.openRecentFile("notes.txt");
     */
    async openRecentFile(fileName) {
        const recentEntry = this.recentStorage.findRecentFileByName(fileName);
        if (!recentEntry) {
            alert(`Recent file "${fileName}" not found; expected saved entry in storage`);
            return;
        }
        await this.openTextContent(recentEntry.name, recentEntry.content);
    }

    /**
     * Clears all persisted recent files and updates the recent list UI.
     * @example loader.clearRecentFiles();
     */
    clearRecentFiles() {
        this.recentStorage.clearRecentFiles();
        this.renderRecentFiles();
    }

    /**
     * Renders clickable buttons for all persisted recent files.
     * @example loader.renderRecentFiles();
     */
    renderRecentFiles() {
        const listElement = this.elements.recentFilesList;
        listElement.innerHTML = "";
        const entries = this.recentStorage.loadRecentFiles();
        const isEmpty = entries.length === INITIAL_DRAG_DEPTH;
        this.elements.clearRecentsButton.classList.toggle(HIDDEN_CLASS, isEmpty);
        if (isEmpty) {
            listElement.appendChild(this.createEmptyRecentItem());
            return;
        }
        entries.forEach((entry) => listElement.appendChild(this.createRecentFileItem(entry)));
    }

    /**
     * Creates a placeholder list item when recent history is empty.
     * @returns {HTMLLIElement} Placeholder list item element.
     * @example const emptyItem = loader.createEmptyRecentItem();
     */
    createEmptyRecentItem() {
        const listItem = document.createElement("li");
        listItem.className = "recent-files__empty";
        listItem.textContent = EMPTY_RECENT_FILES_TEXT;
        return listItem;
    }

    /**
     * Creates a clickable recent file item element.
     * @param {import("./recent_files_storage").RecentFileEntry} entry - Recent file entry.
     * @returns {HTMLLIElement} List item containing the clickable file button.
     * @example const item = loader.createRecentFileItem(entry);
     */
    createRecentFileItem(entry) {
        const listItem = document.createElement("li");
        listItem.className = "recent-files__item";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-outline-secondary btn-sm recent-files__button";
        button.textContent = entry.name;
        button.addEventListener("click", () => this.openRecentFile(entry.name));
        listItem.appendChild(button);
        return listItem;
    }
}
