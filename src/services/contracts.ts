import {
  CreateMeetingSessionPayload,
  ShareLinkResponse,
  ToggleActionItemPayload,
  ToggleActionItemResponse,
} from "@/types/api";
import {
  LiveSessionResult,
  Meeting,
  RecordingConfig,
  RecordingSession,
  Speaker,
  TranscriptSegment,
  User,
  UserSettings,
} from "@/types/meeting";

export interface BackendTranscriptionStreamCallbacks {
  onReady?: () => void;
  onTranscript: (segment: TranscriptSegment) => void;
  onError: (error: Error) => void;
  onStopped?: () => void;
}

export interface BackendTranscriptionSocket {
  readonly isOpen: boolean;
  sendPcmChunk(pcm16Mono: ArrayBuffer | Uint8Array): void;
  stopAndClose(): Promise<void>;
}

export interface IMeetingService {
  listMeetings(): Promise<Meeting[]>;
  getMeetingById(id: string): Promise<Meeting | null>;
  getMeetingByShareId(shareId: string): Promise<Meeting | null>;
  createMeetingFromSession(payload: CreateMeetingSessionPayload): Promise<Meeting>;
  toggleActionItem(
    payload: ToggleActionItemPayload
  ): Promise<ToggleActionItemResponse>;
  enableShareLink(meetingId: string): Promise<ShareLinkResponse>;
}

export interface IRecordingService {
  getDefaultConfig(): RecordingConfig;
  getDefaultSpeakers(): Speaker[];
  getSimulatedTranscriptScript(): Omit<TranscriptSegment, "isHighlighted">[];
  createSession(config: RecordingConfig): Promise<RecordingSession>;
  connectLiveTranscription?(
    meetingId: string,
    language: string,
    callbacks: BackendTranscriptionStreamCallbacks
  ): Promise<BackendTranscriptionSocket>;
  stopLiveRecording?(meetingId: string): Promise<void>;
  generateNotesForMeeting?(
    meetingId: string,
    existingMeeting?: Meeting
  ): Promise<Meeting>;
  finalizeSession(result: LiveSessionResult): Promise<Meeting>;
}

export interface IUserService {
  getCurrentUser(): Promise<User>;
  getSettings(): Promise<UserSettings>;
  updateSettings(partial: Partial<UserSettings>): Promise<UserSettings>;
  resetDemoWorkspace(): Promise<{
    meetings: Meeting[];
    user: User;
    settings: UserSettings;
    recordingConfig: RecordingConfig;
  }>;
}

export interface ServiceContainer {
  mode: "demo" | "api";
  meetings: IMeetingService;
  recordings: IRecordingService;
  users: IUserService;
}
