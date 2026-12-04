import http from "http";
import request from "supertest";
import { describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createEvocsBackendApp } from "../src/app";
import {
  IMeetingIntelligenceProvider,
  ISpeechToTextProvider,
  SttStreamCallbacks,
  SttStreamConfig,
  SttStreamSession,
} from "../src/types/providers";
import { safeLogger } from "../src/utils/logger";
import { attachTranscriptionWebSocketGateway } from "../src/ws/transcriptionGateway";

function createMockSttProvider(): ISpeechToTextProvider {
  return {
    providerName: "gnani-mock",
    supportsSpeakerDiarization: false,
    async startStream(
      config: SttStreamConfig,
      callbacks: SttStreamCallbacks
    ): Promise<SttStreamSession> {
      let open = true;
      let count = 0;
      return {
        sessionId: "mock-stt-session",
        get isOpen() {
          return open;
        },
        sendAudio(chunk: Buffer) {
          count += 1;
          callbacks.onTranscript({
            id: `seg-${count}`,
            meetingId: config.meetingId,
            segmentIndex: count,
            text: `Transcribed ${chunk.byteLength} bytes in ${config.languageCode}`,
            timestamp: "2026-12-04T10:32:04.000Z",
            elapsedMs: count * 1000,
            speakerLabel: "Unassigned",
            provider: "gnani-mock",
          });
        },
        async close() {
          open = false;
        },
      };
    },
  };
}

function createMockAiProvider(): IMeetingIntelligenceProvider {
  return {
    providerName: "adaption-mock",
    async generateStructuredNotes(input) {
      return {
        meetingId: input.meetingId,
        overview: `Summary for ${input.title}`,
        keyPoints: ["Discussed audio pipeline"],
        decisions: [],
        actionItems: [],
        suggestedParticipants: [],
        uncertainOrMissingInfo: [],
        model: "qwen3.5-397b",
        generatedAt: "2026-12-04T10:35:00.000Z",
      };
    },
    async answerQuestion(input) {
      return {
        meetingId: input.meetingId,
        question: input.question,
        answer: "Audio pipeline was discussed.",
        groundedInTranscript: true,
        evidenceQuotes: [input.transcripts[0]?.text || ""],
        uncertaintyNote: null,
        model: "qwen3.5-397b",
        answeredAt: "2026-12-04T10:36:00.000Z",
      };
    },
  };
}

describe("EVOCS Backend API & Security Integration Tests (Mocked Providers)", () => {
  it("supports all recording, transcription, notes, and Q&A endpoints and enforces meeting ownership", async () => {
    const { app } = createEvocsBackendApp({
      sttProvider: createMockSttProvider(),
      aiProvider: createMockAiProvider(),
    });

    // 1. Unauthenticated request blocked with 401
    const unauth = await request(app).get("/api/recordings/mtg-1/status");
    expect(unauth.status).toBe(401);

    // 2. Owner starts & checks & stops recording
    const startRec = await request(app)
      .post("/api/recordings/mtg-1/start")
      .set("Authorization", "Bearer user:owner-1")
      .send({ title: "Backend Sync", language: "en-IN", sampleRate: 16000 });
    expect(startRec.status).toBe(200);
    expect(startRec.body.data.status).toBe("recording");

    const statusRec = await request(app)
      .get("/api/recordings/mtg-1/status")
      .set("Authorization", "Bearer user:owner-1");
    expect(statusRec.status).toBe(200);
    expect(statusRec.body.data.meetingId).toBe("mtg-1");

    // 3. Another user is forbidden from accessing owner-1's meeting (403)
    const forbidden = await request(app)
      .get("/api/recordings/mtg-1/status")
      .set("Authorization", "Bearer user:intruder-2");
    expect(forbidden.status).toBe(403);

    // 4. Start & stop transcription
    const startStt = await request(app)
      .post("/api/meetings/mtg-1/transcription/start")
      .set("Authorization", "Bearer user:owner-1")
      .send({ language: "hi-IN" });
    expect(startStt.status).toBe(200);
    expect(startStt.body.data.status).toBe("streaming");

    const stopStt = await request(app)
      .post("/api/meetings/mtg-1/transcription/stop")
      .set("Authorization", "Bearer user:owner-1");
    expect(stopStt.status).toBe(200);
    expect(stopStt.body.data.status).toBe("stopped");

    const stopRec = await request(app)
      .post("/api/recordings/mtg-1/stop")
      .set("Authorization", "Bearer user:owner-1");
    expect(stopRec.status).toBe(200);
    expect(stopRec.body.data.status).toBe("stopped");

    const listTranscripts = await request(app)
      .get("/api/meetings/mtg-1/transcripts")
      .set("Authorization", "Bearer user:owner-1");
    expect(listTranscripts.status).toBe(200);
    expect(Array.isArray(listTranscripts.body.data.transcripts)).toBe(true);
  });

  it("streams binary audio over WebSocket gateway and enables generate-notes, summary, and ask", async () => {
    const { app, repo, transcriptionService } = createEvocsBackendApp({
      sttProvider: createMockSttProvider(),
      aiProvider: createMockAiProvider(),
    });

    await repo.create({
      id: "mtg-ws-1",
      ownerId: "owner-1",
      title: "WS Audio Test",
      language: "en-IN",
    });

    const server = http.createServer(app);
    attachTranscriptionWebSocketGateway(server, { repo, transcriptionService });
    await new Promise<void>((res) => server.listen(0, "127.0.0.1", () => res()));
    const port = (server.address() as { port: number }).port;

    try {
      const wsEvents: Array<{ event: string; segment?: { text: string } }> = [];
      await new Promise<void>((resolve, reject) => {
        // Test browser-compatible ?token= query parameter authentication
        const client = new WebSocket(
          `ws://127.0.0.1:${port}/ws/meetings/mtg-ws-1/transcription?token=${encodeURIComponent(
            "user:owner-1"
          )}`
        );
        client.on("error", reject);
        client.on("message", (raw) => {
          const msg = JSON.parse(raw.toString("utf8"));
          wsEvents.push(msg);
          if (msg.event === "ready") {
            client.send(Buffer.alloc(640), { binary: true });
          } else if (msg.event === "transcript") {
            client.send(JSON.stringify({ type: "stop" }));
          } else if (msg.event === "stopped") {
            client.close();
            resolve();
          }
        });
      });

      expect(wsEvents.some((e) => e.event === "transcript")).toBe(true);

      const detailRes = await request(app)
        .get("/api/meetings/mtg-ws-1")
        .set("Authorization", "Bearer user:owner-1");
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.meeting.id).toBe("mtg-ws-1");

      const notesRes = await request(app)
        .post("/api/meetings/mtg-ws-1/generate-notes")
        .set("Authorization", "Bearer user:owner-1");
      expect(notesRes.status).toBe(200);
      expect(notesRes.body.data.overview).toBe("Summary for WS Audio Test");

      const summaryRes = await request(app)
        .get("/api/meetings/mtg-ws-1/summary")
        .set("Authorization", "Bearer user:owner-1");
      expect(summaryRes.status).toBe(200);
      expect(summaryRes.body.data.model).toBe("qwen3.5-397b");

      const askRes = await request(app)
        .post("/api/meetings/mtg-ws-1/ask")
        .set("Authorization", "Bearer user:owner-1")
        .send({ question: "What was discussed?" });
      expect(askRes.status).toBe(200);
      expect(askRes.body.data.groundedInTranscript).toBe(true);
    } finally {
      await new Promise<void>((res) => server.close(() => res()));
    }
  });

  it("propagates specific STT initialization error (e.g., missing GNANI_API_KEY) over WebSocket", async () => {
    const { app, repo, transcriptionService } = createEvocsBackendApp({
      config: {
        port: 0,
        nodeEnv: "test",
        frontendUrl: "http://localhost:3000",
        databaseUrl: "",
        gnani: {
          apiKey: "",
          apiUrl: "wss://api.vachana.ai/stt/v3/stream",
          model: "prisma-v3.0",
          sampleRate: 16000,
          idleTimeoutSec: 60,
        },
        adaption: {
          apiKey: "",
          apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
          model: "qwen3.5-397b",
          timeoutMs: 5000,
        },
      },
    });

    await repo.create({
      id: "mtg-no-key",
      ownerId: "owner-1",
      title: "Missing Key Test",
      language: "en-IN",
    });

    const server = http.createServer(app);
    attachTranscriptionWebSocketGateway(server, { repo, transcriptionService });
    await new Promise<void>((res) => server.listen(0, "127.0.0.1", () => res()));
    const port = (server.address() as { port: number }).port;

    try {
      const received = await new Promise<{ event?: string; message?: string }>(
        (resolve, reject) => {
          const client = new WebSocket(
            `ws://127.0.0.1:${port}/ws/meetings/mtg-no-key/transcription?token=${encodeURIComponent(
              "user:owner-1"
            )}`
          );
          client.on("error", reject);
          client.on("message", (raw) => {
            const msg = JSON.parse(raw.toString("utf8"));
            if (msg.event === "error") {
              client.close();
              resolve(msg);
            }
          });
        }
      );

      expect(received.event).toBe("error");
      expect(received.message).toContain("GNANI_API_KEY is missing");
    } finally {
      await new Promise<void>((res) => server.close(() => res()));
    }
  });

  it("redacts API keys, tokens, audio, and transcript text in safeLogger", () => {
    const sanitized = safeLogger.sanitize({
      apiKey: "secret-123",
      authorization: "Bearer pt_live_secret_token",
      transcript: "Confidential board discussion",
      audio: Buffer.from([1, 2, 3, 4]),
      meetingId: "mtg-1",
    }) as Record<string, unknown>;

    expect(sanitized.apiKey).toBe("[REDACTED]");
    expect(sanitized.authorization).toBe("[REDACTED]");
    expect(sanitized.transcript).toBe("[REDACTED]");
    expect(sanitized.audio).toBe("[REDACTED]");
    expect(sanitized.meetingId).toBe("mtg-1");
  });

  it("deduplicates concurrent generate-notes requests for the same meeting", async () => {
    let aiCallCount = 0;
    const slowAiProvider: IMeetingIntelligenceProvider = {
      providerName: "adaption-mock",
      async generateStructuredNotes(input) {
        aiCallCount += 1;
        await new Promise((r) => setTimeout(r, 80));
        return {
          meetingId: input.meetingId,
          overview: "Deduplicated summary",
          keyPoints: ["One AI call"],
          decisions: [],
          actionItems: [],
          suggestedParticipants: [],
          uncertainOrMissingInfo: [],
          model: "qwen3.5-397b",
          generatedAt: new Date().toISOString(),
        };
      },
      async answerQuestion() {
        throw new Error("Not used");
      },
    };

    const { app, repo } = createEvocsBackendApp({ aiProvider: slowAiProvider });
    await repo.create({
      id: "mtg-dedup",
      ownerId: "owner-1",
      title: "Dedup Sync",
      language: "en-IN",
    });
    await repo.appendTranscriptSegment("mtg-dedup", {
      id: "seg-1",
      meetingId: "mtg-dedup",
      segmentIndex: 1,
      text: "Let's test deduplication.",
      timestamp: "2026-12-04T10:00:00.000Z",
      elapsedMs: 0,
      speakerLabel: "Unassigned",
      provider: "gnani",
    });

    const [res1, res2] = await Promise.all([
      request(app)
        .post("/api/meetings/mtg-dedup/generate-notes")
        .set("Authorization", "Bearer user:owner-1"),
      request(app)
        .post("/api/meetings/mtg-dedup/generate-notes")
        .set("Authorization", "Bearer user:owner-1"),
    ]);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(aiCallCount).toBe(1);
    expect(res1.body.data.overview).toBe("Deduplicated summary");
    expect(res2.body.data.overview).toBe("Deduplicated summary");
  });
});
