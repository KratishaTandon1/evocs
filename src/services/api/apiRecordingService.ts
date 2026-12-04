import { ApiResponse } from "@/types/api";
import {
  LiveSessionResult,
  Meeting,
  RecordingConfig,
  RecordingSession,
  Speaker,
  TranscriptSegment,
} from "@/types/meeting";
import { apiClient, ApiClientError } from "../apiClient";
import {
  BackendTranscriptionSocket,
  BackendTranscriptionStreamCallbacks,
  IRecordingService,
} from "../contracts";
import {
  BackendMeeting,
  BackendMeetingSummary,
  BackendTranscriptSegment,
  mapBackendMeetingToFrontend,
  mapBackendSegmentToFrontend,
} from "./mappers";

interface BackendRecordingSessionDto {
  meetingId: string;
  ownerId: string;
  status: "idle" | "recording" | "paused" | "stopped";
  transcriptionStatus: "idle" | "connecting" | "streaming" | "stopped" | "error";
  source: "microphone" | "browser-tab";
  language: string;
  sampleRate: number;
  startedAt: string | null;
  stoppedAt: string | null;
  bytesStreamed: number;
  lastError: string | null;
}

/**
 * REST + WebSocket adapter aligned with EVOCS Backend (`evocs-backend`):
 * - POST /api/meetings
 * - POST /api/recordings/:meetingId/start
 * - WS   /ws/meetings/:meetingId/transcription
 * - POST /api/meetings/:meetingId/transcription/stop
 * - POST /api/recordings/:meetingId/stop
 * - POST /api/meetings/:meetingId/generate-notes
 */
export class ApiRecordingService implements IRecordingService {
  private readonly inFlightNotes = new Map<string, Promise<Meeting>>();
  getDefaultConfig(): RecordingConfig {
    return {
      title: "Project Progress & Deployment Sync",
      description: "",
      language: "English (US)",
      source: "microphone",
      deviceLabel: "System Default Microphone",
      participants: [],
      mode: "live",
    };
  }

  getDefaultSpeakers(): Speaker[] {
    return [];
  }

  getSimulatedTranscriptScript(): Omit<TranscriptSegment, "isHighlighted">[] {
    return [];
  }

  async createSession(config: RecordingConfig): Promise<RecordingSession> {
    // 1. Create meeting record in backend
    const createdRes = await apiClient.post<
      ApiResponse<{ meeting: BackendMeeting }>
    >("/meetings", {
      title: config.title.trim() || "Live Microphone Meeting",
      language: config.language || "en-IN",
      source: config.source,
      sampleRate: 16000,
    });

    const meetingId = createdRes.data.meeting.id;

    // 2. Start recording session in backend
    const recRes = await apiClient.post<ApiResponse<BackendRecordingSessionDto>>(
      `/recordings/${encodeURIComponent(meetingId)}/start`,
      {
        title: config.title.trim() || "Live Microphone Meeting",
        language: config.language || "en-IN",
        source: config.source,
        sampleRate: 16000,
      }
    );

    return {
      id: meetingId,
      config,
      status: recRes.data.status === "recording" ? "recording" : "idle",
      elapsedSeconds: 0,
      startedAt: recRes.data.startedAt || new Date().toISOString(),
      speakers: [],
      transcript: [],
      highlights: [],
      isSimulated: false,
    };
  }

  async connectLiveTranscription(
    meetingId: string,
    language: string,
    callbacks: BackendTranscriptionStreamCallbacks
  ): Promise<BackendTranscriptionSocket> {
    const token = apiClient.getAccessToken();
    const tokenQuery = token ? `&token=${encodeURIComponent(token)}` : "";
    const wsUrl = apiClient.getWebSocketUrl(
      `/ws/meetings/${encodeURIComponent(meetingId)}/transcription?language=${encodeURIComponent(language)}${tokenQuery}`
    );

    const socket = new WebSocket(wsUrl);
    socket.binaryType = "arraybuffer";
    let stoppedResolve: (() => void) | null = null;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        socket.close();
        reject(
          new ApiClientError(
            "Timed out connecting to backend transcription WebSocket.",
            504,
            "WS_TIMEOUT"
          )
        );
      }, 8000);

      socket.onopen = () => {
        // Wait for backend "ready" or "error" event so we never show Connected if Gnani handshake failed
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(String(event.data)) as {
            event?: string;
            message?: string;
            segment?: BackendTranscriptSegment;
          };

          if (payload.event === "ready") {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              callbacks.onReady?.();
              resolve();
            }
            return;
          }

          if (payload.event === "error") {
            const err = new ApiClientError(
              payload.message || "Backend transcription stream error",
              502,
              "TRANSCRIPTION_ERROR"
            );
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              reject(err);
            } else {
              callbacks.onError(err);
            }
            return;
          }

          if (payload.event === "transcript" && payload.segment) {
            callbacks.onTranscript(mapBackendSegmentToFrontend(payload.segment));
            return;
          }

          if (payload.event === "stopped") {
            callbacks.onStopped?.();
            stoppedResolve?.();
            stoppedResolve = null;
          }
        } catch {
          // Ignore malformed frame
        }
      };

      socket.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(
            new ApiClientError(
              "Failed to connect to backend transcription WebSocket (check backend server & WebSocket auth).",
              502,
              "WS_CONNECTION_FAILED"
            )
          );
        } else {
          callbacks.onError(
            new ApiClientError("WebSocket connection error.", 502, "WS_ERROR")
          );
        }
      };

      socket.onclose = (ev) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(
            new ApiClientError(
              ev.reason ||
                `Backend rejected WebSocket connection (code ${ev.code}). Note: browser WebSockets cannot send Authorization headers unless the backend accepts a query token.`,
              401,
              "WS_HANDSHAKE_REJECTED"
            )
          );
        } else if (ev.code !== 1000 && ev.code !== 1005) {
          callbacks.onError(
            new ApiClientError(
              ev.reason || `Transcription stream closed unexpectedly (code ${ev.code})`,
              502,
              "WS_CLOSED"
            )
          );
        }
      };
    });

    return {
      get isOpen() {
        return socket.readyState === WebSocket.OPEN;
      },
      sendPcmChunk(pcm16Mono: ArrayBuffer | Uint8Array) {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(pcm16Mono);
        }
      },
      async stopAndClose() {
        if (socket.readyState === WebSocket.OPEN) {
          await new Promise<void>((resolve) => {
            const timer = setTimeout(() => {
              stoppedResolve = null;
              if (socket.readyState === WebSocket.OPEN) {
                socket.close(1000, "Client timeout after stop");
              }
              resolve();
            }, 2500);
            stoppedResolve = () => {
              clearTimeout(timer);
              resolve();
            };
            socket.send(JSON.stringify({ type: "stop" }));
          });
        } else if (socket.readyState === WebSocket.CONNECTING) {
          socket.close();
        }
      },
    };
  }

  async stopLiveRecording(meetingId: string): Promise<void> {
    await Promise.allSettled([
      apiClient.post(`/meetings/${encodeURIComponent(meetingId)}/transcription/stop`),
      apiClient.post(`/recordings/${encodeURIComponent(meetingId)}/stop`),
    ]);
  }

  async generateNotesForMeeting(
    meetingId: string,
    existingMeeting?: Meeting
  ): Promise<Meeting> {
    const inFlight = this.inFlightNotes.get(meetingId);
    if (inFlight) {
      return inFlight;
    }

    const task = (async () => {
      const summaryRes = await apiClient.post<ApiResponse<BackendMeetingSummary>>(
        `/meetings/${encodeURIComponent(meetingId)}/generate-notes`
      );

      const transcriptsRes = await apiClient
        .get<ApiResponse<{ transcripts: BackendTranscriptSegment[] }>>(
          `/meetings/${encodeURIComponent(meetingId)}/transcripts`
        )
        .catch(() => null);

      const fallbackTranscripts: BackendTranscriptSegment[] = (
        existingMeeting?.transcript || []
      ).map((t, idx) => ({
        id: t.id,
        meetingId,
        segmentIndex: idx + 1,
        text: t.text,
        timestamp: t.timestamp,
        elapsedMs: t.elapsedSeconds * 1000,
        speakerLabel: t.speakerLabel,
        provider: "gnani",
      }));

      const backendTranscripts: BackendTranscriptSegment[] =
        transcriptsRes?.data?.transcripts || fallbackTranscripts;

      return mapBackendMeetingToFrontend(
        {
          id: meetingId,
          ownerId: "",
          title: existingMeeting?.title || "Live Microphone Meeting",
          language: existingMeeting?.language || "English (US)",
          recording: {
            meetingId,
            ownerId: "",
            status: "stopped",
            transcriptionStatus: "stopped",
            source: existingMeeting?.source || "microphone",
            language: existingMeeting?.language || "English (US)",
            sampleRate: 16000,
            startedAt: null,
            stoppedAt: null,
            bytesStreamed: 0,
            lastError: null,
          },
          transcripts: backendTranscripts,
          summary: summaryRes.data,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        existingMeeting?.highlights || []
      );
    })().finally(() => {
      this.inFlightNotes.delete(meetingId);
    });

    this.inFlightNotes.set(meetingId, task);
    return task;
  }

  async finalizeSession(result: LiveSessionResult): Promise<Meeting> {
    if (!result.meetingId) {
      throw new ApiClientError(
        "Missing backend meetingId for AI note generation.",
        400,
        "MISSING_MEETING_ID"
      );
    }

    const meetingId = result.meetingId;
    const inFlight = this.inFlightNotes.get(meetingId);
    if (inFlight) {
      return inFlight;
    }

    const task = (async () => {
      await this.stopLiveRecording(meetingId);

      const summaryRes = await apiClient.post<ApiResponse<BackendMeetingSummary>>(
        `/meetings/${encodeURIComponent(meetingId)}/generate-notes`
      );

      const transcriptsRes = await apiClient
        .get<ApiResponse<{ transcripts: BackendTranscriptSegment[] }>>(
          `/meetings/${encodeURIComponent(meetingId)}/transcripts`
        )
        .catch(() => null);

      const backendTranscripts: BackendTranscriptSegment[] =
        transcriptsRes?.data?.transcripts ||
        result.transcript.map((t, idx) => ({
          id: t.id,
          meetingId,
          segmentIndex: idx + 1,
          text: t.text,
          timestamp: t.timestamp,
          elapsedMs: t.elapsedSeconds * 1000,
          speakerLabel: t.speakerLabel,
          provider: "gnani",
        }));

      return mapBackendMeetingToFrontend(
        {
          id: meetingId,
          ownerId: "",
          title: result.config.title || "Live Microphone Meeting",
          language: result.config.language,
          recording: {
            meetingId,
            ownerId: "",
            status: "stopped",
            transcriptionStatus: "stopped",
            source: result.config.source,
            language: result.config.language,
            sampleRate: 16000,
            startedAt: null,
            stoppedAt: null,
            bytesStreamed: 0,
            lastError: null,
          },
          transcripts: backendTranscripts,
          summary: summaryRes.data,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        result.highlights
      );
    })().finally(() => {
      this.inFlightNotes.delete(meetingId);
    });

    this.inFlightNotes.set(meetingId, task);
    return task;
  }
}
