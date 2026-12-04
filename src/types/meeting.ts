export type RecordingSource = "microphone" | "browser-tab";

export type MeetingStatus = "completed" | "shared" | "draft";

export type RecordingLifecycleStatus =
  | "idle"
  | "recording"
  | "paused"
  | "processing"
  | "completed";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  workspaceName: string;
  avatarInitials: string;
}

export interface Speaker {
  id: string;
  label: string;
  name: string;
  role: string;
  color: string;
  bgColor: string;
  borderColor: string;
  initials: string;
  talkPercentage?: number;
}

export interface TranscriptSegment {
  id: string;
  speakerId: string;
  speakerLabel: string;
  speakerName: string;
  timestamp: string;
  elapsedSeconds: number;
  text: string;
  isHighlighted?: boolean;
  confidence?: number;
}

export interface Highlight {
  id: string;
  timestamp: string;
  elapsedSeconds: number;
  segmentId?: string;
  quote: string;
  note?: string;
  speakerLabel: string;
  createdAt: string;
}

export interface Decision {
  id: string;
  title: string;
  description: string;
  owner: string;
  impact: "High" | "Medium" | "Low";
  timestamp: string;
}

export interface ActionItem {
  id: string;
  task: string;
  assignee: string;
  dueDate: string;
  priority: "High" | "Medium" | "Normal";
  completed: boolean;
}

export interface MeetingSummary {
  overview: string;
  keyPoints: string[];
  generatedAt?: string;
  modelLabel?: string;
}

export interface Meeting {
  id: string;
  shareId: string;
  title: string;
  description: string;
  date: string;
  timeRange: string;
  durationSeconds: number;
  durationFormatted: string;
  language: string;
  source: RecordingSource;
  status: MeetingStatus;
  speakers: Speaker[];
  summary: string;
  summaryDetails?: MeetingSummary;
  keyPoints: string[];
  decisions: Decision[];
  actionItems: ActionItem[];
  highlights: Highlight[];
  transcript: TranscriptSegment[];
  isDemoGenerated?: boolean;
}

export interface RecordingConfig {
  title: string;
  description: string;
  language: string;
  source: RecordingSource;
  deviceId?: string;
  deviceLabel: string;
  participants?: string[];
  mode?: "live" | "demo";
}

export interface RecordingSession {
  id: string;
  config: RecordingConfig;
  status: RecordingLifecycleStatus;
  elapsedSeconds: number;
  startedAt: string;
  speakers: Speaker[];
  transcript: TranscriptSegment[];
  highlights: Highlight[];
  isSimulated: boolean;
}

export interface LiveSessionResult {
  meetingId?: string;
  config: RecordingConfig;
  durationSeconds: number;
  transcript: TranscriptSegment[];
  highlights: Highlight[];
  speakers: Speaker[];
  recordedAudioUrl?: string;
}

export interface UserSettings {
  fullName: string;
  email: string;
  role: string;
  workspaceName: string;
  defaultLanguage: string;
  defaultSource: RecordingSource;
  autoScrollTranscript: boolean;
  autoDetectSpeakers: boolean;
  confirmBeforeStop: boolean;
  emailSummaryReady: boolean;
  actionItemReminders: boolean;
  sharedLinkActivity: boolean;
  privacyAutoRedactEmails?: boolean;
  privacyLocalDemoOnly?: boolean;
  appearance: "soft-light" | "crisp-white";
  compactDensity: boolean;
}
