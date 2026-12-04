import {
  ActionItem,
  Highlight,
  Meeting,
  RecordingConfig,
  RecordingSession,
  TranscriptSegment,
} from "./meeting";

export type AppMode = "demo" | "api";

export interface ApiResponse<T> {
  data: T;
  message?: string;
  requestId?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateMeetingSessionPayload {
  config: RecordingConfig;
  durationSeconds: number;
  transcript: TranscriptSegment[];
  highlights: Highlight[];
}

export interface ToggleActionItemPayload {
  meetingId: string;
  actionItemId: string;
  completed: boolean;
}

export interface ShareLinkResponse {
  meetingId: string;
  shareId: string;
  shareUrl: string;
  readOnly: true;
}

export interface MeetingDetailResponse {
  meeting: Meeting;
}

export interface StartRecordingResponse {
  session: RecordingSession;
}

export interface ToggleActionItemResponse {
  meetingId: string;
  actionItem: ActionItem;
}
