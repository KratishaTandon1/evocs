export type RecordingStatus = "idle" | "recording" | "paused" | "stopped";

export type TranscriptionStatus =
  | "idle"
  | "connecting"
  | "streaming"
  | "stopped"
  | "error";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Speaker {
  id: string;
  label: string;
  name?: string;
  confidence?: number;
}

export interface TranscriptSegment {
  id: string;
  meetingId: string;
  segmentIndex: number;
  text: string;
  timestamp: string; // ISO 8601 UTC timestamp from provider or normalized clock
  elapsedMs: number;
  durationMs?: number;
  detectedLanguageCode?: string;
  speakerId?: string;
  speakerLabel: string; // Explicitly "Unassigned" when STT provider does not supply diarization
  provider: "gnani" | string;
}

export interface Decision {
  id: string;
  title: string;
  description: string;
  owner: string | null;
  impact: "High" | "Medium" | "Low";
  evidenceQuote: string;
  timestamp: string | null;
  uncertain?: boolean;
}

export interface ActionItem {
  id: string;
  task: string;
  assignee: string | null;
  dueDate: string | null;
  priority: "High" | "Medium" | "Normal";
  completed: boolean;
  evidenceQuote: string;
  uncertain?: boolean;
}

export interface MeetingSummary {
  meetingId: string;
  overview: string;
  keyPoints: string[];
  decisions: Decision[];
  actionItems: ActionItem[];
  suggestedParticipants: Array<{
    name: string;
    evidenceQuote: string;
  }>;
  uncertainOrMissingInfo: string[];
  model: string;
  generatedAt: string;
}

export interface RecordingSession {
  meetingId: string;
  ownerId: string;
  status: RecordingStatus;
  transcriptionStatus: TranscriptionStatus;
  source: "microphone" | "browser-tab";
  language: string;
  sampleRate: 8000 | 16000 | 44100 | 48000;
  startedAt: string | null;
  stoppedAt: string | null;
  bytesStreamed: number;
  lastError: string | null;
}

export interface Meeting {
  id: string;
  ownerId: string;
  title: string;
  language: string;
  recording: RecordingSession;
  transcripts: TranscriptSegment[];
  summary: MeetingSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionAnswerResult {
  meetingId: string;
  question: string;
  answer: string;
  groundedInTranscript: boolean;
  evidenceQuotes: string[];
  uncertaintyNote: string | null;
  model: string;
  answeredAt: string;
}
