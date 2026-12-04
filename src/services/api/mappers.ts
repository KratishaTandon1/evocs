import { formatDurationLabel } from "@/lib/utils";
import {
  ActionItem,
  Decision,
  Highlight,
  Meeting,
  Speaker,
  TranscriptSegment,
} from "@/types/meeting";

export interface BackendTranscriptSegment {
  id: string;
  meetingId: string;
  segmentIndex: number;
  text: string;
  timestamp: string;
  elapsedMs: number;
  durationMs?: number;
  detectedLanguageCode?: string;
  speakerId?: string;
  speakerLabel: string;
  provider: string;
}

export interface BackendDecision {
  id: string;
  title: string;
  description: string;
  owner: string | null;
  impact: "High" | "Medium" | "Low";
  evidenceQuote: string;
  timestamp: string | null;
  uncertain?: boolean;
}

export interface BackendActionItem {
  id: string;
  task: string;
  assignee: string | null;
  dueDate: string | null;
  priority: "High" | "Medium" | "Normal";
  completed: boolean;
  evidenceQuote: string;
  uncertain?: boolean;
}

export interface BackendMeetingSummary {
  meetingId: string;
  overview: string;
  keyPoints: string[];
  decisions: BackendDecision[];
  actionItems: BackendActionItem[];
  suggestedParticipants: Array<{
    name: string;
    evidenceQuote: string;
  }>;
  uncertainOrMissingInfo: string[];
  model: string;
  generatedAt: string;
}

export interface BackendMeeting {
  id: string;
  ownerId: string;
  title: string;
  language: string;
  recording: {
    meetingId: string;
    ownerId: string;
    status: "idle" | "recording" | "paused" | "stopped";
    transcriptionStatus:
      | "idle"
      | "connecting"
      | "streaming"
      | "stopped"
      | "error";
    source: "microphone" | "browser-tab";
    language: string;
    sampleRate: number;
    startedAt: string | null;
    stoppedAt: string | null;
    bytesStreamed: number;
    lastError: string | null;
  };
  transcripts: BackendTranscriptSegment[];
  summary: BackendMeetingSummary | null;
  createdAt: string;
  updatedAt: string;
}

const SPEAKER_COLORS = [
  { color: "#7966E8", bgColor: "#F0EDFF", borderColor: "#C9BEFF" },
  { color: "#397BC4", bgColor: "#DCEBFF", borderColor: "#93C5FD" },
  { color: "#059669", bgColor: "#DDF5E8", borderColor: "#6EE7B7" },
];

export function mapBackendSegmentToFrontend(
  seg: BackendTranscriptSegment
): TranscriptSegment {
  const speakerLabel = seg.speakerLabel || "Unassigned";
  return {
    id: seg.id,
    speakerId: seg.speakerId || speakerLabel.toLowerCase().replace(/\s+/g, "-"),
    speakerLabel,
    speakerName:
      speakerLabel === "Unassigned"
        ? "Detected Audio (Gnani STT)"
        : speakerLabel,
    timestamp: formatBackendIsoClock(seg.timestamp),
    elapsedSeconds: Math.max(0, Math.round((seg.elapsedMs || 0) / 1000)),
    text: seg.text,
  };
}

function formatBackendIsoClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toTimeString().slice(0, 8);
}

export function mapBackendMeetingToFrontend(
  backend: BackendMeeting,
  highlights: Highlight[] = []
): Meeting {
  const transcript = (backend.transcripts || []).map(mapBackendSegmentToFrontend);

  const durationSeconds = computeDurationSeconds(
    backend.recording?.startedAt,
    backend.recording?.stoppedAt,
    transcript
  );

  const participantNames =
    backend.summary?.suggestedParticipants.map((p) => p.name) || [];
  const speakers: Speaker[] =
    participantNames.length > 0
      ? participantNames.map((name, idx) => {
          const palette = SPEAKER_COLORS[idx % SPEAKER_COLORS.length];
          return {
            id: `spk-${idx + 1}`,
            label: `Participant ${idx + 1}`,
            name,
            role: "Detected in transcript",
            ...palette,
            initials: name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase(),
          };
        })
      : [
          {
            id: "spk-unassigned",
            label: "Audio Stream",
            name: "Gnani STT",
            role: "Single-channel STT",
            ...SPEAKER_COLORS[0],
            initials: "GS",
          },
        ];

  const decisions: Decision[] = (backend.summary?.decisions || []).map((d) => ({
    id: d.id,
    title: d.title,
    description: d.description,
    owner: d.owner || "Unassigned",
    impact: d.impact,
    timestamp: d.timestamp || "—",
  }));

  const actionItems: ActionItem[] = (backend.summary?.actionItems || []).map(
    (a) => ({
      id: a.id,
      task: a.task,
      assignee: a.assignee || "Unassigned",
      dueDate: a.dueDate || "No due date",
      priority: a.priority,
      completed: a.completed,
    })
  );

  const overview =
    backend.summary?.overview ||
    (transcript.length > 0
      ? "Transcript captured via Gnani STT. Generate AI notes to summarize."
      : "No transcript segments captured yet.");

  const createdDate = new Date(backend.createdAt);
  const dateLabel = Number.isNaN(createdDate.getTime())
    ? "Today"
    : createdDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

  return {
    id: backend.id,
    shareId: `share-${backend.id}`,
    title: backend.title,
    description: backend.summary?.model
      ? `Generated via Adaption AI (${backend.summary.model})`
      : "Recorded via EVOCS Backend + Gnani STT",
    date: dateLabel,
    timeRange: backend.recording?.startedAt
      ? formatBackendIsoClock(backend.recording.startedAt)
      : "Live session",
    durationSeconds,
    durationFormatted: formatDurationLabel(Math.max(durationSeconds, 1)),
    language: backend.language,
    source: backend.recording?.source || "microphone",
    status: backend.summary ? "completed" : "draft",
    speakers,
    summary: overview,
    summaryDetails: backend.summary
      ? {
          overview: backend.summary.overview,
          keyPoints: backend.summary.keyPoints,
          generatedAt: backend.summary.generatedAt,
          modelLabel: backend.summary.model,
        }
      : undefined,
    keyPoints: backend.summary?.keyPoints || [],
    decisions,
    actionItems,
    highlights,
    transcript,
    isDemoGenerated: false,
  };
}

function computeDurationSeconds(
  startedAt: string | null | undefined,
  stoppedAt: string | null | undefined,
  transcript: TranscriptSegment[]
): number {
  if (startedAt && stoppedAt) {
    const diff = Math.round(
      (new Date(stoppedAt).getTime() - new Date(startedAt).getTime()) / 1000
    );
    if (Number.isFinite(diff) && diff > 0) return diff;
  }
  const lastElapsed = transcript[transcript.length - 1]?.elapsedSeconds || 0;
  return Math.max(lastElapsed, 0);
}
