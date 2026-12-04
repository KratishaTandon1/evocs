import {
  CreateMeetingSessionPayload,
  ShareLinkResponse,
  ToggleActionItemPayload,
  ToggleActionItemResponse,
} from "@/types/api";
import { ActionItem, Meeting } from "@/types/meeting";
import {
  INITIAL_MEETINGS,
  buildMeetingFromLiveSession,
} from "@/mock-data/meetings.mock";
import { DEMO_SPEAKERS } from "@/mock-data/transcript.mock";
import { IMeetingService } from "../contracts";

/**
 * Demo-mode meeting service backed by isolated src/mock-data definitions.
 * Clearly separated from ApiMeetingService so UI never imports mock data directly.
 */
export class DemoMeetingService implements IMeetingService {
  private store: Meeting[] = INITIAL_MEETINGS.map((m) => ({ ...m }));

  async listMeetings(): Promise<Meeting[]> {
    return [...this.store];
  }

  async getMeetingById(id: string): Promise<Meeting | null> {
    return this.store.find((m) => m.id === id) || null;
  }

  async getMeetingByShareId(shareId: string): Promise<Meeting | null> {
    return this.store.find((m) => m.shareId === shareId) || null;
  }

  async createMeetingFromSession(
    payload: CreateMeetingSessionPayload
  ): Promise<Meeting> {
    const meeting = buildMeetingFromLiveSession({
      config: payload.config,
      durationSeconds: payload.durationSeconds,
      transcript: payload.transcript,
      highlights: payload.highlights,
      speakers: DEMO_SPEAKERS,
    });
    this.store = [meeting, ...this.store];
    return meeting;
  }

  async toggleActionItem(
    payload: ToggleActionItemPayload
  ): Promise<ToggleActionItemResponse> {
    let updatedItem: ActionItem = {
      id: payload.actionItemId,
      task: "",
      assignee: "",
      dueDate: "",
      priority: "Normal",
      completed: payload.completed,
    };

    this.store = this.store.map((meeting) => {
      if (meeting.id !== payload.meetingId) return meeting;
      return {
        ...meeting,
        actionItems: meeting.actionItems.map((item) => {
          if (item.id !== payload.actionItemId) return item;
          updatedItem = { ...item, completed: payload.completed };
          return updatedItem;
        }),
      };
    });

    return {
      meetingId: payload.meetingId,
      actionItem: updatedItem,
    };
  }

  async enableShareLink(meetingId: string): Promise<ShareLinkResponse> {
    const target = this.store.find((m) => m.id === meetingId);
    const shareId = target?.shareId || `share-${meetingId}`;
    this.store = this.store.map((m) =>
      m.id === meetingId ? { ...m, status: "shared" } : m
    );
    return {
      meetingId,
      shareId,
      shareUrl: `/share/${shareId}`,
      readOnly: true,
    };
  }
}
