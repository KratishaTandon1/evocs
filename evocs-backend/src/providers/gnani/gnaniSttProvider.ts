import crypto from "crypto";
import fs from "fs";
import WebSocket from "ws";
import { BackendEnvConfig, envConfig } from "../../config/env";
import { TranscriptSegment } from "../../types/domain";
import {
  ISpeechToTextProvider,
  SttStreamCallbacks,
  SttStreamConfig,
  SttStreamSession,
} from "../../types/providers";
import { chunkPcmBuffer, preparePcm16MonoForGnani } from "../../utils/audio";
import {
  MissingCredentialError,
  ProviderError,
  ProviderTimeoutError,
} from "../../utils/errors";
import { safeLogger } from "../../utils/logger";

/**
 * Documented Gnani /stt/v3/stream server JSON event shape.
 */
interface GnaniStreamEventPayload {
  event?: "connected" | "processing" | "transcript" | "error" | string;
  type?: "connected" | "processing" | "speech_start" | "transcript" | "error" | string;
  text?: string;
  segment_index?: number;
  segment_id?: string;
  audio_duration_ms?: number;
  latency?: number;
  timestamp?: string;
  detected_language_code?: string;
  error?: string;
  message?: string;
}

const LANGUAGE_MAP: Record<string, string> = {
  "english (india)": "en-IN",
  "english (us)": "en-IN",
  "english (uk)": "en-IN",
  english: "en-IN",
  hindi: "hi-IN",
  tamil: "ta-IN",
  telugu: "te-IN",
  kannada: "kn-IN",
  malayalam: "ml-IN",
  marathi: "mr-IN",
  bengali: "bn-IN",
  gujarati: "gu-IN",
  punjabi: "pa-IN",
  auto: "indic-auto",
};

export function normalizeGnaniLanguageCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "indic-auto";
  const mapped = LANGUAGE_MAP[trimmed.toLowerCase()];
  if (mapped) return mapped;
  // Pass through explicit BCP-47 / Gnani language codes (e.g. "hi-IN", "en-IN", "indic-auto")
  return trimmed;
}

export class GnaniSttProvider implements ISpeechToTextProvider {
  readonly providerName = "gnani";
  // Gnani /stt/v3/stream returns utterance text/timestamps without speaker diarization labels
  readonly supportsSpeakerDiarization = false;

  private readonly config: BackendEnvConfig["gnani"];
  private readonly connectTimeoutMs: number;

  constructor(
    gnaniConfig: BackendEnvConfig["gnani"] = envConfig.gnani,
    connectTimeoutMs = 10000
  ) {
    this.config = gnaniConfig;
    this.connectTimeoutMs = connectTimeoutMs;
  }

  async startStream(
    streamConfig: SttStreamConfig,
    callbacks: SttStreamCallbacks
  ): Promise<SttStreamSession> {
    if (!this.config.apiKey) {
      throw new MissingCredentialError("Gnani AI", "GNANI_API_KEY");
    }
    if (!this.config.apiUrl) {
      throw new MissingCredentialError("Gnani AI", "GNANI_API_URL");
    }

    const requestId = streamConfig.requestId || crypto.randomUUID();
    const sampleRate = streamConfig.sampleRate || this.config.sampleRate;
    const languageCode = normalizeGnaniLanguageCode(streamConfig.languageCode);
    const model = streamConfig.model || this.config.model;
    const idleTimeoutSec =
      streamConfig.idleTimeoutSec || this.config.idleTimeoutSec;

    const headers: Record<string, string> = {
      "x-api-key-id": this.config.apiKey,
      model,
      language_code: languageCode,
      format: streamConfig.format || "transcribe",
      "x-sample-rate": String(sampleRate),
      "x-idle-timeout-sec": String(idleTimeoutSec),
      "x-api-request-id": requestId,
    };

    const wsOptions: WebSocket.ClientOptions = {
      headers,
      handshakeTimeout: this.connectTimeoutMs,
    };

    if (this.config.caCertPath) {
      wsOptions.ca = fs.readFileSync(this.config.caCertPath);
    }

    const ws = new WebSocket(this.config.apiUrl, wsOptions);

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        ws.terminate();
        reject(new ProviderTimeoutError("Gnani AI", this.connectTimeoutMs));
      }, this.connectTimeoutMs);

      ws.once("open", () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        safeLogger.info("Gnani STT WebSocket connected", {
          meetingId: streamConfig.meetingId,
          requestId,
          sampleRate,
          languageCode,
          model,
        });
        resolve();
      });

      ws.once("unexpected-response", (_req, res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const status = res.statusCode || 502;
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const bodyText = Buffer.concat(chunks).toString("utf8").trim();
          const suffix = bodyText ? ` — ${bodyText.slice(0, 180)}` : "";
          reject(
            new ProviderError(
              "Gnani AI",
              `WebSocket handshake rejected with HTTP ${status}${suffix}`,
              status >= 400 && status < 500 ? 401 : 502
            )
          );
        });
        res.on("error", () => {
          reject(
            new ProviderError(
              "Gnani AI",
              `WebSocket handshake rejected with HTTP ${status}`,
              status >= 400 && status < 500 ? 401 : 502
            )
          );
        });
      });

      ws.once("error", (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(
          new ProviderError("Gnani AI", err.message || "WebSocket connection failed")
        );
      });
    });

    const sessionStartMs = Date.now();
    let cumulativeAudioMs = 0;
    let fallbackIndex = 0;
    let isClosingGracefully = false;

    ws.on("message", (raw) => {
      try {
        const text = typeof raw === "string" ? raw : raw.toString("utf8");
        const payload = JSON.parse(text) as GnaniStreamEventPayload;
        const eventType = payload.event || payload.type;

        if (eventType === "connected") {
          callbacks.onConnected?.(payload as Record<string, unknown>);
          return;
        }

        if (eventType === "processing") {
          callbacks.onProcessing?.(payload as Record<string, unknown>);
          return;
        }

        if (eventType === "error" || payload.error) {
          callbacks.onError(
            new ProviderError(
              "Gnani AI",
              payload.error || payload.message || "Streaming transcription error"
            )
          );
          return;
        }

        // Normalize transcript utterance into TranscriptSegment
        if (
          eventType === "transcript" ||
          (typeof payload.text === "string" && payload.text.trim().length > 0)
        ) {
          const transcriptText = (payload.text || "").trim();
          if (!transcriptText) return;

          fallbackIndex += 1;
          const segmentIndex =
            typeof payload.segment_index === "number"
              ? payload.segment_index
              : fallbackIndex;

          const durationMs =
            typeof payload.audio_duration_ms === "number"
              ? payload.audio_duration_ms
              : undefined;

          const elapsedMs =
            durationMs !== undefined
              ? cumulativeAudioMs
              : Date.now() - sessionStartMs;

          if (durationMs !== undefined) {
            cumulativeAudioMs += durationMs;
          }

          const segment: TranscriptSegment = {
            id: payload.segment_id || `gnani-${requestId}-${segmentIndex}`,
            meetingId: streamConfig.meetingId,
            segmentIndex,
            text: transcriptText,
            // Preserve provider UTC timestamp when present
            timestamp: payload.timestamp || new Date().toISOString(),
            elapsedMs,
            durationMs,
            detectedLanguageCode: payload.detected_language_code,
            speakerLabel: "Unassigned",
            provider: this.providerName,
          };

          callbacks.onTranscript(segment);
        }
      } catch (err) {
        callbacks.onError(
          new ProviderError(
            "Gnani AI",
            err instanceof Error
              ? `Invalid JSON event from Gnani stream: ${err.message}`
              : "Invalid JSON event from Gnani stream"
          )
        );
      }
    });

    ws.on("error", (err) => {
      safeLogger.error("Gnani STT stream error", {
        meetingId: streamConfig.meetingId,
        requestId,
        error: err.message,
      });
      callbacks.onError(
        new ProviderError("Gnani AI", err.message || "Stream error")
      );
    });

    ws.on("close", (code, reasonBuf) => {
      const reason = reasonBuf.toString("utf8");
      if (!isClosingGracefully && code !== 1000 && code !== 1005) {
        callbacks.onError(
          new ProviderError(
            "Gnani AI",
            `Stream interrupted unexpectedly (code=${code}${reason ? `, reason=${reason}` : ""})`,
            502,
            "STREAM_INTERRUPTED"
          )
        );
      }
      callbacks.onClose?.(code, reason);
    });

    return {
      sessionId: requestId,
      get isOpen() {
        return ws.readyState === WebSocket.OPEN;
      },
      sendAudio(chunk: Buffer, channels: 1 | 2 = 1) {
        if (ws.readyState !== WebSocket.OPEN) {
          throw new ProviderError(
            "Gnani AI",
            "Cannot send audio: WebSocket stream is not open",
            409,
            "STREAM_CLOSED"
          );
        }

        const prepared = preparePcm16MonoForGnani(chunk, sampleRate, channels);
        if (prepared.sampleRate !== sampleRate) {
          throw new ProviderError(
            "Gnani AI",
            `Audio sample rate (${prepared.sampleRate}Hz) does not match active Gnani stream (${sampleRate}Hz).`,
            400,
            "SAMPLE_RATE_MISMATCH"
          );
        }

        // Stream steady 1024-byte PCM16 frames per Gnani v3 documentation
        const frames = chunkPcmBuffer(prepared.pcm, 1024);
        for (const frame of frames) {
          ws.send(frame, { binary: true });
        }
      },
      async close() {
        if (
          ws.readyState === WebSocket.CLOSED ||
          ws.readyState === WebSocket.CLOSING
        ) {
          return;
        }
        isClosingGracefully = true;
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => {
            ws.terminate();
            resolve();
          }, 3000);
          ws.once("close", () => {
            clearTimeout(timeout);
            resolve();
          });
          ws.close(1000, "Client closed recording session");
        });
      },
    };
  }
}
