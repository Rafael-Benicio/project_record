const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { requestMicrophoneStream } = require("../public/js/microphone_access");

const TEST_ORIGIN = "http://192.168.0.10:3000";
const FAKE_STREAM = Object.freeze({ id: "fake-stream" });

describe("requestMicrophoneStream", () => {
    it("throws a descriptive error when mediaDevices is unavailable", async () => {
        await assert.rejects(
            () => requestMicrophoneStream({}, TEST_ORIGIN),
            new RegExp(`Microphone unavailable at origin="${TEST_ORIGIN}"`)
        );
    });

    it("returns the stream when mediaDevices is available", async () => {
        const navigatorStub = {
            mediaDevices: {
                getUserMedia: async (constraints) => {
                    assert.deepEqual(constraints, { audio: true });
                    return FAKE_STREAM;
                }
            }
        };

        const stream = await requestMicrophoneStream(navigatorStub, TEST_ORIGIN);

        assert.equal(stream, FAKE_STREAM);
    });
});
