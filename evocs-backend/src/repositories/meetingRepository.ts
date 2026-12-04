import {
  Meeting,
  MeetingSummary,
  RecordingSession,
  TranscriptSegment,
} from "../types/domain";
import { SupportedSampleRate } from "../utils/audio";

export interface IMeetingRepository {
  create(input: {
    id: string;
    ownerId: string;
    title: string;
    language: string;
    source?: "microphone" | "browser-tab";
    sampleRate?: SupportedSampleRate;
  }): Promise<Meeting>;
  findById(meetingId: string): Promise<Meeting | null>;
  listByOwner(ownerId: string): Promise<Meeting[]>;
  updateRecording(
    meetingId: string,
    patch: Partial<RecordingSession>
  ): Promise<Meeting | null>;
  appendTranscriptSegment(
    meetingId: string,
    segment: TranscriptSegment
  ): Promise<void>;
  setSummary(meetingId: string, summary: MeetingSummary): Promise<Meeting | null>;
}

/**
 * In-memory repository implementation for immediate standalone testing.
 * Replace with a PostgreSQL / Prisma adapter reading DATABASE_URL in production
 * without modifying any service or route code.
 */
export class InMemoryMeetingRepository implements IMeetingRepository {
  private readonly store = new Map<string, Meeting>();

  async create(input: {
    id: string;
    ownerId: string;
    title: string;
    language: string;
    source?: "microphone" | "browser-tab";
    sampleRate?: SupportedSampleRate;
  }): Promise<Meeting> {
    const now = new Date().toISOString();
    const meeting: Meeting = {
      id: input.id,
      ownerId: input.ownerId,
      title: input.title,
      language: input.language,
      recording: {
        meetingId: input.id,
        ownerId: input.ownerId,
        status: "idle",
        transcriptionStatus: "idle",
        source: input.source || "microphone",
        language: input.language,
        sampleRate: input.sampleRate || 16000,
        startedAt: null,
        stoppedAt: null,
        bytesStreamed: 0,
        lastError: null,
      },
      transcripts: [],
      summary: null,
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(meeting.id, meeting);
    return structuredClone(meeting);
  }

  async findById(meetingId: string): Promise<Meeting | null> {
    const found = this.store.get(meetingId);
    return found ? structuredClone(found) : null;
  }

  async listByOwner(ownerId: string): Promise<Meeting[]> {
    return Array.from(this.store.values())
      .filter((m) => m.ownerId === ownerId)
      .map((m) => structuredClone(m));
  }

  async updateRecording(
    meetingId: string,
    patch: Partial<RecordingSession>
  ): Promise<Meeting | null> {
    const existing = this.store.get(meetingId);
    if (!existing) return null;
    existing.recording = { ...existing.recording, ...patch };
    existing.updatedAt = new Date().toISOString();
    return structuredClone(existing);
  }

  async appendTranscriptSegment(
    meetingId: string,
    segment: TranscriptSegment
  ): Promise<void> {
    const existing = this.store.get(meetingId);
    if (!existing) return;
    existing.transcripts.push(segment);
    existing.updatedAt = new Date().toISOString();
  }

  async setSummary(
    meetingId: string,
    summary: MeetingSummary
  ): Promise<Meeting | null> {
    const existing = this.store.get(meetingId);
    if (!existing) return null;
    existing.summary = summary;
    existing.updatedAt = new Date().toISOString();
    return structuredClone(existing);
  }
}
