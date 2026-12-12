const MICROPHONE_AUDIO_CONSTRAINT = Object.freeze({ audio: true });

/**
 * Requests microphone access from the browser.
 * Browsers expose navigator.mediaDevices only in secure contexts (HTTPS or
 * http://localhost); on a plain-HTTP remote origin it is undefined.
 * @param {Navigator} navigatorRef - Browser navigator object.
 * @param {string} pageOrigin - Current page origin included in the error message.
 * @returns {Promise<MediaStream>} Active microphone stream.
 * @example const stream = await requestMicrophoneStream(navigator, location.origin);
 */
async function requestMicrophoneStream(navigatorRef, pageOrigin) {
    if (!navigatorRef?.mediaDevices?.getUserMedia) {
        throw new Error(
            `Microphone unavailable at origin="${pageOrigin}"; expected HTTPS or http://localhost secure context`
        );
    }
    return navigatorRef.mediaDevices.getUserMedia(MICROPHONE_AUDIO_CONSTRAINT);
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { requestMicrophoneStream };
}
