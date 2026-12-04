import { RecordingConfig, User, UserSettings } from "@/types/meeting";

export const DEMO_USER: User = {
  id: "usr-demo-1",
  fullName: "Aarav Mehta",
  email: "aarav.mehta@evocs.ai",
  role: "Product Lead",
  workspaceName: "Evocs Product Team",
  avatarInitials: "AM",
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  fullName: DEMO_USER.fullName,
  email: DEMO_USER.email,
  role: DEMO_USER.role,
  workspaceName: DEMO_USER.workspaceName,
  defaultLanguage: "English (US)",
  defaultSource: "microphone",
  autoScrollTranscript: true,
  autoDetectSpeakers: true,
  confirmBeforeStop: true,
  emailSummaryReady: true,
  actionItemReminders: true,
  sharedLinkActivity: false,
  privacyAutoRedactEmails: true,
  privacyLocalDemoOnly: true,
  appearance: "soft-light",
  compactDensity: false,
};

export const DEFAULT_RECORDING_CONFIG: RecordingConfig = {
  title: "Project Progress & Deployment Sync",
  description:
    "Weekly product and engineering sync covering testing milestones and release timeline.",
  language: "English (US)",
  source: "microphone",
  deviceLabel: "Default Studio Microphone (Demo)",
  participants: [
    "Aarav Mehta (Product Lead)",
    "Elena Rostova (Engineering Lead)",
    "Marcus Chen (QA & Release)",
  ],
};
