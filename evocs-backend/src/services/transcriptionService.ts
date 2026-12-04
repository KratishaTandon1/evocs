import { EventEmitter } from "events";
import { IMeetingRepository } from "../repositories/meetingRepository";
import { TranscriptSegment } from "../types/domain";
import {
  ISpeakerDiarizationProvider,
  ISpeechToTextProvider,
  SttStreamSession,
} from "../types/providers";
import { SupportedSampleRate } from "../utils/audio";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../utils/errors";
import { safeLogger } from "../utils/logger";

export interface StartTranscriptionOptions {
  language?: string;
  sampleRate?: SupportedSampleRate;
  model?: string;
  format?: "verbatim" | "transcribe" | "codemix" | "transliterate";
}

export class TranscriptionService extends EventEmitter {
  private readonly activeStreams = new Map<string, SttStreamSession>();

  constructor(
    private readonly repo: IMeetingRepository,
    private readonly sttProvider: ISpeechToTextProvider,
    private readonly speakerProvider: ISpeakerDiarizationProvider
  ) {
    super();
  }

  private async getOwnedMeeting(meetingId: string, userId: string) {
    const meeting = await this.repo.findById(meetingId);
    if (!meeting) {
      throw new NotFoundError(`Meeting '${meetingId}' not found`);
    }
    if (meeting.ownerId !== userId) {
      throw new ForbiddenError();
    }
    return meeting;
  }

  async startTranscription(
    meetingId: string,
    userId: string,
    options: StartTranscriptionOptions = {}
  ) {
    const meeting = await this.getOwnedMeeting(meetingId, userId);

    const existing = this.activeStreams.get(meetingId);
    if (existing?.isOpen) {
      return {
        meetingId,
        sessionId: existing.sessionId,
        provider: this.sttProvider.providerName,
        supportsSpeakerDiarization: this.sttProvider.supportsSpeakerDiarization,
        status: "streaming" as const,
      };
    }

    await this.repo.updateRecording(meetingId, {
      transcriptionStatus: "connecting",
      lastError: null,
    });

    const languageCode = options.language || meeting.language || "en-IN";
    const sampleRate = options.sampleRate || meeting.recording.sampleRate || 16000;

    try {
      const session = await this.sttProvider.startStream(
        {
          meetingId,
          languageCode,
          sampleRate,
          model: options.model,
          format: options.format,
        },
        {
          onConnected: (meta) => {
            this.emit("connected", { meetingId, meta });
          },
          onProcessing: (meta) => {
            this.emit("processing", { meetingId, meta });
          },
          onTranscript: async (segment) => {
            const { segments } = await this.speakerProvider.assignSpeakers([
              segment,
            ]);
            const normalized = segments[0] || segment;
            await this.repo.appendTranscriptSegment(meetingId, normalized);
            this.emit("transcript", { meetingId, segment: normalized });
          },
          onError: async (err) => {
            await this.repo.updateRecording(meetingId, {
              transcriptionStatus: "error",
              lastError: err.message,
            });
            this.emit("stream_error", { meetingId, error: err });
          },
          onClose: async () => {
            this.activeStreams.delete(meetingId);
            const current = await this.repo.findById(meetingId);
            if (current && current.recording.transcriptionStatus !== "error") {
              await this.repo.updateRecording(meetingId, {
                transcriptionStatus: "stopped",
              });
            }
            this.emit("closed", { meetingId });
          },
        }
      );

      this.activeStreams.set(meetingId, session);
      await this.repo.updateRecording(meetingId, {
        transcriptionStatus: "streaming",
        language: languageCode,
        sampleRate,
      });

      safeLogger.info("Live transcription stream started", {
        meetingId,
        provider: this.sttProvider.providerName,
        languageCode,
        sampleRate,
      });

      return {
        meetingId,
        sessionId: session.sessionId,
        provider: this.sttProvider.providerName,
        supportsSpeakerDiarization: this.sttProvider.supportsSpeakerDiarization,
        status: "streaming" as const,
      };
    } catch (err) {
      await this.repo.updateRecording(meetingId, {
        transcriptionStatus: "error",
        lastError: err instanceof Error ? err.message : "Failed to start STT",
      });
      throw err;
    }
  }

  async pushAudioChunk(
    meetingId: string,
    userId: string,
    chunk: Buffer,
    channels: 1 | 2 = 1
  ) {
    const meeting = await this.getOwnedMeeting(meetingId, userId);
    const session = this.activeStreams.get(meetingId);
    if (!session || !session.isOpen) {
      throw new ValidationError(
        "No active transcription stream for this meeting. Start transcription first."
      );
    }

    session.sendAudio(chunk, channels);
    await this.repo.updateRecording(meetingId, {
      bytesStreamed: meeting.recording.bytesStreamed + chunk.byteLength,
    });
  }

  async stopTranscription(meetingId: string, userId: string) {
    await this.getOwnedMeeting(meetingId, userId);
    const session = this.activeStreams.get(meetingId);
    if (session) {
      await session.close();
      this.activeStreams.delete(meetingId);
    }
    const updated = await this.repo.updateRecording(meetingId, {
      transcriptionStatus: "stopped",
    });

    safeLogger.info("Live transcription stream stopped", { meetingId });
    return {
      meetingId,
      status: updated?.recording.transcriptionStatus || "stopped",
    };
  }

  async getTranscripts(
    meetingId: string,
    userId: string
  ): Promise<TranscriptSegment[]> {
    const meeting = await this.getOwnedMeeting(meetingId, userId);
    return meeting.transcripts;
  }

  hasActiveStream(meetingId: string): boolean {
    return Boolean(this.activeStreams.get(meetingId)?.isOpen);
  }
}
