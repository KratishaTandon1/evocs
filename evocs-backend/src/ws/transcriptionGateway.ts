import http from "http";
import WebSocket, { WebSocketServer } from "ws";
import { resolveUserIdFromHeaders } from "../middleware/auth";
import { IMeetingRepository } from "../repositories/meetingRepository";
import { TranscriptionService } from "../services/transcriptionService";
import { safeLogger } from "../utils/logger";

const WS_ROUTE_REGEX = /^\/ws\/meetings\/([^/]+)\/transcription\/?$/;

export function attachTranscriptionWebSocketGateway(
  server: http.Server,
  deps: {
    repo: IMeetingRepository;
    transcriptionService: TranscriptionService;
  }
) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", async (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || "/", "http://localhost");
      const match = reqUrl.pathname.match(WS_ROUTE_REGEX);
      if (!match) {
        socket.destroy();
        return;
      }

      const meetingId = decodeURIComponent(match[1]);
      const queryToken = reqUrl.searchParams.get("token");
      const queryUserId = reqUrl.searchParams.get("userId");
      const userId = resolveUserIdFromHeaders({
        authorization:
          req.headers.authorization ||
          (queryToken ? `Bearer ${queryToken}` : undefined),
        "x-user-id": req.headers["x-user-id"] || queryUserId || undefined,
      });

      if (!userId) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      const meeting = await deps.repo.findById(meetingId);
      if (!meeting) {
        socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
        socket.destroy();
        return;
      }

      if (meeting.ownerId !== userId) {
        socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (clientWs) => {
        wss.emit("connection", clientWs, req, { meetingId, userId });
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on(
    "connection",
    async (
      clientWs: WebSocket,
      req: http.IncomingMessage,
      ctx: { meetingId: string; userId: string }
    ) => {
      const { meetingId, userId } = ctx;
      const reqUrl = new URL(req.url || "/", "http://localhost");
      const language = reqUrl.searchParams.get("language") || undefined;
      let isStopping = false;

      const sendJson = (payload: Record<string, unknown>) => {
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify(payload));
        }
      };

      const onTranscript = (ev: { meetingId: string; segment: unknown }) => {
        if (ev.meetingId === meetingId) {
          sendJson({ event: "transcript", segment: ev.segment });
        }
      };
      const onStreamError = (ev: { meetingId: string; error: Error }) => {
        if (ev.meetingId === meetingId) {
          sendJson({ event: "error", message: ev.error.message });
        }
      };
      const onClosed = (ev: { meetingId: string }) => {
        if (ev.meetingId === meetingId) {
          sendJson({ event: "stopped", meetingId });
        }
      };

      deps.transcriptionService.on("transcript", onTranscript);
      deps.transcriptionService.on("stream_error", onStreamError);
      deps.transcriptionService.on("closed", onClosed);

      try {
        if (!deps.transcriptionService.hasActiveStream(meetingId)) {
          await deps.transcriptionService.startTranscription(meetingId, userId, {
            language,
          });
        }
        sendJson({ event: "ready", meetingId });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to initialize STT stream";
        safeLogger.error("WebSocket STT initialization failed", {
          meetingId,
          error: message,
        });
        sendJson({
          event: "error",
          message,
        });
        // Brief yield so the JSON error frame is delivered before the WebSocket close frame
        setTimeout(() => {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.close(1011, message.slice(0, 120));
          }
        }, 25);
      }

      clientWs.on("message", async (data, isBinary) => {
        try {
          if (isBinary) {
            const buf = Buffer.isBuffer(data)
              ? data
              : Buffer.from(data as ArrayBuffer);
            await deps.transcriptionService.pushAudioChunk(meetingId, userId, buf, 1);
            return;
          }

          const msg = JSON.parse(data.toString("utf8")) as {
            type?: string;
            data?: string;
            channels?: 1 | 2;
          };

          if (msg.type === "audio" && typeof msg.data === "string") {
            const audioBuf = Buffer.from(msg.data, "base64");
            await deps.transcriptionService.pushAudioChunk(
              meetingId,
              userId,
              audioBuf,
              msg.channels === 2 ? 2 : 1
            );
          } else if (msg.type === "stop") {
            if (isStopping) return;
            isStopping = true;
            // Flush ~600ms of quiet PCM16 silence so Gnani VAD finalizes any in-progress utterance
            if (deps.transcriptionService.hasActiveStream(meetingId)) {
              try {
                const silenceFrames = Buffer.alloc(16000 * 2 * 0.6); // 600ms @ 16kHz mono PCM16
                await deps.transcriptionService.pushAudioChunk(
                  meetingId,
                  userId,
                  silenceFrames,
                  1
                );
                await new Promise((r) => setTimeout(r, 650));
              } catch {
                // Ignore if stream already closed
              }
            }
            await deps.transcriptionService.stopTranscription(meetingId, userId);
            sendJson({ event: "stopped", meetingId });
            clientWs.close(1000, "Stopped by client");
          }
        } catch (err) {
          sendJson({
            event: "error",
            message: err instanceof Error ? err.message : "Audio stream error",
          });
        }
      });

      clientWs.on("close", async () => {
        deps.transcriptionService.off("transcript", onTranscript);
        deps.transcriptionService.off("stream_error", onStreamError);
        deps.transcriptionService.off("closed", onClosed);
        safeLogger.info("Client transcription WebSocket disconnected", {
          meetingId,
        });
      });
    }
  );

  return wss;
}
