import { IMeetingRepository } from "../repositories/meetingRepository";
import { MeetingSummary, QuestionAnswerResult } from "../types/domain";
import { IMeetingIntelligenceProvider } from "../types/providers";
import { ForbiddenError, NotFoundError } from "../utils/errors";
import { safeLogger } from "../utils/logger";

export class IntelligenceService {
  private readonly inFlightNotes = new Map<string, Promise<MeetingSummary>>();

  constructor(
    private readonly repo: IMeetingRepository,
    private readonly aiProvider: IMeetingIntelligenceProvider
  ) {}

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

  async generateNotes(
    meetingId: string,
    userId: string
  ): Promise<MeetingSummary> {
    const meeting = await this.getOwnedMeeting(meetingId, userId);

    const existingPromise = this.inFlightNotes.get(meetingId);
    if (existingPromise) {
      safeLogger.info("Deduplicating concurrent generate-notes request", {
        meetingId,
        provider: this.aiProvider.providerName,
      });
      return existingPromise;
    }

    const task = (async () => {
      const summary = await this.aiProvider.generateStructuredNotes({
        meetingId: meeting.id,
        title: meeting.title,
        transcripts: meeting.transcripts,
      });

      await this.repo.setSummary(meeting.id, summary);
      safeLogger.info("Meeting notes generated", {
        meetingId,
        provider: this.aiProvider.providerName,
        decisionsCount: summary.decisions.length,
        actionItemsCount: summary.actionItems.length,
      });

      return summary;
    })().finally(() => {
      this.inFlightNotes.delete(meetingId);
    });

    this.inFlightNotes.set(meetingId, task);
    return task;
  }

  async getSummary(meetingId: string, userId: string): Promise<MeetingSummary> {
    const meeting = await this.getOwnedMeeting(meetingId, userId);
    if (!meeting.summary) {
      throw new NotFoundError(
        `Summary has not been generated for meeting '${meetingId}' yet.`
      );
    }
    return meeting.summary;
  }

  async askQuestion(
    meetingId: string,
    userId: string,
    question: string
  ): Promise<QuestionAnswerResult> {
    const meeting = await this.getOwnedMeeting(meetingId, userId);
    return this.aiProvider.answerQuestion({
      meetingId: meeting.id,
      title: meeting.title,
      question,
      transcripts: meeting.transcripts,
    });
  }
}
