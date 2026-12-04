import http from "http";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket, { WebSocketServer } from "ws";
import { GnaniSttProvider, normalizeGnaniLanguageCode } from "../src/providers/gnani/gnaniSttProvider";
import { TranscriptSegment } from "../src/types/domain";
import { MissingCredentialError, ProviderError, ValidationError } from "../src/utils/errors";

function createWavPcm16Buffer(
  sampleRate: number,
  channels: number,
  sampleFrames: number
): Buffer {
  const dataSize = sampleFrames * channels * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM linear16
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * 2, 28);
  buf.writeUInt16LE(channels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < sampleFrames * channels; i++) {
    buf.writeInt16LE((i % 200) - 100, 44 + i * 2);
  }
  return buf;
}

describe("GnaniSttProvider (Mocked WebSocket Server)", () => {
  const serversToClose: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (serversToClose.length > 0) {
      const fn = serversToClose.pop()!;
      await fn();
    }
  });

  async function startMockGnaniServer(options?: {
    rejectStatus?: number;
    onHeaders?: (headers: http.IncomingHttpHeaders) => void;
    onBinary?: (ws: WebSocket, chunk: Buffer) => void;
  }) {
    const server = http.createServer((_req, res) => {
      res.statusCode = 404;
      res.end();
    });
    const wss = new WebSocketServer({ noServer: true });

    server.on("upgrade", (req, socket, head) => {
      options?.onHeaders?.(req.headers);
      if (options?.rejectStatus) {
        socket.write(`HTTP/1.1 ${options.rejectStatus} Unauthorized\r\n\r\n`);
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    });

    wss.on("connection", (ws) => {
      ws.send(JSON.stringify({ event: "connected", status: "ok" }));
      ws.on("message", (data, isBinary) => {
        if (isBinary) {
          const buf = Buffer.isBuffer(data)
            ? data
            : Buffer.from(data as ArrayBuffer);
          options?.onBinary?.(ws, buf);
        }
      });
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as { port: number };
    const url = `ws://127.0.0.1:${addr.port}/stt/v3/stream`;

    serversToClose.push(async () => {
      for (const client of wss.clients) {
        client.terminate();
      }
      await new Promise<void>((res) => wss.close(() => res()));
      await new Promise<void>((res) => server.close(() => res()));
    });

    return { url, wss };
  }

  it("throws MissingCredentialError when GNANI_API_KEY is missing", async () => {
    const provider = new GnaniSttProvider({
      apiKey: "",
      apiUrl: "wss://api.vachana.ai/stt/v3/stream",
      model: "prisma-v3.0",
      sampleRate: 16000,
      idleTimeoutSec: 60,
    });

    await expect(
      provider.startStream(
        { meetingId: "m1", languageCode: "en-IN", sampleRate: 16000 },
        { onTranscript: () => {}, onError: () => {} }
      )
    ).rejects.toBeInstanceOf(MissingCredentialError);
  });

  it("normalizes supported language names and preserves explicit Gnani codes", () => {
    expect(normalizeGnaniLanguageCode("Hindi")).toBe("hi-IN");
    expect(normalizeGnaniLanguageCode("English (US)")).toBe("en-IN");
    expect(normalizeGnaniLanguageCode("ta-IN")).toBe("ta-IN");
    expect(normalizeGnaniLanguageCode("auto")).toBe("indic-auto");
  });

  it("sends documented Gnani upgrade headers, streams 1024-byte PCM16 mono frames, and normalizes TranscriptSegment", async () => {
    let capturedHeaders: http.IncomingHttpHeaders = {};
    const receivedFrames: Buffer[] = [];
    const transcripts: TranscriptSegment[] = [];
    const errors: Error[] = [];
    let closedGracefully = false;

    const { url } = await startMockGnaniServer({
      onHeaders: (h) => {
        capturedHeaders = h;
      },
      onBinary: (ws, chunk) => {
        receivedFrames.push(chunk);
        if (receivedFrames.length === 1) {
          ws.send(
            JSON.stringify({
              event: "transcript",
              text: "Let's review the deployment timeline.",
              segment_index: 1,
              segment_id: "gnani_seg_1",
              audio_duration_ms: 1850,
              latency: 290,
              timestamp: "2026-12-04T10:32:04.000Z",
              detected_language_code: "en-IN",
            })
          );
        }
      },
    });

    const provider = new GnaniSttProvider({
      apiKey: "test-gnani-key",
      apiUrl: url,
      model: "prisma-v3.0",
      sampleRate: 16000,
      idleTimeoutSec: 90,
    });

    expect(provider.supportsSpeakerDiarization).toBe(false);

    const session = await provider.startStream(
      {
        meetingId: "mtg-101",
        languageCode: "Hindi",
        sampleRate: 16000,
        requestId: "req-123",
      },
      {
        onTranscript: (seg) => transcripts.push(seg),
        onError: (err) => errors.push(err),
        onClose: (code) => {
          if (code === 1000) closedGracefully = true;
        },
      }
    );

    expect(capturedHeaders["x-api-key-id"]).toBe("test-gnani-key");
    expect(capturedHeaders["model"]).toBe("prisma-v3.0");
    expect(capturedHeaders["language_code"]).toBe("hi-IN");
    expect(capturedHeaders["x-sample-rate"]).toBe("16000");
    expect(capturedHeaders["x-idle-timeout-sec"]).toBe("90");
    expect(capturedHeaders["x-api-request-id"]).toBe("req-123");

    // Stereo WAV 16kHz with 1200 frames -> stripped & downmixed to 2400 bytes mono (chunked into 1024 + 1024 + 352)
    const wavBuf = createWavPcm16Buffer(16000, 2, 1200);
    session.sendAudio(wavBuf);

    await new Promise((r) => setTimeout(r, 80));

    expect(receivedFrames.length).toBe(3);
    expect(receivedFrames[0].byteLength).toBe(1024);
    expect(receivedFrames[1].byteLength).toBe(1024);
    expect(receivedFrames[2].byteLength).toBe(352);

    expect(transcripts).toHaveLength(1);
    expect(transcripts[0]).toMatchObject({
      id: "gnani_seg_1",
      meetingId: "mtg-101",
      segmentIndex: 1,
      text: "Let's review the deployment timeline.",
      timestamp: "2026-12-04T10:32:04.000Z",
      durationMs: 1850,
      detectedLanguageCode: "en-IN",
      speakerLabel: "Unassigned",
      provider: "gnani",
    });

    await session.close();
    expect(closedGracefully).toBe(true);
    expect(errors).toHaveLength(0);
  });

  it("rejects empty or invalidly aligned PCM audio before sending", async () => {
    const { url } = await startMockGnaniServer();
    const provider = new GnaniSttProvider({
      apiKey: "test-gnani-key",
      apiUrl: url,
      model: "prisma-v3.0",
      sampleRate: 16000,
      idleTimeoutSec: 60,
    });

    const session = await provider.startStream(
      { meetingId: "mtg-102", languageCode: "en-IN", sampleRate: 16000 },
      { onTranscript: () => {}, onError: () => {} }
    );

    expect(() => session.sendAudio(Buffer.alloc(0))).toThrow(ValidationError);
    expect(() => session.sendAudio(Buffer.alloc(3))).toThrow(ValidationError);
    await session.close();
  });

  it("reports handshake failure and unexpected stream interruption", async () => {
    const { url: rejectedUrl } = await startMockGnaniServer({
      rejectStatus: 401,
    });
    const rejectedProvider = new GnaniSttProvider({
      apiKey: "bad-key",
      apiUrl: rejectedUrl,
      model: "prisma-v3.0",
      sampleRate: 16000,
      idleTimeoutSec: 60,
    });

    await expect(
      rejectedProvider.startStream(
        { meetingId: "m-err", languageCode: "en-IN", sampleRate: 16000 },
        { onTranscript: () => {}, onError: () => {} }
      )
    ).rejects.toBeInstanceOf(ProviderError);

    const errors: Error[] = [];
    const { url, wss } = await startMockGnaniServer();
    const provider = new GnaniSttProvider({
      apiKey: "test-gnani-key",
      apiUrl: url,
      model: "prisma-v3.0",
      sampleRate: 16000,
      idleTimeoutSec: 60,
    });

    await provider.startStream(
      { meetingId: "m-drop", languageCode: "en-IN", sampleRate: 16000 },
      {
        onTranscript: () => {},
        onError: (e) => errors.push(e),
      }
    );

    // Simulate abrupt server drop with non-1000 code
    for (const client of wss.clients) {
      client.close(1011, "Upstream dropped");
    }

    await new Promise((r) => setTimeout(r, 60));
    expect(errors.length).toBeGreaterThanOrEqual(1);
    expect(errors[0]).toBeInstanceOf(ProviderError);
  });
});
