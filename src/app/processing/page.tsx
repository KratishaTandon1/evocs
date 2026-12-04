"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { useApp } from "@/context/AppContext";
import { cn, formatTimer } from "@/lib/utils";

const PROCESSING_STAGES = [
  {
    title: "Recording completed",
    subtitle: "Microphone tracks released and audio stream closed cleanly.",
  },
  {
    title: "Preparing transcript",
    subtitle: "Aligning captured Gnani timestamps and segments.",
  },
  {
    title: "Generating meeting summary",
    subtitle: "Synthesizing key discussion themes via Adaption AI.",
  },
  {
    title: "Extracting decisions",
    subtitle: "Identifying confirmed approvals with transcript evidence.",
  },
  {
    title: "Organizing action items",
    subtitle: "Formatting follow-up tasks, assignees, and due dates.",
  },
];

export default function ProcessingPage() {
  const router = useRouter();
  const {
    completeProcessingAndSaveMeeting,
    pendingSessionResult,
    showToast,
  } = useApp();
  const [completedCount, setCompletedCount] = useState(2);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const isRunningRef = useRef(false);
  const didAutoTriggerRef = useRef(false);

  const isSessionDemo = pendingSessionResult?.config.mode === "demo";

  const runSummaryGeneration = useCallback(async () => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;
    setIsGenerating(true);
    setProcessingError(null);
    setCompletedCount(2);
    setElapsedSeconds(0);

    try {
      const saved = await completeProcessingAndSaveMeeting();
      setCompletedCount(PROCESSING_STAGES.length);
      showToast(
        isSessionDemo ? "Simulated AI notes ready" : "AI notes ready",
        "Your summary, decisions, and action items have been organized."
      );
      if (saved) {
        router.replace(`/notes/${saved.id}`);
      } else {
        router.replace("/dashboard");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to generate AI notes.";
      setProcessingError(message);
      showToast("AI notes generation failed", message, "info");
    } finally {
      isRunningRef.current = false;
      setIsGenerating(false);
    }
  }, [completeProcessingAndSaveMeeting, isSessionDemo, router, showToast]);

  useEffect(() => {
    if (didAutoTriggerRef.current) return;
    didAutoTriggerRef.current = true;
    void runSummaryGeneration();
  }, [runSummaryGeneration]);

  // Live elapsed timer and smooth sub-stage feedback while Adaption Labs processes
  useEffect(() => {
    if (!isGenerating) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isGenerating]);

  const progressPercent = isGenerating
    ? Math.min(92, Math.max(40, 40 + Math.round((elapsedSeconds / 115) * 52)))
    : Math.round((completedCount / PROCESSING_STAGES.length) * 100);

  return (
    <div className="evocs-canvas flex min-h-screen flex-col items-center justify-center px-4 py-12 text-[#26334A]">
      <div className="w-full max-w-xl">
        <div className="mb-8 flex justify-center">
          <Logo href="/" size="lg" showBadge />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="evocs-card rounded-3xl p-7 sm:p-9"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EDFF] px-3 py-1 text-xs font-bold text-[#7966E8]">
              <Sparkles className="h-3.5 w-3.5" />
              {isSessionDemo
                ? "Simulated Demo Processing"
                : "Adaption Labs AI Processing"}
            </span>
            <div className="flex items-center gap-2">
              {isGenerating && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F7FF] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#68758A] ring-1 ring-[#EAE8F4]">
                  <Clock className="h-3 w-3 text-[#7966E8]" />
                  {formatTimer(elapsedSeconds)}
                </span>
              )}
              <span className="font-mono text-xs font-bold text-[#397BC4]">
                {progressPercent}%
              </span>
            </div>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#26334A]">
            Turning your conversation into smart notes
          </h1>
          <p className="mt-1.5 text-sm text-[#68758A]">
            Structuring transcript segments, extracting decisions, and formatting
            action items.
          </p>

          <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full bg-[#F0EDFF]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#7966E8] via-[#8E7BF0] to-[#397BC4]"
              initial={{ width: "20%" }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            />
          </div>

          {processingError ? (
            <div className="mt-6 space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="font-bold">Could not generate Adaption AI notes</p>
                  <p className="mt-1 leading-relaxed">{processingError}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pendingSessionResult && (
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void runSummaryGeneration()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7966E8] px-3.5 py-2 font-bold text-white hover:bg-[#8E7BF0] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={cn("h-3.5 w-3.5", isGenerating && "animate-spin")}
                    />
                    {isGenerating ? "Generating..." : "Retry Generate Summary"}
                  </button>
                )}
                <Link
                  href="/meetings/new"
                  className="rounded-xl border border-rose-300 bg-white px-3.5 py-2 font-bold text-rose-800 hover:bg-rose-100"
                >
                  New Meeting
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-xl border border-rose-300 bg-white px-3.5 py-2 font-bold text-rose-800 hover:bg-rose-100"
                >
                  Return to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-7 space-y-3">
              {PROCESSING_STAGES.map((stage, idx) => {
                const isDone = idx < completedCount;
                const isActive =
                  idx === completedCount &&
                  completedCount < PROCESSING_STAGES.length;
                return (
                  <div
                    key={stage.title}
                    className={cn(
                      "flex items-start gap-3.5 rounded-2xl border p-3.5 transition-all",
                      isDone
                        ? "border-emerald-200 bg-[#DDF5E8]/55"
                        : isActive
                        ? "border-[#C9BEFF] bg-[#F0EDFF]/70"
                        : "border-[#EAE8F4] bg-[#F8F7FF] opacity-65"
                    )}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                      ) : isActive ? (
                        <Loader2 className="h-5 w-5 animate-spin text-[#7966E8]" />
                      ) : (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#C9BEFF] text-[10px] font-bold text-[#68758A]">
                          {idx + 1}
                        </span>
                      )}
                    </div>
                    <div>
                      <p
                        className={cn(
                          "text-sm font-bold",
                          isDone
                            ? "text-[#26334A]"
                            : isActive
                            ? "text-[#7966E8]"
                            : "text-[#68758A]"
                        )}
                      >
                        {stage.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#68758A]">
                        {isActive && !isSessionDemo && elapsedSeconds >= 8
                          ? `Reasoning model is analyzing ${
                              pendingSessionResult?.transcript.length || ""
                            } transcript segments (${elapsedSeconds}s elapsed — can take up to 2 min)...`
                          : stage.subtitle}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#DCEBFF] bg-[#DCEBFF]/50 p-3.5 text-xs text-[#26334A]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#397BC4]" />
            <span>
              {isSessionDemo
                ? "Demo Mode: simulated local AI processing without external API calls."
                : isGenerating && elapsedSeconds >= 10
                ? "Still waiting on Adaption Labs Responses API — please keep this tab open. Duplicate requests are prevented automatically."
                : "Live Mode: calling EVOCS Backend -> Adaption Labs Responses API."}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
