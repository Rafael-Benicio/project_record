/**
 * Builds a FormData payload for uploading a recorded audio segment.
 * @param {Blob} audioBlob - Audio recording blob.
 * @param {number} index - Paragraph index.
 * @returns {FormData} Multipart form payload.
 * @example const payload = buildAudioFormData(blob, 0);
 */
function buildAudioFormData(audioBlob, index) {
    const formData = new FormData();
    formData.append("audio", audioBlob, `audio-${index}.webm`);
    formData.append("index", String(index));
    return formData;
}

/**
 * Sends a recorded audio blob to the backend server.
 * @param {Blob} audioBlob - Audio recording blob.
 * @param {number} index - Paragraph index.
 * @returns {Promise<boolean>} True if upload succeeded.
 * @example await sendAudioToServer(blob, 0);
 */
async function sendAudioToServer(audioBlob, index) {
    try {
        const response = await fetch(`${API_BASE_PATH}/upload`, {
            method: "POST",
            body: buildAudioFormData(audioBlob, index)
        });
        if (response.status === HTTP_STATUS_OK) {
            return true;
        }
        alert(`Failed to save audio for index=${index}; status=${response.status}, expected=${HTTP_STATUS_OK}`);
        return false;
    } catch (error) {
        console.error(`Error uploading audio for index=${index}:`, error);
        alert(`Error uploading audio for index=${index}: ${error.message}`);
        return false;
    }
}

/**
 * Checks if an audio file exists on the server for a given paragraph index.
 * @param {number} index - Paragraph index.
 * @returns {Promise<boolean>} True if audio exists on server.
 * @example const exists = await checkAudioExists(0);
 */
async function checkAudioExists(index) {
    try {
        const response = await fetch(`${API_BASE_PATH}/audio/${index}`, { method: "HEAD" });
        return response.ok;
    } catch (error) {
        console.error(`Error checking audio existence for index=${index}:`, error);
        return false;
    }
}

/**
 * Requests the server to merge all recorded audio segments and downloads the result.
 * @returns {Promise<void>}
 * @example await mergeAudios();
 */
async function mergeAudios() {
    try {
        const response = await fetch(`${API_BASE_PATH}/merge`, {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        });
        if (!response.ok) {
            throw new Error(`Merge failed with status=${response.status}; expected HTTP ${HTTP_STATUS_OK}`);
        }
        const blob = await response.blob();
        triggerFileDownload(blob, DOWNLOAD_FILENAME);
    } catch (error) {
        console.error("Error merging audio segments:", error);
        alert(`Failed to merge audios: ${error.message}`);
    }
}

/**
 * Triggers a browser download for a binary Blob.
 * @param {Blob} blob - Binary file data.
 * @param {string} filename - Target file name for download.
 * @example triggerFileDownload(blob, "final_audio.mp3");
 */
function triggerFileDownload(blob, filename) {
    const objectUrl = window.URL.createObjectURL(blob);
    const downloadAnchor = document.createElement("a");
    downloadAnchor.href = objectUrl;
    downloadAnchor.download = filename;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    window.URL.revokeObjectURL(objectUrl);
    document.body.removeChild(downloadAnchor);
}
