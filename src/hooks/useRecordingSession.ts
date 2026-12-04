"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";
import { BackendTranscriptionSocket } from "@/services/contracts";
import { Highlight, RecordingSession, TranscriptSegment } from "@/types/meeting";
import { formatTimer } from "@/lib/utils";
import { useAudioCapture } from "./useAudioCapture";

export type BackendConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "error"
  | "stopped";

export function useRecordingSession(options?: {
  autoStart?: boolean;
  forcedMode?: "live" | "demo";
}) {
  const {
    activeRecordingConfig,
    setActiveRecordingConfig,
    getDefaultSpeakers,
    getSimulatedTranscriptScript,
    setPendingSessionResult,
    services,
    settings,
    isDemoMode: envDemoMode,
    showToast,
  } = useApp();

  const resolvedMode: "live" | "demo" =
    options?.forcedMode ||
    activeRecordingConfig.mode ||
    (envDemoMode ? "demo" : "live");
  const isSessionDemo = resolvedMode === "demo";

  const audioCapture = useAudioCapture();

  const demoSpeakers = useMemo(() => getDefaultSpeakers(), [getDefaultSpeakers]);
  const demoScript = useMemo(
    () => getSimulatedTranscriptScript(),
    [getSimulatedTranscriptScript]
  );

  const [hasStarted, setHasStarted] = useState(
    Boolean(options?.autoStart && isSessionDemo)
  );
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [startedAt, setStartedAt] = useState<string>("");
  const [highlights, setHighlights] = useState<Highlight[]>([]);

  // Demo mode state
  const [demoVisibleCount, setDemoVisibleCount] = useState(() =>
    isSessionDemo ? Math.min(3, demoScript.length) : 0
  );

  // Live backend + Gnani STT state
  const [backendStatus, setBackendStatus] =
    useState<BackendConnectionState>("idle");
  const [backendError, setBackendError] = useState<string | null>(null);
  const [backendMeetingId, setBackendMeetingId] = useState<string | null>(null);
  const [liveSegments, setLiveSegments] = useState<TranscriptSegment[]>([]);

  const wsSocketRef = useRef<BackendTranscriptionSocket | null>(null);
  const backendMeetingIdRef = useRef<string | null>(null);
  const liveSegmentsRef = useRef<TranscriptSegment[]>([]);
  const pendingPcmBufferRef = useRef<ArrayBuffer[]>([]);

  const isLiveMicActive =
    !isSessionDemo && audioCapture.isCapturing && !audioCapture.isPaused;
  const isLiveFullyConnected =
    isLiveMicActive && backendStatus === "connected";

  const isRecording = isSessionDemo
    ? hasStarted && !isPaused
    : isLiveMicActive;

  // Elapsed meeting timer (only ticks while genuinely capturing/demo-active and unpaused)
  useEffect(() => {
    if (!isRecording) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  // Progressive transcript simulation (strictly Demo Mode only)
  useEffect(() => {
    if (!isSessionDemo || !isRecording) return;
    if (demoVisibleCount >= demoScript.length) return;

    const interval = setInterval(() => {
      setDemoVisibleCount((prev) =>
        prev < demoScript.length ? prev + 1 : prev
      );
    }, 3600);

    return () => clearInterval(interval);
  }, [isSessionDemo, isRecording, demoVisibleCount, demoScript.length]);

  const highlightedSegmentIds = useMemo(
    () => new Set(highlights.map((h) => h.segmentId).filter(Boolean)),
    [highlights]
  );

  const transcriptSegments: TranscriptSegment[] = useMemo(() => {
    const base = isSessionDemo
      ? demoScript.slice(0, demoVisibleCount)
      : liveSegments;
    return base.map((seg) => ({
      ...seg,
      isHighlighted: highlightedSegmentIds.has(seg.id),
    }));
  }, [isSessionDemo, demoScript, demoVisibleCount, liveSegments, highlightedSegmentIds]);

  const speakers = useMemo(() => {
    if (isSessionDemo) return demoSpeakers;
    return [];
  }, [isSessionDemo, demoSpeakers]);

  const startSession = useCallback(async () => {
    setBackendError(null);
    pendingPcmBufferRef.current = [];

    if (isSessionDemo) {
      setHasStarted(true);
      setIsPaused(false);
      setStartedAt(new Date().toISOString());
      return true;
    }

    setHasStarted(true);
    setIsPaused(false);
    setBackendStatus("connecting");
    liveSegmentsRef.current = [];
    setLiveSegments([]);

    // 1. Request real browser microphone permission + MediaRecorder + Web Audio waveform
    const micOk = await audioCapture.startCapture({
      deviceId: activeRecordingConfig.deviceId,
      onPcmChunk: (pcm16) => {
        if (wsSocketRef.current?.isOpen) {
          wsSocketRef.current.sendPcmChunk(pcm16);
        } else if (pendingPcmBufferRef.current.length < 100) {
          // Buffer initial ~2s of speech while backend WebSocket handshake finishes
          pendingPcmBufferRef.current.push(pcm16);
        }
      },
    });

    if (!micOk) {
      setBackendStatus("error");
      return false;
    }

    setStartedAt(new Date().toISOString());

    // 2. Clean up any previous failed backend session before reconnecting
    if (wsSocketRef.current) {
      await wsSocketRef.current.stopAndClose().catch(() => {});
      wsSocketRef.current = null;
    }
    if (backendMeetingIdRef.current && services.recordings.stopLiveRecording) {
      await services.recordings
        .stopLiveRecording(backendMeetingIdRef.current)
        .catch(() => {});
      backendMeetingIdRef.current = null;
      setBackendMeetingId(null);
    }

    // 3. Connect to EVOCS backend recording & Gnani WebSocket STT stream
    try {
      const created = await services.recordings.createSession(
        activeRecordingConfig
      );
      backendMeetingIdRef.current = created.id;
      setBackendMeetingId(created.id);

      if (!services.recordings.connectLiveTranscription) {
        throw new Error(
          "Recording service does not support live WebSocket transcription."
        );
      }

      const socket = await services.recordings.connectLiveTranscription(
        created.id,
        activeRecordingConfig.language || "English (US)",
        {
          onReady: () => {
            setBackendStatus("connected");
          },
          onTranscript: (segment) => {
            const next = [...liveSegmentsRef.current, segment];
            liveSegmentsRef.current = next;
            setLiveSegments(next);
          },
          onError: (err) => {
            setBackendStatus("error");
            setBackendError(err.message);
            showToast("Transcription Error", err.message, "info");
          },
          onStopped: () => {
            setBackendStatus("stopped");
          },
        }
      );

      wsSocketRef.current = socket;

      // Flush buffered initial PCM chunks immediately once WebSocket is ready
      while (pendingPcmBufferRef.current.length > 0 && socket.isOpen) {
        const buf = pendingPcmBufferRef.current.shift();
        if (buf) socket.sendPcmChunk(buf);
      }

      setBackendStatus("connected");
      showToast(
        "Microphone & Gnani STT connected",
        "Live audio is streaming to the backend."
      );
      return true;
    } catch (err) {
      pendingPcmBufferRef.current = [];
      const message =
        err instanceof Error
          ? err.message
          : "Failed to connect to EVOCS backend.";
      setBackendStatus("error");
      setBackendError(message);
      showToast("Backend connection failed", message, "info");
      return false;
    }
  }, [
    isSessionDemo,
    audioCapture,
    activeRecordingConfig,
    services.recordings,
    showToast,
  ]);

  const togglePause = useCallback(async () => {
    if (!hasStarted) return;

    if (isSessionDemo) {
      setIsPaused((prev) => {
        const nextPaused = !prev;
        showToast(
          nextPaused ? "Recording paused" : "Recording resumed",
          nextPaused
            ? "Demo timer and transcript paused."
            : "Demo transcript stream resumed.",
          "info"
        );
        return nextPaused;
      });
      return;
    }

    if (audioCapture.isPaused) {
      await audioCapture.resumeCapture();
      setIsPaused(false);
      showToast("Recording resumed", "Microphone capture resumed.", "info");
    } else {
      await audioCapture.pauseCapture();
      setIsPaused(true);
      showToast("Recording paused", "Microphone capture paused.", "info");
    }
  }, [hasStarted, isSessionDemo, audioCapture, showToast]);

  const addHighlight = useCallback(
    (target: TranscriptSegment, note?: string) => {
      const newHighlight: Highlight = {
        id: `hl-live-${Date.now()}`,
        timestamp: target.timestamp,
        elapsedSeconds: target.elapsedSeconds,
        segmentId: target.id,
        quote: target.text,
        note: note?.trim() || undefined,
        speakerLabel: `${target.speakerLabel}${
          target.speakerName ? ` (${target.speakerName})` : ""
        }`,
        createdAt: formatTimer(elapsedSeconds),
      };
      setHighlights((prev) => [newHighlight, ...prev]);
      showToast(
        "Moment highlighted",
        `Saved timestamp ${target.timestamp} to Important Moments.`
      );
      return newHighlight;
    },
    [elapsedSeconds, showToast]
  );

  const advanceDemoLine = useCallback(() => {
    if (!isSessionDemo) return;
    setDemoVisibleCount((prev) =>
      prev < demoScript.length ? prev + 1 : prev
    );
  }, [isSessionDemo, demoScript.length]);

  const finalizeAndQueueProcessing = useCallback(async (): Promise<{
    hasTranscript: boolean;
    segmentCount: number;
  }> => {
    if (!isSessionDemo) {
      await audioCapture.stopCapture();
      pendingPcmBufferRef.current = [];
      if (wsSocketRef.current) {
        await wsSocketRef.current.stopAndClose();
        wsSocketRef.current = null;
      }
      if (backendMeetingIdRef.current && services.recordings.stopLiveRecording) {
        await services.recordings
          .stopLiveRecording(backendMeetingIdRef.current)
          .catch(() => {});
      }
      setBackendStatus("stopped");
    }

    const capturedSegments = isSessionDemo
      ? demoScript.slice(0, demoVisibleCount).map((seg) => ({
          ...seg,
          isHighlighted: highlightedSegmentIds.has(seg.id),
        }))
      : liveSegmentsRef.current.map((seg) => ({
          ...seg,
          isHighlighted: highlightedSegmentIds.has(seg.id),
        }));

    if (!isSessionDemo && capturedSegments.length === 0) {
      setPendingSessionResult(null);
      const msg =
        backendError ||
        "No transcript segments were received from Gnani STT. Verify your microphone audio, backend connection, and GNANI_API_KEY before generating notes.";
      setBackendError(msg);
      return { hasTranscript: false, segmentCount: 0 };
    }

    setPendingSessionResult({
      meetingId: backendMeetingIdRef.current || undefined,
      config: { ...activeRecordingConfig, mode: resolvedMode },
      durationSeconds: Math.max(elapsedSeconds, 1),
      transcript: capturedSegments,
      highlights,
      speakers,
      recordedAudioUrl: audioCapture.recordedAudioUrl || undefined,
    });

    return { hasTranscript: true, segmentCount: capturedSegments.length };
  }, [
    isSessionDemo,
    audioCapture,
    services.recordings,
    demoScript,
    demoVisibleCount,
    highlightedSegmentIds,
    backendError,
    setPendingSessionResult,
    activeRecordingConfig,
    resolvedMode,
    elapsedSeconds,
    highlights,
    speakers,
  ]);

  // Cleanup WebSocket on unmount
  useEffect(() => {
    return () => {
      if (wsSocketRef.current) {
        void wsSocketRef.current.stopAndClose();
        wsSocketRef.current = null;
      }
    };
  }, []);

  const session: RecordingSession = useMemo(
    () => ({
      id: backendMeetingId || "active-session",
      config: activeRecordingConfig,
      status: isRecording ? "recording" : isPaused ? "paused" : "idle",
      elapsedSeconds,
      startedAt,
      speakers,
      transcript: transcriptSegments,
      highlights,
      isSimulated: isSessionDemo,
    }),
    [
      backendMeetingId,
      activeRecordingConfig,
      isRecording,
      isPaused,
      elapsedSeconds,
      startedAt,
      speakers,
      transcriptSegments,
      highlights,
      isSessionDemo,
    ]
  );

  const latestSegment = transcriptSegments[transcriptSegments.length - 1];

  return {
    session,
    config: activeRecordingConfig,
    setConfig: setActiveRecordingConfig,
    isDemoMode: isSessionDemo,
    hasStarted,
    isRecording,
    isPaused,
    isLiveFullyConnected,
    elapsedSeconds,
    speakers,
    transcriptSegments,
    totalDemoLines: demoScript.length,
    visibleCount: demoVisibleCount,
    latestSegment,
    highlights,
    confirmBeforeStop: settings.confirmBeforeStop,
    defaultAutoScroll: settings.autoScrollTranscript,
    // Real audio & backend status
    micPermission: audioCapture.permissionState,
    micError: audioCapture.captureError,
    isMicCapturing: audioCapture.isCapturing,
    audioLevels: isSessionDemo ? undefined : audioCapture.audioLevels,
    recordedAudioUrl: audioCapture.recordedAudioUrl,
    backendStatus,
    backendError,
    backendMeetingId,
    startSession,
    togglePause,
    addHighlight,
    advanceDemoLine,
    finalizeAndQueueProcessing,
  };
}
