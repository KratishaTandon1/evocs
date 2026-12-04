import { IMeetingRepository } from "../repositories/meetingRepository";
import { Meeting, RecordingSession } from "../types/domain";
import { SupportedSampleRate } from "../utils/audio";
import { ForbiddenError, NotFoundError, ValidationError } from "../utils/errors";
import { safeLogger } from "../utils/logger";

export interface StartRecordingOptions {
  title?: string;
  language?: string;
  source?: "microphone" | "browser-tab";
  sampleRate?: SupportedSampleRate;
}

export class RecordingService {
  constructor(private readonly repo: IMeetingRepository) {}

  async getOwnedMeeting(meetingId: string, userId: string): Promise<Meeting> {
    const meeting = await this.repo.findById(meetingId);
    if (!meeting) {
      throw new NotFoundError(`Meeting '${meetingId}' not found`);
    }
    if (meeting.ownerId !== userId) {
      throw new ForbiddenError();
    }
    return meeting;
  }

  async createOrEnsureMeeting(
    meetingId: string,
    userId: string,
    options: StartRecordingOptions = {}
  ): Promise<Meeting> {
    const existing = await this.repo.findById(meetingId);
    if (existing) {
      if (existing.ownerId !== userId) {
        throw new ForbiddenError();
      }
      return existing;
    }
    return this.repo.create({
      id: meetingId,
      ownerId: userId,
      title: options.title?.trim() || `Meeting ${meetingId}`,
      language: options.language?.trim() || "en-IN",
      source: options.source || "microphone",
      sampleRate: options.sampleRate || 16000,
    });
  }

  async startRecording(
    meetingId: string,
    userId: string,
    options: StartRecordingOptions = {}
  ): Promise<RecordingSession> {
    const meeting = await this.createOrEnsureMeeting(meetingId, userId, options);

    if (meeting.recording.status === "recording") {
      throw new ValidationError("Recording is already active for this meeting.");
    }

    const updated = await this.repo.updateRecording(meetingId, {
      status: "recording",
      source: options.source || meeting.recording.source,
      language: options.language || meeting.recording.language,
      sampleRate: options.sampleRate || meeting.recording.sampleRate,
      startedAt: new Date().toISOString(),
      stoppedAt: null,
      lastError: null,
    });

    safeLogger.info("Recording started", { meetingId, userId });
    return updated!.recording;
  }

  async stopRecording(
    meetingId: string,
    userId: string
  ): Promise<RecordingSession> {
    await this.getOwnedMeeting(meetingId, userId);

    const updated = await this.repo.updateRecording(meetingId, {
      status: "stopped",
      stoppedAt: new Date().toISOString(),
    });

    safeLogger.info("Recording stopped", { meetingId, userId });
    return updated!.recording;
  }

  async getStatus(
    meetingId: string,
    userId: string
  ): Promise<RecordingSession> {
    const meeting = await this.getOwnedMeeting(meetingId, userId);
    return meeting.recording;
  }
}
