"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  Gavel,
  ListChecks,
  Loader2,
  Lock,
  Mic,
  Monitor,
  Search,
  Share2,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Meeting } from "@/types/meeting";
import { ShareModal } from "@/components/shared/ShareModal";
import { Logo } from "@/components/shared/Logo";
import {
  AIBrainSparkleBadge,
  EmptyStateIllustration,
} from "@/components/graphics/EvocsIllustrations";
import { useActionItems, useTranscript } from "@/hooks";
import { useApp } from "@/context/AppContext";
import {
  buildMeetingMarkdown,
  buildMeetingPlainText,
  cn,
  copyTextToClipboard,
} from "@/lib/utils";

interface MeetingNotesViewProps {
  meeting: Meeting;
  readOnly?: boolean;
}

type NotesTab = "all" | "summary" | "actions" | "transcript";

const AVATAR_TONES = [
  "bg-[#F0EDFF] text-[#7966E8]",
  "bg-[#DCEBFF] text-[#397BC4]",
  "bg-[#DDF5E8] text-emerald-800",
];

export function MeetingNotesView({
  meeting,
  readOnly = false,
}: MeetingNotesViewProps) {
  const { showToast, isDemoMode, generateMeetingSummary, isGeneratingSummaryFor } =
    useApp();
  const isGeneratingSummary = isGeneratingSummaryFor(meeting.id);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const { toggleItem, completedCount } = useActionItems(meeting.id);
  const {
    searchQuery: transcriptQuery,
    setSearchQuery: setTranscriptQuery,
    onlyHighlighted,
    setOnlyHighlighted,
    filteredSegments: filteredTranscript,
  } = useTranscript({ segments: meeting.transcript, initialAutoScroll: false });

  const [activeTab, setActiveTab] = useState<NotesTab>("all");
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedNotes, setCopiedNotes] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyNotes = async () => {
    const text = buildMeetingPlainText(meeting);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedNotes(true);
      showToast(
        "Meeting notes copied",
        "Summary, decisions, and transcript copied to clipboard."
      );
      setTimeout(() => setCopiedNotes(false), 2000);
    }
  };

  const handleCopyShareLink = async () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://app.evocs.ai";
    const ok = await copyTextToClipboard(`${origin}/share/${meeting.shareId}`);
    if (ok) {
      setCopiedLink(true);
      showToast("Share link copied", "Read-only URL copied to clipboard.");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleExport = (format: "md" | "txt") => {
    const content =
      format === "md"
        ? buildMeetingMarkdown(meeting)
        : buildMeetingPlainText(meeting);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = meeting.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${safeName || "meeting-notes"}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportOpen(false);
    showToast(
      `Exported as .${format.toUpperCase()}`,
      `Downloaded ${safeName || "meeting-notes"}.${format}`
    );
  };

  const handleGenerateSummary = async () => {
    if (isGeneratingSummary) return;
    setSummaryError(null);
    try {
      await generateMeetingSummary(meeting.id);
      showToast(
        "AI notes ready",
        "Adaption AI summary, decisions, and action items generated."
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to generate AI summary.";
      setSummaryError(message);
      showToast("Summary generation failed", message, "info");
    }
  };

  const showSummary = activeTab === "all" || activeTab === "summary";
  const showActions = activeTab === "all" || activeTab === "actions";
  const showTranscript = activeTab === "all" || activeTab === "transcript";

  return (
    <div className="space-y-6">
      {/* Shared Read-only Top Branding Bar */}
      {readOnly && (
        <header className="sticky top-0 z-30 border-b border-[#EAE8F4] bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <Logo href="/" size="sm" showBadge />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCEBFF] px-3 py-1 text-xs font-bold text-[#397BC4]">
                <Lock className="h-3 w-3" />
                Read-Only Shared Notes
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:brightness-105"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </button>
              <Link
                href="/"
                className="rounded-xl border border-[#EAE8F4] bg-white px-3.5 py-2 text-xs font-bold text-[#26334A] transition-colors hover:bg-[#F0EDFF]"
              >
                Try Evocs
              </Link>
            </div>
          </div>
        </header>
      )}

      <div className={cn(readOnly ? "mx-auto max-w-5xl px-4 pb-16 sm:px-6" : "")}>
        {!readOnly && (
          <div className="mb-4 flex items-center justify-between">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#68758A] transition-colors hover:text-[#7966E8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            {meeting.isDemoGenerated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F0EDFF] px-3 py-1 text-[11px] font-bold text-[#7966E8] ring-1 ring-[#C9BEFF]">
                <Sparkles className="h-3 w-3" />
                Generated from Live Demo
              </span>
            )}
          </div>
        )}

        {/* Header Card */}
        <div className="evocs-card rounded-3xl p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EDFF] px-3 py-1 text-[11px] font-bold text-[#7966E8]">
                  <Sparkles className="h-3 w-3" />
                  AI Meeting Workspace
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCEBFF] px-2.5 py-1 text-[11px] font-bold text-[#397BC4]">
                  {meeting.source === "microphone" ? (
                    <Mic className="h-3 w-3" />
                  ) : (
                    <Monitor className="h-3 w-3" />
                  )}
                  {meeting.source === "microphone" ? "Microphone" : "Browser Tab"}
                </span>
                {readOnly && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF5E8] px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                    <Lock className="h-3 w-3" />
                    Read-only
                  </span>
                )}
              </div>

              <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight text-[#26334A] sm:text-3xl">
                {meeting.title}
              </h1>
              {meeting.description && (
                <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#68758A]">
                  {meeting.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#68758A]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#7966E8]" />
                  {meeting.date} · {meeting.timeRange}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#397BC4]" />
                  Duration: {meeting.durationFormatted}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#8E7BF0]" />
                  {meeting.speakers.length} Participants
                </span>
              </div>

              {/* Participant Avatars */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {meeting.speakers.map((spk, idx) => (
                  <span
                    key={spk.id}
                    className="inline-flex items-center gap-2 rounded-full border border-[#EAE8F4] bg-[#F8F7FF] py-1 pr-3 pl-1.5 text-xs font-semibold text-[#26334A]"
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold",
                        AVATAR_TONES[idx % AVATAR_TONES.length]
                      )}
                    >
                      {spk.initials}
                    </span>
                    {spk.name}
                    <span className="text-[11px] font-normal text-[#68758A]">
                      ({spk.role})
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {!readOnly && (
              <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                <button
                  type="button"
                  onClick={handleCopyNotes}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2 text-xs font-bold text-[#26334A] transition-colors hover:border-[#C9BEFF] hover:bg-[#F0EDFF]"
                >
                  {copiedNotes ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#7966E8]" />
                      Copy notes
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_18px_rgba(121,102,232,0.28)] transition-all hover:brightness-105"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Notes
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportOpen((prev) => !prev)}
                    aria-expanded={exportOpen}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE8F4] bg-white px-3.5 py-2 text-xs font-bold text-[#26334A] transition-colors hover:border-[#C9BEFF] hover:bg-[#F8F7FF]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#397BC4]" />
                    Export
                  </button>
                  {exportOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setExportOpen(false)}
                      />
                      <div className="absolute right-0 z-20 mt-2 w-48 rounded-2xl border border-[#EAE8F4] bg-white p-1.5 shadow-xl">
                        <button
                          type="button"
                          onClick={() => handleExport("md")}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#26334A] hover:bg-[#F0EDFF]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#7966E8]" />
                          Markdown (.md)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExport("txt")}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#26334A] hover:bg-[#F0EDFF]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#397BC4]" />
                          Plain Text (.txt)
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Tab Navigation */}
          <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-[#EAE8F4] pt-4">
            {(
              [
                { id: "all", label: "All Notes" },
                { id: "summary", label: "Summary & Decisions" },
                {
                  id: "actions",
                  label: `Action Items (${completedCount}/${meeting.actionItems.length})`,
                },
                {
                  id: "transcript",
                  label: `Full Transcript (${meeting.transcript.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-xs font-bold transition-colors",
                  activeTab === tab.id
                    ? "bg-[#F0EDFF] text-[#7966E8]"
                    : "text-[#68758A] hover:bg-[#F8F7FF] hover:text-[#26334A]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Sections */}
        <div className="mt-6 space-y-6">
          {showSummary && (
            <>
              {/* AI Summary Card with Subtle Lavender Background */}
              <section className="relative overflow-hidden rounded-3xl border border-[#C9BEFF]/70 bg-gradient-to-br from-[#F0EDFF] via-[#F8F7FF] to-[#DCEBFF]/45 p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <AIBrainSparkleBadge />
                    <div>
                      <h2 className="text-base font-bold text-[#26334A]">
                        AI Meeting Summary
                      </h2>
                      <p className="text-[11px] font-medium text-[#68758A]">
                        Synthesized overview of outcomes &amp; focus areas
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!readOnly &&
                      !isDemoMode &&
                      !meeting.summaryDetails &&
                      meeting.transcript.length > 0 && (
                        <button
                          type="button"
                          disabled={isGeneratingSummary}
                          onClick={handleGenerateSummary}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:brightness-105 disabled:opacity-60"
                        >
                          {isGeneratingSummary ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Generating Summary...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              Generate Summary
                            </>
                          )}
                        </button>
                      )}
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#7966E8] shadow-xs">
                      {meeting.summaryDetails ? "AI Generated" : "Pending AI Summary"}
                    </span>
                  </div>
                </div>
                {isGeneratingSummary && (
                  <p className="mt-3 rounded-xl border border-[#C9BEFF] bg-white/80 px-3.5 py-2 text-xs text-[#68758A]">
                    Adaption AI is analyzing {meeting.transcript.length} transcript segments. Reasoning models typically take 30–90 seconds...
                  </p>
                )}
                {summaryError && (
                  <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                    {summaryError}
                  </p>
                )}
                <p className="mt-4 text-sm leading-relaxed text-[#26334A]">
                  {meeting.summary}
                </p>
              </section>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Key Discussion Points */}
                <section className="evocs-card rounded-3xl p-6">
                  <h2 className="text-base font-bold text-[#26334A]">
                    Key Discussion Points
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {meeting.keyPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-[#F0EDFF] font-mono text-[11px] font-bold text-[#7966E8]">
                          {idx + 1}
                        </span>
                        <span className="text-sm leading-relaxed text-[#26334A]">
                          {point}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Decision Cards (Distinct Blue-Info Treatment) */}
                <section className="evocs-card rounded-3xl p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#DCEBFF] text-[#397BC4]">
                        <Gavel className="h-4 w-4" />
                      </span>
                      <h2 className="text-base font-bold text-[#26334A]">
                        Decisions
                      </h2>
                    </div>
                    <span className="rounded-full bg-[#DCEBFF] px-2.5 py-0.5 text-[11px] font-bold text-[#397BC4]">
                      {meeting.decisions.length} Confirmed
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {meeting.decisions.map((dec) => (
                      <div
                        key={dec.id}
                        className="rounded-2xl border border-[#DCEBFF] bg-[#DCEBFF]/25 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#26334A]">
                            {dec.title}
                          </h3>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                              dec.impact === "High"
                                ? "bg-[#7966E8] text-white"
                                : dec.impact === "Medium"
                                ? "bg-[#DCEBFF] text-[#397BC4]"
                                : "bg-white text-[#68758A]"
                            )}
                          >
                            {dec.impact} Impact
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#68758A]">
                          {dec.description}
                        </p>
                        <div className="mt-2.5 flex items-center gap-3 text-[11px] font-semibold text-[#397BC4]">
                          <span>Owner: {dec.owner}</span>
                          <span className="font-mono">{dec.timestamp}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Action Items (Mint Green Completion Treatment) */}
          {showActions && (
            <section className="evocs-card rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DDF5E8] text-emerald-800">
                    <ListChecks className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#26334A]">
                      Action Items
                    </h2>
                    <p className="text-xs text-[#68758A]">
                      {readOnly
                        ? "Follow-up tasks and assigned owners."
                        : "Click checkboxes to mark tasks complete."}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#DDF5E8] px-3 py-1 text-xs font-bold text-emerald-800">
                  {completedCount} of {meeting.actionItems.length} completed
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {meeting.actionItems.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "flex items-start justify-between gap-3 rounded-2xl border p-4 transition-all",
                      item.completed
                        ? "border-emerald-200 bg-[#DDF5E8]/45"
                        : "border-[#EAE8F4] bg-[#F8F7FF]/60 hover:border-[#C9BEFF] hover:bg-white"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {readOnly ? (
                        <span className="mt-0.5 shrink-0">
                          <CheckCircle2
                            className={cn(
                              "h-4.5 w-4.5",
                              item.completed
                                ? "text-emerald-700"
                                : "text-[#C9BEFF]"
                            )}
                          />
                        </span>
                      ) : (
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => toggleItem(meeting.id, item.id)}
                          aria-label={`Mark "${item.task}" complete`}
                          className="mt-0.5 h-4.5 w-4.5 cursor-pointer rounded border-[#C9BEFF] text-[#7966E8] accent-[#7966E8] focus:ring-[#7966E8]"
                        />
                      )}
                      <div>
                        <p
                          className={cn(
                            "text-sm font-semibold",
                            item.completed
                              ? "text-[#68758A] line-through"
                              : "text-[#26334A]"
                          )}
                        >
                          {item.task}
                        </p>
                        <p className="mt-1 text-xs text-[#68758A]">
                          Assignee:{" "}
                          <span className="font-semibold text-[#26334A]">
                            {item.assignee}
                          </span>{" "}
                          · Due {item.dueDate}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        item.completed
                          ? "bg-[#DDF5E8] text-emerald-800"
                          : "bg-[#F0EDFF] text-[#7966E8]"
                      )}
                    >
                      {item.completed ? "Done" : "Open"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Full Transcript */}
          {showTranscript && (
            <section className="evocs-card rounded-3xl p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-[#EAE8F4] pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-[#26334A]">
                    Full Transcript
                  </h2>
                  <p className="mt-0.5 text-xs text-[#68758A]">
                    {meeting.transcript.length} segments ·{" "}
                    {meeting.highlights.length} highlighted moments
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:w-56 sm:flex-none">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7966E8]" />
                    <input
                      type="text"
                      value={transcriptQuery}
                      onChange={(e) => setTranscriptQuery(e.target.value)}
                      placeholder="Search transcript..."
                      className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] py-1.5 pr-3 pl-8 text-xs text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyHighlighted((prev) => !prev)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors",
                      onlyHighlighted
                        ? "border-[#C9BEFF] bg-[#F0EDFF] text-[#7966E8]"
                        : "border-[#EAE8F4] bg-white text-[#68758A] hover:bg-[#F8F7FF]"
                    )}
                  >
                    <Star
                      className={cn(
                        "h-3.5 w-3.5",
                        onlyHighlighted
                          ? "fill-[#7966E8] text-[#7966E8]"
                          : "text-[#68758A]"
                      )}
                    />
                    Highlights only
                  </button>
                </div>
              </div>

              {meeting.highlights.length > 0 && (
                <div className="mt-4 rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF]/55 p-4">
                  <p className="text-xs font-bold text-[#7966E8]">
                    Highlighted Important Moments ({meeting.highlights.length})
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {meeting.highlights.map((hl) => (
                      <div
                        key={hl.id}
                        className="rounded-xl border border-[#EAE8F4] bg-white p-3"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#26334A]">
                            {hl.speakerLabel}
                          </span>
                          <span className="font-mono font-bold text-[#7966E8]">
                            {hl.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#26334A]">
                          &ldquo;{hl.quote}&rdquo;
                        </p>
                        {hl.note && (
                          <p className="mt-1 text-[11px] font-semibold text-[#397BC4]">
                            Note: {hl.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-3">
                {filteredTranscript.map((seg, idx) => {
                  const spk =
                    meeting.speakers.find((s) => s.id === seg.speakerId) ||
                    meeting.speakers[0];
                  return (
                    <div
                      key={seg.id}
                      className={cn(
                        "flex items-start gap-3.5 rounded-2xl border p-4",
                        seg.isHighlighted
                          ? "border-[#C9BEFF] bg-[#F0EDFF]/50"
                          : "border-[#EAE8F4] bg-[#F8F7FF]/55"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        )}
                      >
                        {spk?.initials || "S1"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#26334A]">
                              {seg.speakerLabel} · {seg.speakerName}
                            </span>
                            <span className="rounded-md bg-[#DCEBFF]/70 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#397BC4]">
                              {seg.timestamp}
                            </span>
                          </div>
                          {seg.isHighlighted && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#7966E8] shadow-xs">
                              <Star className="h-2.5 w-2.5 fill-[#7966E8] text-[#7966E8]" />
                              Highlighted
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#26334A]">
                          {seg.text}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {filteredTranscript.length === 0 && (
                  <EmptyStateIllustration
                    title="No transcript segments found"
                    description="Try adjusting your transcript search or highlight filter."
                  />
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {!readOnly && (
        <ShareModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          meeting={meeting}
        />
      )}
    </div>
  );
}
