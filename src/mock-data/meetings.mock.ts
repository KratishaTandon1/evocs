import { LiveSessionResult, Meeting } from "@/types/meeting";
import { DEMO_SPEAKERS } from "./transcript.mock";
import { formatDurationLabel } from "@/lib/utils";

export const INITIAL_MEETINGS: Meeting[] = [
  {
    id: "mtg-q4-release",
    shareId: "share-q4-release-sync",
    title: "Q4 Release Readiness & Testing Sync",
    description:
      "Weekly engineering & product checkpoint covering staging QA coverage, diarization latency improvements, and deployment schedule.",
    date: "Dec 4, 2026",
    timeRange: "10:30 AM – 11:08 AM",
    durationSeconds: 2280,
    durationFormatted: "38m",
    language: "English (US)",
    source: "browser-tab",
    status: "shared",
    speakers: DEMO_SPEAKERS,
    summary:
      "The team confirmed that initial feature development is complete and shifted focus to regression testing and production deployment. Automated end-to-end tests are passing at 94% coverage on staging, and streaming frame batching reduced speaker diarization latency by 38%. The group locked Tuesday for release candidate freeze and agreed on read-only safeguards for shared meeting links prior to design partner onboarding.",
    keyPoints: [
      "Initial development milestone signed off; focus transitions to QA verification and deployment readiness.",
      "Staging E2E suite reached 94% coverage across core live transcription and highlight flows.",
      "Speaker diarization latency dropped 38% via streaming frame batching optimization.",
      "Browser tab audio capture verification scheduled across Chrome and Edge before Thursday.",
      "Shared notes view must display a prominent read-only banner and hide all edit controls.",
    ],
    decisions: [
      {
        id: "dec-1",
        title: "Lock Release Candidate Freeze on Tuesday",
        description:
          "Feature merges freeze Tuesday at 5:00 PM to give QA a dedicated 48-hour regression window before deployment.",
        owner: "Aarav Mehta",
        impact: "High",
        timestamp: "10:32:35",
      },
      {
        id: "dec-2",
        title: "Enforce Read-Only Controls on Shared Links",
        description:
          "External share links (/share/[shareId]) will strip all editing controls and render an explicit read-only indicator.",
        owner: "Elena Rostova",
        impact: "High",
        timestamp: "10:32:58",
      },
      {
        id: "dec-3",
        title: "Prioritize Chrome & Edge Tab Audio Testing",
        description:
          "Cross-browser capture validation focuses first on Chromium-based browsers for the v1.0 launch.",
        owner: "Marcus Chen",
        impact: "Medium",
        timestamp: "10:32:43",
      },
    ],
    actionItems: [
      {
        id: "act-1",
        task: "Run cross-browser tab audio capture regression suite on Chrome & Edge",
        assignee: "Marcus Chen",
        dueDate: "Dec 6, 2026",
        priority: "High",
        completed: false,
      },
      {
        id: "act-2",
        task: "Merge read-only shared notes view PR and request QA verification",
        assignee: "Elena Rostova",
        dueDate: "Dec 5, 2026",
        priority: "High",
        completed: true,
      },
      {
        id: "act-3",
        task: "Publish production rollout checklist for customer success team",
        assignee: "Marcus Chen",
        dueDate: "Dec 7, 2026",
        priority: "Normal",
        completed: false,
      },
      {
        id: "act-4",
        task: "Prepare Thursday go/no-go deployment sign-off agenda",
        assignee: "Aarav Mehta",
        dueDate: "Dec 7, 2026",
        priority: "Medium",
        completed: false,
      },
    ],
    highlights: [
      {
        id: "hl-1",
        timestamp: "10:32:28",
        elapsedSeconds: 24,
        segmentId: "t-5",
        quote:
          "We also reduced latency on speaker diarization by 38% after switching to streaming frame batching.",
        note: "Key performance metric to include in release notes",
        speakerLabel: "Speaker 2",
        createdAt: "10:32 AM",
      },
      {
        id: "hl-2",
        timestamp: "10:32:35",
        elapsedSeconds: 31,
        segmentId: "t-6",
        quote:
          "Let's lock Tuesday as our release candidate freeze so QA has 48 hours for regression.",
        note: "Confirmed freeze deadline",
        speakerLabel: "Speaker 1",
        createdAt: "10:32 AM",
      },
    ],
    transcript: [
      {
        id: "t-1",
        speakerId: "spk-1",
        speakerLabel: "Speaker 1",
        speakerName: "Aarav Mehta",
        timestamp: "10:32:04",
        elapsedSeconds: 0,
        text: "Let's discuss the progress of our current project.",
      },
      {
        id: "t-2",
        speakerId: "spk-2",
        speakerLabel: "Speaker 2",
        speakerName: "Elena Rostova",
        timestamp: "10:32:09",
        elapsedSeconds: 5,
        text: "We have completed the initial development phase.",
      },
      {
        id: "t-3",
        speakerId: "spk-1",
        speakerLabel: "Speaker 1",
        speakerName: "Aarav Mehta",
        timestamp: "10:32:15",
        elapsedSeconds: 11,
        text: "Great. We should now focus on testing and deployment.",
      },
      {
        id: "t-4",
        speakerId: "spk-3",
        speakerLabel: "Speaker 3",
        speakerName: "Marcus Chen",
        timestamp: "10:32:21",
        elapsedSeconds: 17,
        text: "Our automated end-to-end suite is passing on staging with 94% coverage across core transcription flows.",
      },
      {
        id: "t-5",
        speakerId: "spk-2",
        speakerLabel: "Speaker 2",
        speakerName: "Elena Rostova",
        timestamp: "10:32:28",
        elapsedSeconds: 24,
        text: "We also reduced latency on speaker diarization by 38% after switching to streaming frame batching.",
        isHighlighted: true,
      },
      {
        id: "t-6",
        speakerId: "spk-1",
        speakerLabel: "Speaker 1",
        speakerName: "Aarav Mehta",
        timestamp: "10:32:35",
        elapsedSeconds: 31,
        text: "That's a huge win for live meetings. Let's lock Tuesday as our release candidate freeze so QA has 48 hours for regression.",
        isHighlighted: true,
      },
      {
        id: "t-7",
        speakerId: "spk-3",
        speakerLabel: "Speaker 3",
        speakerName: "Marcus Chen",
        timestamp: "10:32:43",
        elapsedSeconds: 39,
        text: "Works for me. I will prioritize cross-browser tab audio capture tests on Chrome and Edge before Thursday.",
      },
      {
        id: "t-8",
        speakerId: "spk-1",
        speakerLabel: "Speaker 1",
        speakerName: "Aarav Mehta",
        timestamp: "10:32:58",
        elapsedSeconds: 54,
        text: "Agreed. Let's make sure shared links show a clear read-only indicator and hide all editing controls.",
      },
    ],
  },
  {
    id: "mtg-design-crit",
    shareId: "share-design-system-review",
    title: "Design System & Studio Layout Critique",
    description:
      "Review of Live Recording Studio split-pane ergonomics, highlight interactions, and typography scale.",
    date: "Dec 3, 2026",
    timeRange: "02:00 PM – 02:45 PM",
    durationSeconds: 2700,
    durationFormatted: "45m",
    language: "English (US)",
    source: "microphone",
    status: "shared",
    speakers: [
      DEMO_SPEAKERS[0],
      {
        id: "spk-4",
        label: "Speaker 2",
        name: "Priya Nair",
        role: "Staff Product Designer",
        color: "#0D9488",
        bgColor: "#F0FDFA",
        borderColor: "#99F6E4",
        initials: "PN",
        talkPercentage: 54,
      },
    ],
    summary:
      "Reviewed the updated Live Recording Studio layout. The team approved the soft lavender canvas with deep purple accents, refined speaker timestamp alignment using tabular numerals, and streamlined the Highlight Moment workflow so users can capture key quotes in one click with an optional note.",
    keyPoints: [
      "Split-pane studio balances circular recording visualization with live transcript readability.",
      "Tabular monospace timestamps prevent horizontal jitter as live lines stream in.",
      "Highlight Moment action captures the latest speaker timestamp immediately without interrupting the speaker.",
    ],
    decisions: [
      {
        id: "dec-d1",
        title: "Adopt Soft Lavender & Royal Blue Hierarchy",
        description:
          "Use #F8F7FF canvas paired with #FFFFFF cards and #EAE8F4 borders for calm long-session readability.",
        owner: "Priya Nair",
        impact: "High",
        timestamp: "14:18:22",
      },
    ],
    actionItems: [
      {
        id: "act-d1",
        task: "Finalize responsive mobile stack order for studio controls",
        assignee: "Priya Nair",
        dueDate: "Dec 5, 2026",
        priority: "Medium",
        completed: true,
      },
      {
        id: "act-d2",
        task: "Audit contrast ratios for speaker pill badges across all states",
        assignee: "Aarav Mehta",
        dueDate: "Dec 6, 2026",
        priority: "Normal",
        completed: false,
      },
    ],
    highlights: [
      {
        id: "hl-d1",
        timestamp: "14:18:22",
        elapsedSeconds: 1102,
        quote:
          "Keeping the recording studio calm and uncluttered makes a huge difference during 60-minute customer calls.",
        note: "Design principle benchmark",
        speakerLabel: "Speaker 2",
        createdAt: "02:18 PM",
      },
    ],
    transcript: [
      {
        id: "td-1",
        speakerId: "spk-4",
        speakerLabel: "Speaker 2",
        speakerName: "Priya Nair",
        timestamp: "14:04:10",
        elapsedSeconds: 250,
        text: "Let's walk through the updated Live Recording Studio spacing and color tokens.",
      },
      {
        id: "td-2",
        speakerId: "spk-1",
        speakerLabel: "Speaker 1",
        speakerName: "Aarav Mehta",
        timestamp: "14:04:28",
        elapsedSeconds: 268,
        text: "The white cards over the soft lavender canvas feel super crisp. Notice how easy it is to scan speaker changes now.",
      },
      {
        id: "td-3",
        speakerId: "spk-4",
        speakerLabel: "Speaker 2",
        speakerName: "Priya Nair",
        timestamp: "14:18:22",
        elapsedSeconds: 1102,
        text: "Keeping the recording studio calm and uncluttered makes a huge difference during 60-minute customer calls.",
        isHighlighted: true,
      },
    ],
  },
  {
    id: "mtg-customer-discovery",
    shareId: "share-acme-onboarding-call",
    title: "Acme Corp — Customer Onboarding Discovery",
    description:
      "Kickoff call with Acme's RevOps team to understand weekly call volume, compliance needs, and summary templates.",
    date: "Dec 2, 2026",
    timeRange: "11:00 AM – 11:52 AM",
    durationSeconds: 3120,
    durationFormatted: "52m",
    language: "English (US)",
    source: "browser-tab",
    status: "completed",
    speakers: [
      DEMO_SPEAKERS[0],
      {
        id: "spk-5",
        label: "Speaker 2",
        name: "Hannah Lin",
        role: "VP RevOps, Acme Corp",
        color: "#D97706",
        bgColor: "#FFFBEB",
        borderColor: "#FDE68A",
        initials: "HL",
        talkPercentage: 48,
      },
      {
        id: "spk-6",
        label: "Speaker 3",
        name: "David Brooks",
        role: "Solutions Architect",
        color: "#4338CA",
        bgColor: "#EEF2FF",
        borderColor: "#C7D2FE",
        initials: "DB",
        talkPercentage: 22,
      },
    ],
    summary:
      "Acme Corp conducts roughly 140 customer and internal alignment calls per week and wants standardized decision + action item extraction. They require shareable read-only recap links for external stakeholders and Markdown export for internal Notion workspaces.",
    keyPoints: [
      "Acme runs ~140 meetings weekly across 18 account managers.",
      "External stakeholders should receive clean read-only URLs with zero login friction.",
      "Markdown export is their preferred format for archiving notes in their knowledge base.",
    ],
    decisions: [
      {
        id: "dec-c1",
        title: "Start Pilot Cohort with 10 Account Managers",
        description:
          "Acme will onboard 10 power users next Monday to validate summary accuracy and share workflows.",
        owner: "Hannah Lin",
        impact: "High",
        timestamp: "11:36:14",
      },
    ],
    actionItems: [
      {
        id: "act-c1",
        task: "Send onboarding guide and pilot workspace invite to Hannah",
        assignee: "Aarav Mehta",
        dueDate: "Dec 5, 2026",
        priority: "High",
        completed: false,
      },
      {
        id: "act-c2",
        task: "Verify Markdown export formatting with Notion import",
        assignee: "David Brooks",
        dueDate: "Dec 6, 2026",
        priority: "Normal",
        completed: true,
      },
    ],
    highlights: [
      {
        id: "hl-c1",
        timestamp: "11:24:09",
        elapsedSeconds: 1449,
        quote:
          "If my account managers can send a clean read-only link within 30 seconds of hanging up, adoption will be instant.",
        note: "Core value proposition quote",
        speakerLabel: "Speaker 2",
        createdAt: "11:24 AM",
      },
    ],
    transcript: [
      {
        id: "tc-1",
        speakerId: "spk-5",
        speakerLabel: "Speaker 2",
        speakerName: "Hannah Lin",
        timestamp: "11:24:09",
        elapsedSeconds: 1449,
        text: "If my account managers can send a clean read-only link within 30 seconds of hanging up, adoption will be instant.",
        isHighlighted: true,
      },
      {
        id: "tc-2",
        speakerId: "spk-1",
        speakerLabel: "Speaker 1",
        speakerName: "Aarav Mehta",
        timestamp: "11:24:22",
        elapsedSeconds: 1462,
        text: "That's exactly what our one-click Share Notes flow is built around — summary, decisions, and action items ready right away.",
      },
    ],
  },
  {
    id: "mtg-eng-standup",
    shareId: "share-weekly-eng-standup",
    title: "Weekly Engineering Architecture Standup",
    description:
      "Sprint alignment on performance budgets, accessibility compliance, and client state hydration.",
    date: "Nov 30, 2026",
    timeRange: "09:30 AM – 09:54 AM",
    durationSeconds: 1440,
    durationFormatted: "24m",
    language: "English (US)",
    source: "microphone",
    status: "completed",
    speakers: [DEMO_SPEAKERS[1], DEMO_SPEAKERS[2]],
    summary:
      "Engineering reviewed Lighthouse performance scores, keyboard accessibility for modal dialogs, and modular hook/service boundaries for future backend integration.",
    keyPoints: [
      "Keyboard escape and focus trapping confirmed across confirmation modals.",
      "Zero layout shift during live transcript auto-scroll updates.",
    ],
    decisions: [
      {
        id: "dec-e1",
        title: "Keep Framer Motion Transitions Under 250ms",
        description:
          "Ensure snappy, purposeful micro-interactions across panels without blocking rapid clicks.",
        owner: "Elena Rostova",
        impact: "Low",
        timestamp: "09:42:11",
      },
    ],
    actionItems: [
      {
        id: "act-e1",
        task: "Add keyboard shortcut hints to Help documentation page",
        assignee: "Marcus Chen",
        dueDate: "Dec 8, 2026",
        priority: "Normal",
        completed: false,
      },
    ],
    highlights: [],
    transcript: [
      {
        id: "te-1",
        speakerId: "spk-2",
        speakerLabel: "Speaker 2",
        speakerName: "Elena Rostova",
        timestamp: "09:34:05",
        elapsedSeconds: 245,
        text: "Let's keep animations subtle and fast so the app feels crisp on both desktop and mobile viewports.",
      },
    ],
  },
];

export function buildMeetingFromLiveSession(session: LiveSessionResult): Meeting {
  const id = `mtg-demo-${Date.now()}`;
  const shareId = `share-demo-${Math.random().toString(36).slice(2, 8)}`;
  const durationSeconds = Math.max(session.durationSeconds, 12);
  const transcript = session.transcript;
  const highlights = session.highlights;

  const uniqueSpeakerIds = Array.from(
    new Set(transcript.map((t) => t.speakerId))
  );
  const speakers =
    uniqueSpeakerIds.length > 0
      ? DEMO_SPEAKERS.filter((s) => uniqueSpeakerIds.includes(s.id))
      : DEMO_SPEAKERS.slice(0, 2);

  const highlightCount = highlights.length;
  const hasLateLines = transcript.length >= 6;
  const summaryText = hasLateLines
    ? `In this simulated session, the team reviewed project milestones after completing initial development and aligned on testing, speaker diarization performance, and deployment timelines. ${
        highlightCount > 0
          ? `${highlightCount} key moment${
              highlightCount > 1 ? "s were" : " was"
            } highlighted during the discussion for quick follow-up.`
          : "Key decisions and action items were extracted automatically from the live transcript."
      }`
    : `In this simulated recording session ("${session.config.title}"), speakers discussed current project progress, confirmed completion of the initial development phase, and aligned on transitioning focus toward testing and deployment. ${
        highlightCount > 0
          ? `${highlightCount} moment${
              highlightCount > 1 ? "s were" : " was"
            } highlighted live.`
          : ""
      }`;

  const keyPoints = [
    "Reviewed overall project status and confirmed initial development completion.",
    "Shifted team focus toward systematic testing, QA coverage, and deployment readiness.",
    ...(transcript.length >= 5
      ? [
          "Noted 38% speaker diarization latency improvement from streaming frame batching.",
        ]
      : []),
    ...(transcript.length >= 8
      ? [
          "Aligned on read-only share link safeguards prior to external partner rollout.",
        ]
      : []),
  ];

  return {
    id,
    shareId,
    title: session.config.title.trim() || "Live Project Sync (Demo)",
    description:
      session.config.description.trim() ||
      "Simulated meeting session captured in the Evocs Live Recording Studio.",
    date: "Dec 4, 2026",
    timeRange: "Just now (Demo)",
    durationSeconds,
    durationFormatted: formatDurationLabel(durationSeconds),
    language: session.config.language,
    source: session.config.source,
    status: "completed",
    speakers,
    summary: summaryText,
    summaryDetails: {
      overview: summaryText,
      keyPoints,
      modelLabel: "Demo Simulation",
    },
    keyPoints,
    decisions: [
      {
        id: `dec-live-${Date.now()}-1`,
        title: "Prioritize Testing & Deployment Phase",
        description:
          "Transition engineering and QA bandwidth from initial feature build to staging verification and release readiness.",
        owner: speakers[0]?.name || "Speaker 1",
        impact: "High",
        timestamp:
          transcript[2]?.timestamp || transcript[0]?.timestamp || "10:32:15",
      },
      ...(transcript.length >= 6
        ? [
            {
              id: `dec-live-${Date.now()}-2`,
              title: "Lock Release Candidate Freeze Window",
              description:
                "Establish a 48-hour regression testing window before production rollout.",
              owner: speakers[0]?.name || "Aarav Mehta",
              impact: "Medium" as const,
              timestamp: transcript[5]?.timestamp || "10:32:35",
            },
          ]
        : []),
    ],
    actionItems: [
      {
        id: `act-live-${Date.now()}-1`,
        task: "Complete staging regression test pass across core user journeys",
        assignee: speakers[1]?.name || "Elena Rostova",
        dueDate: "Dec 6, 2026",
        priority: "High",
        completed: false,
      },
      {
        id: `act-live-${Date.now()}-2`,
        task: "Prepare deployment checklist and verify read-only shared notes view",
        assignee: speakers[0]?.name || "Aarav Mehta",
        dueDate: "Dec 7, 2026",
        priority: "Medium",
        completed: false,
      },
    ],
    highlights,
    transcript,
    isDemoGenerated: true,
  };
}
