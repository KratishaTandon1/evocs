"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Bookmark,
  Globe,
  Mic,
  Monitor,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Star,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Modal } from "@/components/shared/Modal";
import { AudioWaveform } from "@/components/recording/AudioWaveform";
import {
  CircularRecordingOrb,
  EmptyStateIllustration,
} from "@/components/graphics/EvocsIllustrations";
import { useRecordingSession, useTranscript } from "@/hooks";
import { TranscriptSegment } from "@/types/meeting";
import { cn, formatTimer } from "@/lib/utils";

const SPEAKER_BADGE_THEMES: Record<string, string> = {
  "spk-1": "bg-[#F0EDFF] text-[#7966E8] border-[#C9BEFF]",
  "spk-2": "bg-[#DCEBFF] text-[#397BC4] border-[#397BC4]/25",
  "spk-3": "bg-[#DDF5E8] text-emerald-800 border-emerald-300",
};

function RecordingStudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const autostartParam = searchParams.get("autostart") === "1";
  const modeParam = searchParams.get("mode");
  const forcedMode =
    modeParam === "demo" ? "demo" : modeParam === "live" ? "live" : undefined;

  const {
    config,
    setConfig,
    isDemoMode,
    hasStarted,
    isRecording,
    isPaused,
    isLiveFullyConnected,
    elapsedSeconds,
    speakers,
    transcriptSegments,
    totalDemoLines,
    visibleCount,
    latestSegment,
    highlights,
    confirmBeforeStop,
    defaultAutoScroll,
    micPermission,
    micError,
    isMicCapturing,
    audioLevels,
    recordedAudioUrl,
    backendStatus,
    backendError,
    startSession,
    togglePause,
    addHighlight,
    advanceDemoLine,
    finalizeAndQueueProcessing,
  } = useRecordingSession({
    autoStart: autostartParam && forcedMode === "demo",
    forcedMode,
  });

  const {
    searchQuery,
    setSearchQuery,
    autoScroll,
    setAutoScroll,
    showJumpLatest,
    containerRef,
    filteredSegments,
    handleScroll,
    jumpToLatest,
  } = useTranscript({
    segments: transcriptSegments,
    initialAutoScroll: defaultAutoScroll,
  });

  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [highlightNote, setHighlightNote] = useState("");
  const [highlightTargetSegment, setHighlightTargetSegment] =
    useState<TranscriptSegment | null>(null);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const finalizeLockRef = useRef(false);

  // Trigger real microphone permission & session start ONLY when user explicitly clicked Start Recording on /meetings/new
  const autostartRanRef = useRef(false);
  useEffect(() => {
    if (autostartParam && !autostartRanRef.current && !hasStarted) {
      autostartRanRef.current = true;
      startSession();
    }
  }, [autostartParam, hasStarted, startSession]);

  const openHighlightDialog = (segment?: TranscriptSegment) => {
    const target = segment || latestSegment;
    if (!target) return;
    setHighlightTargetSegment(target);
    setHighlightNote("");
    setHighlightModalOpen(true);
  };

  const handleSaveHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    const target = highlightTargetSegment || latestSegment;
    if (!target) return;
    addHighlight(target, highlightNote);
    setHighlightModalOpen(false);
    setHighlightNote("");
  };

  const confirmStopRecording = async () => {
    if (finalizeLockRef.current) return;
    finalizeLockRef.current = true;
    setIsFinalizing(true);
    setStopModalOpen(false);
    try {
      const { hasTranscript } = await finalizeAndQueueProcessing();
      if (!hasTranscript) {
        return;
      }
      router.push("/processing");
    } finally {
      finalizeLockRef.current = false;
      setIsFinalizing(false);
    }
  };

  const handleStopClick = () => {
    if (isFinalizing) return;
    if (confirmBeforeStop && hasStarted) {
      setStopModalOpen(true);
    } else {
      void confirmStopRecording();
    }
  };

  const handleSwitchToDemoMode = () => {
    setConfig({ ...config, mode: "demo", deviceLabel: "Simulated Microphone (Demo)" });
    router.replace("/recording?autostart=1&mode=demo");
  };

  const isSessionActive = hasStarted && (isDemoMode || isMicCapturing);

  // Honest status label — NEVER shows Recording or Connected unless genuinely active
  const statusPill = (() => {
    if (isDemoMode) {
      if (!hasStarted) return { label: "Demo Ready", cls: "bg-[#F0EDFF] text-[#7966E8]", dot: "bg-[#7966E8]" };
      return isRecording
        ? { label: "Demo Active", cls: "bg-[#F0EDFF] text-[#7966E8] ring-1 ring-[#C9BEFF]", dot: "bg-[#7966E8] animate-pulse" }
        : { label: "Demo Paused", cls: "bg-[#DCEBFF] text-[#397BC4]", dot: "bg-[#397BC4]" };
    }
    if (!hasStarted) {
      return { label: "Ready to Record", cls: "bg-[#DCEBFF] text-[#397BC4]", dot: "bg-[#397BC4]" };
    }
    if (micError) {
      return { label: "Mic Error", cls: "bg-rose-50 text-rose-700 ring-1 ring-rose-200", dot: "bg-rose-500" };
    }
    if (isPaused) {
      return { label: "Paused", cls: "bg-[#DCEBFF] text-[#397BC4]", dot: "bg-[#397BC4]" };
    }
    if (isLiveFullyConnected) {
      return { label: "Recording · Connected", cls: "bg-[#DDF5E8] text-emerald-800 ring-1 ring-emerald-300", dot: "bg-emerald-600 animate-pulse" };
    }
    if (isMicCapturing && backendStatus === "connecting") {
      return { label: "Connecting STT...", cls: "bg-[#F0EDFF] text-[#7966E8]", dot: "bg-[#7966E8] animate-pulse" };
    }
    if (isMicCapturing && backendStatus === "error") {
      return { label: "Mic Active · Backend Failed", cls: "bg-amber-50 text-amber-800 ring-1 ring-amber-200", dot: "bg-amber-500" };
    }
    return { label: "Not Recording", cls: "bg-slate-100 text-[#68758A]", dot: "bg-slate-400" };
  })();

  return (
    <div className="evocs-canvas flex min-h-screen flex-col text-[#26334A]">
      {/* Studio Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#EAE8F4] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] text-[#68758A] transition-colors hover:border-[#C9BEFF] hover:text-[#7966E8]"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="hidden sm:block">
              <Logo href="/" size="sm" />
            </div>
            <div className="hidden h-5 w-px bg-[#EAE8F4] sm:block" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-sm font-bold text-[#26334A] sm:text-base">
                  {config.title || "Live Microphone Session"}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                    isDemoMode
                      ? "border border-[#C9BEFF] bg-[#F0EDFF] text-[#7966E8]"
                      : "border border-[#DCEBFF] bg-[#DCEBFF]/70 text-[#397BC4]"
                  )}
                >
                  {isDemoMode ? "DEMO MODE" : "LIVE MICROPHONE"}
                </span>
              </div>
              <p className="hidden text-xs text-[#68758A] sm:block">
                {config.deviceLabel} · {config.language}
              </p>
            </div>
          </div>

          {/* Header Recording Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] px-3 py-1.5">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold", statusPill.cls)}>
                <span className={cn("h-2 w-2 rounded-full", statusPill.dot)} />
                {statusPill.label}
              </span>
              <span className="h-3.5 w-px bg-[#EAE8F4]" />
              <span className="font-mono text-sm font-bold tabular-nums text-[#26334A]">
                {formatTimer(elapsedSeconds)}
              </span>
            </div>

            {!isSessionActive && (
              <button
                type="button"
                onClick={startSession}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105"
              >
                <Mic className="h-3.5 w-3.5" />
                Start Recording
              </button>
            )}

            {isSessionActive && (
              <>
                <button
                  type="button"
                  onClick={() => openHighlightDialog()}
                  disabled={!latestSegment}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#C9BEFF] bg-[#F0EDFF] px-3 py-2 text-xs font-bold text-[#7966E8] transition-all hover:bg-[#7966E8] hover:text-white disabled:opacity-45"
                  title="Highlight Moment"
                >
                  <Star className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Highlight Moment</span>
                </button>

                <button
                  type="button"
                  onClick={togglePause}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors",
                    !isPaused
                      ? "border-[#EAE8F4] bg-white text-[#26334A] hover:border-[#C9BEFF] hover:bg-[#F8F7FF]"
                      : "border-[#DCEBFF] bg-[#DCEBFF] text-[#397BC4]"
                  )}
                >
                  {!isPaused ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Resume
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isFinalizing}
                  onClick={handleStopClick}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#397BC4] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_18px_rgba(121,102,232,0.3)] transition-all hover:brightness-105 disabled:opacity-60"
                >
                  <Square className="h-3 w-3 fill-current" />
                  {isFinalizing ? "Stopping..." : "Stop Recording"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Honest Connection & Error Banner (when mic or backend fails in Live Mode) */}
      {!isDemoMode && (micError || backendError) && (
        <div className="mx-auto mt-4 w-full max-w-[1440px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="space-y-1">
                {micError && (
                  <p>
                    <strong>Microphone Error:</strong> {micError}
                  </p>
                )}
                {backendError && (
                  <p>
                    <strong>Backend / Gnani STT Error:</strong> {backendError}
                  </p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={startSession}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 font-bold text-rose-800 hover:bg-rose-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
              <button
                type="button"
                onClick={handleSwitchToDemoMode}
                className="rounded-xl bg-[#7966E8] px-3 py-1.5 font-bold text-white hover:bg-[#8E7BF0]"
              >
                Use Demo Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two-Column Studio Workspace */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* LEFT COLUMN — VISUALIZER + CONTROLS + STATUS */}
        <section className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
          <div className="evocs-card relative overflow-hidden rounded-3xl p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#F0EDFF] blur-2xl"
            />
            <div className="relative flex flex-col items-center text-center">
              <div className="mb-4 flex w-full items-center justify-between gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", statusPill.cls)}>
                  <span className={cn("h-2 w-2 rounded-full", statusPill.dot)} />
                  {statusPill.label}
                </span>

                {!isDemoMode && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
                      backendStatus === "connected"
                        ? "bg-[#DDF5E8] text-emerald-800"
                        : backendStatus === "error"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-[#F8F7FF] text-[#68758A]"
                    )}
                  >
                    {backendStatus === "connected" ? (
                      <Wifi className="h-3 w-3" />
                    ) : (
                      <WifiOff className="h-3 w-3" />
                    )}
                    {backendStatus === "connected"
                      ? "Gnani Connected"
                      : backendStatus === "connecting"
                      ? "Connecting..."
                      : backendStatus === "error"
                      ? "Disconnected"
                      : "Not Connected"}
                  </span>
                )}
              </div>

              <CircularRecordingOrb active={isRecording} size="lg" />

              <div className="mt-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#68758A]">
                  Elapsed Duration
                </p>
                <p className="mt-1 font-mono text-4xl font-extrabold tracking-tight tabular-nums text-[#26334A]">
                  {formatTimer(elapsedSeconds)}
                </p>
              </div>

              {/* Real Web Audio API Waveform in Live Mode, smooth animated in Demo Mode */}
              <div className="mt-5 w-full">
                <AudioWaveform
                  active={isRecording}
                  levels={isDemoMode ? undefined : audioLevels}
                />
                {!isDemoMode && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#68758A]">
                    <ShieldCheck className="mr-1 inline h-3 w-3 text-[#397BC4]" />
                    Mic Permission: <span className="capitalize text-[#26334A]">{micPermission}</span>
                  </p>
                )}
              </div>

              {/* Controls */}
              {!isSessionActive ? (
                <div className="mt-5 flex w-full flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={startSession}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(121,102,232,0.3)] transition-all hover:brightness-105"
                  >
                    <Mic className="h-4 w-4" />
                    {isDemoMode ? "Start Demo Session" : "Start Microphone Recording"}
                  </button>
                  {!isDemoMode && recordedAudioUrl && (
                    <div className="rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] p-3 text-left">
                      <p className="mb-1.5 text-[11px] font-bold text-[#26334A]">
                        Captured Microphone Audio (MediaRecorder)
                      </p>
                      <audio
                        controls
                        src={recordedAudioUrl}
                        className="h-8 w-full"
                      />
                    </div>
                  )}
                  {!isDemoMode && (
                    <button
                      type="button"
                      onClick={handleSwitchToDemoMode}
                      className="rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] px-4 py-2 text-xs font-bold text-[#68758A] hover:border-[#C9BEFF] hover:text-[#7966E8]"
                    >
                      Or try Demo Mode (Simulated)
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openHighlightDialog()}
                    disabled={!latestSegment}
                    className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF] px-4 py-3 text-sm font-bold text-[#7966E8] transition-all hover:bg-[#7966E8] hover:text-white disabled:opacity-45"
                  >
                    <Star className="h-4 w-4" />
                    Highlight Moment
                  </button>

                  <button
                    type="button"
                    onClick={togglePause}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] px-3 py-2.5 text-xs font-bold text-[#26334A] transition-colors hover:border-[#C9BEFF] hover:bg-white"
                  >
                    {!isPaused ? (
                      <>
                        <Pause className="h-3.5 w-3.5 text-[#7966E8]" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-[#397BC4]" />
                        Resume
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isFinalizing}
                    onClick={handleStopClick}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#397BC4] px-3 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(121,102,232,0.28)] transition-all hover:brightness-105 disabled:opacity-60"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    {isFinalizing ? "Stopping..." : "Stop Recording"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Active Speakers */}
          <div className="evocs-card rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#26334A]">
                <Users className="h-4 w-4 text-[#7966E8]" />
                {isDemoMode ? "Active Speakers (Demo)" : "Speaker Capability"}
              </h2>
              <span className="rounded-full bg-[#DCEBFF] px-2.5 py-0.5 text-[11px] font-bold text-[#397BC4]">
                {isDemoMode ? `${speakers.length} simulated` : "Single-channel STT"}
              </span>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {speakers.map((spk) => {
                const isSpeaking =
                  isRecording && latestSegment?.speakerId === spk.id;
                const badgeClass =
                  SPEAKER_BADGE_THEMES[spk.id] || SPEAKER_BADGE_THEMES["spk-1"];
                return (
                  <div
                    key={spk.id}
                    className={cn(
                      "flex items-center justify-between rounded-2xl border px-3.5 py-2.5 transition-all",
                      isSpeaking
                        ? "border-[#C9BEFF] bg-[#F0EDFF]/65 shadow-xs"
                        : "border-[#EAE8F4] bg-[#F8F7FF]/60"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-xl border text-xs font-bold",
                          badgeClass
                        )}
                      >
                        {spk.initials}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#26334A]">
                          {spk.label} · {spk.name}
                        </p>
                        <p className="text-[11px] text-[#68758A]">{spk.role}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!isDemoMode && (
                <p className="rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] p-3 text-xs leading-relaxed text-[#68758A]">
                  Gnani streaming STT transcribes live utterances with UTC
                  timestamps. Speaker labels remain{" "}
                  <strong className="text-[#26334A]">Unassigned</strong> until a
                  dedicated diarization provider is enabled on the backend.
                </p>
              )}
            </div>
          </div>

          {/* Important Moments + Recording Metadata */}
          <div className="evocs-card flex flex-1 flex-col rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#26334A]">
                <Bookmark className="h-4 w-4 text-[#7966E8]" />
                Important Moments
              </h2>
              <span className="rounded-full bg-[#F0EDFF] px-2.5 py-0.5 text-[11px] font-bold text-[#7966E8]">
                {highlights.length}
              </span>
            </div>

            {highlights.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-[#C9BEFF] bg-[#F8F7FF] p-4 text-center">
                <p className="text-xs leading-relaxed text-[#68758A]">
                  Click <strong className="text-[#7966E8]">Highlight Moment</strong>{" "}
                  once transcript segments appear to bookmark key quotes.
                </p>
              </div>
            ) : (
              <div className="custom-scrollbar mt-3 max-h-52 space-y-2.5 overflow-y-auto pr-1">
                {highlights.map((hl) => (
                  <div
                    key={hl.id}
                    className="rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF]/55 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#26334A]">
                        {hl.speakerLabel}
                      </span>
                      <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#7966E8] ring-1 ring-[#EAE8F4]">
                        {hl.timestamp}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[#26334A]">
                      &ldquo;{hl.quote}&rdquo;
                    </p>
                    {hl.note && (
                      <p className="mt-1.5 rounded-xl bg-white px-2.5 py-1 text-[11px] font-semibold text-[#397BC4]">
                        Note: {hl.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#EAE8F4] pt-4 text-xs">
              <div className="rounded-xl bg-[#F8F7FF] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#68758A]">
                  Source
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#26334A]">
                  {config.source === "microphone" ? (
                    <Mic className="h-3.5 w-3.5 text-[#7966E8]" />
                  ) : (
                    <Monitor className="h-3.5 w-3.5 text-[#397BC4]" />
                  )}
                  {config.source === "microphone" ? "Microphone" : "Browser Tab"}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F7FF] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#68758A]">
                  Language
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#26334A]">
                  <Globe className="h-3.5 w-3.5 text-[#397BC4]" />
                  {config.language}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN — LIVE TRANSCRIPT PANEL */}
        <section className="evocs-card flex flex-col overflow-hidden rounded-3xl lg:col-span-7 xl:col-span-8 lg:h-[calc(100vh-116px)]">
          <div className="flex flex-col gap-3 border-b border-[#EAE8F4] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#26334A]">
                  Live Transcript
                </h2>
                {isLiveFullyConnected && !isPaused ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF5E8] px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
                    Gnani Live
                  </span>
                ) : isDemoMode && isRecording ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EDFF] px-2.5 py-0.5 text-[11px] font-bold text-[#7966E8]">
                    Demo Stream
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCEBFF] px-2.5 py-0.5 text-[11px] font-bold text-[#397BC4]">
                    {statusPill.label}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#68758A]">
                {isDemoMode
                  ? `${transcriptSegments.length} of ${totalDemoLines} simulated segments captured`
                  : `${transcriptSegments.length} live transcript segments received from Gnani`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-52 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7966E8]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search transcript..."
                  className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] py-1.5 pr-3 pl-8 text-xs text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                />
              </div>

              <button
                type="button"
                onClick={() => setAutoScroll((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors",
                  autoScroll
                    ? "border-[#C9BEFF] bg-[#F0EDFF] text-[#7966E8]"
                    : "border-[#EAE8F4] bg-white text-[#68758A] hover:bg-[#F8F7FF]"
                )}
              >
                Auto-scroll: {autoScroll ? "On" : "Off"}
              </button>

              {isDemoMode && visibleCount < totalDemoLines && (
                <button
                  type="button"
                  onClick={advanceDemoLine}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EAE8F4] bg-white px-2.5 py-1.5 text-xs font-bold text-[#26334A] hover:border-[#C9BEFF] hover:bg-[#F0EDFF]/50"
                >
                  <Plus className="h-3.5 w-3.5 text-[#7966E8]" />
                  Next line
                </button>
              )}
            </div>
          </div>

          <div className="relative flex-1 overflow-hidden bg-[#F8F7FF]/40">
            <div
              ref={containerRef}
              onScroll={handleScroll}
              className="custom-scrollbar h-full max-h-[560px] space-y-3 overflow-y-auto p-5 lg:max-h-none"
            >
              <AnimatePresence initial={false}>
                {filteredSegments.map((seg) => {
                  const spk =
                    speakers.find((s) => s.id === seg.speakerId) || speakers[0];
                  const badgeClass =
                    SPEAKER_BADGE_THEMES[seg.speakerId] ||
                    SPEAKER_BADGE_THEMES["spk-1"];
                  return (
                    <motion.div
                      key={seg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22 }}
                      className={cn(
                        "group relative rounded-2xl border p-4 transition-all",
                        seg.isHighlighted
                          ? "border-[#C9BEFF] bg-[#F0EDFF]/65 shadow-xs"
                          : "border-[#EAE8F4] bg-white hover:border-[#C9BEFF]"
                      )}
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold",
                            badgeClass
                          )}
                        >
                          {spk?.initials || "GS"}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#26334A]">
                                {seg.speakerLabel}
                              </span>
                              <span className="text-xs font-medium text-[#68758A]">
                                · {seg.speakerName}
                              </span>
                              <span className="rounded-lg bg-[#DCEBFF]/70 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#397BC4]">
                                {seg.timestamp}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {seg.isHighlighted && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#7966E8] shadow-xs">
                                  <Star className="h-2.5 w-2.5 fill-[#7966E8] text-[#7966E8]" />
                                  Highlighted
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => openHighlightDialog(seg)}
                                className="inline-flex items-center gap-1 rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-2.5 py-1 text-[11px] font-bold text-[#7966E8] transition-all hover:border-[#C9BEFF] hover:bg-[#F0EDFF] sm:opacity-0 sm:group-hover:opacity-100"
                              >
                                <Bookmark className="h-3 w-3" />
                                Highlight
                              </button>
                            </div>
                          </div>

                          <p className="mt-2 text-sm leading-relaxed text-[#26334A]">
                            {seg.text}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {filteredSegments.length === 0 && (
                <EmptyStateIllustration
                  title={
                    searchQuery
                      ? "No matching transcript lines"
                      : !hasStarted
                      ? "Click Start Recording to begin"
                      : backendStatus === "connected"
                      ? "Listening for speech..."
                      : "No live transcript segments yet"
                  }
                  description={
                    searchQuery
                      ? `No spoken segments matched "${searchQuery}".`
                      : !hasStarted
                      ? "Microphone permission is requested only when you start recording."
                      : backendStatus === "connected"
                      ? "Speak into your microphone; finalized Gnani utterances will appear here in real time."
                      : backendError ||
                        "Waiting for backend WebSocket connection and Gnani STT stream."
                  }
                />
              )}

              {isDemoMode &&
                isRecording &&
                visibleCount < totalDemoLines &&
                !searchQuery && (
                  <div className="flex items-center gap-2.5 px-2 py-2 text-xs font-medium text-[#68758A]">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7966E8] [animation-delay:0ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8E7BF0] [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#397BC4] [animation-delay:300ms]" />
                    </span>
                    <span>Listening for next speaker segment (Demo Mode)...</span>
                  </div>
                )}

              {isDemoMode && visibleCount >= totalDemoLines && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF] px-4 py-3 text-xs font-medium text-[#26334A]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#7966E8]" />
                  <span>
                    All {totalDemoLines} demo transcript segments have streamed.
                    Add highlights or click <strong>Stop Recording</strong> to
                    generate notes.
                  </span>
                </div>
              )}
            </div>

            {showJumpLatest && (
              <button
                type="button"
                onClick={jumpToLatest}
                className="absolute right-5 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-[#7966E8] px-3.5 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105"
              >
                <ArrowDown className="h-3.5 w-3.5" />
                Jump to latest
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Highlight Moment Modal */}
      <Modal
        open={highlightModalOpen}
        onClose={() => setHighlightModalOpen(false)}
        title="Highlight Important Moment"
        description="Save this timestamp to your meeting highlights and AI notes."
      >
        <form onSubmit={handleSaveHighlight} className="space-y-4">
          {highlightTargetSegment && (
            <div className="rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF]/60 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#26334A]">
                  {highlightTargetSegment.speakerLabel} ·{" "}
                  {highlightTargetSegment.speakerName}
                </span>
                <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#7966E8]">
                  {highlightTargetSegment.timestamp}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#26334A]">
                &ldquo;{highlightTargetSegment.text}&rdquo;
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="highlight-note-input"
              className="mb-1.5 block text-xs font-bold text-[#26334A]"
            >
              Optional Note
            </label>
            <input
              id="highlight-note-input"
              type="text"
              autoFocus
              value={highlightNote}
              onChange={(e) => setHighlightNote(e.target.value)}
              placeholder="e.g., Key decision on release freeze timeline"
              className="w-full rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2.5 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white focus:ring-2 focus:ring-[#7966E8]/15"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHighlightModalOpen(false)}
              className="rounded-xl border border-[#EAE8F4] px-4 py-2 text-sm font-semibold text-[#68758A] hover:bg-[#F8F7FF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7966E8] px-4 py-2 text-sm font-bold text-white hover:bg-[#8E7BF0]"
            >
              <Star className="h-4 w-4" />
              Save Highlight
            </button>
          </div>
        </form>
      </Modal>

      {/* Stop Recording Confirmation Dialog */}
      <Modal
        open={stopModalOpen}
        onClose={() => setStopModalOpen(false)}
        title="Finish Recording & Generate Notes?"
        description="Stopping releases the microphone, closes the live stream, and sends the transcript for AI summary generation."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-[#DCEBFF] bg-[#DCEBFF]/45 p-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#397BC4]" />
            <div className="text-xs leading-relaxed text-[#26334A]">
              <p className="font-bold">
                Session Snapshot ({formatTimer(elapsedSeconds)})
              </p>
              <p className="mt-0.5 text-[#68758A]">
                {transcriptSegments.length} transcript segment
                {transcriptSegments.length === 1 ? "" : "s"} and{" "}
                {highlights.length} highlighted moment
                {highlights.length === 1 ? "" : "s"} captured.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStopModalOpen(false)}
              className="rounded-xl border border-[#EAE8F4] px-4 py-2 text-sm font-semibold text-[#68758A] hover:bg-[#F8F7FF]"
            >
              Continue Recording
            </button>
            <button
              type="button"
              disabled={isFinalizing}
              onClick={confirmStopRecording}
              className="rounded-xl bg-gradient-to-r from-[#7966E8] to-[#397BC4] px-4 py-2 text-sm font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
            >
              {isFinalizing ? "Stopping..." : "Stop & Generate Notes"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function LiveRecordingStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="evocs-canvas min-h-screen p-8">
          <div className="mx-auto h-64 max-w-5xl animate-pulse rounded-3xl border border-[#EAE8F4] bg-white" />
        </div>
      }
    >
      <RecordingStudioContent />
    </Suspense>
  );
}
