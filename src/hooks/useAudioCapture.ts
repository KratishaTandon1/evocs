"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicPermissionState =
  | "prompt"
  | "granted"
  | "denied"
  | "unsupported"
  | "requesting";

export interface AudioInputDeviceInfo {
  deviceId: string;
  label: string;
  groupId: string;
}

const WAVEFORM_BAR_COUNT = 28;
const TARGET_SAMPLE_RATE = 16000;

function downsampleToPcm16(
  input: Float32Array,
  inputSampleRate: number,
  outputSampleRate: number
): ArrayBuffer {
  if (inputSampleRate === outputSampleRate) {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      const clamped = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    }
    return buffer;
  }

  const ratio = inputSampleRate / outputSampleRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const buffer = new ArrayBuffer(newLength * 2);
  const view = new DataView(buffer);

  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < newLength) {
    const nextOffsetBuffer = Math.min(
      input.length,
      Math.round((offsetResult + 1) * ratio)
    );
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer; i++) {
      accum += input[i];
      count++;
    }
    const sample = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(
      offsetResult * 2,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  return buffer;
}

function getSupportedRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export function useAudioCapture() {
  const [devices, setDevices] = useState<AudioInputDeviceInfo[]>([]);
  const [permissionState, setPermissionState] =
    useState<MicPermissionState>("prompt");
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(() =>
    Array(WAVEFORM_BAR_COUNT).fill(12)
  );
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recorderMimeType, setRecorderMimeType] = useState<string>("");

  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const onPcmChunkRef = useRef<((pcm16: ArrayBuffer) => void) | null>(null);
  const isPausedRef = useRef(false);

  const refreshPermissionState = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setPermissionState("unsupported");
      return "unsupported" as MicPermissionState;
    }

    if (navigator.permissions?.query) {
      try {
        const status = await navigator.permissions.query({
          name: "microphone" as PermissionName,
        });
        const mapped = status.state as MicPermissionState;
        setPermissionState(mapped);
        status.onchange = () => {
          setPermissionState(status.state as MicPermissionState);
        };
        return mapped;
      } catch {
        // Firefox / Safari may not support querying "microphone" permission
      }
    }
    return permissionState;
  }, [permissionState]);

  const enumerateMicrophones = useCallback(async (): Promise<
    AudioInputDeviceInfo[]
  > => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      setPermissionState("unsupported");
      return [];
    }

    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const mics = all
        .filter((d) => d.kind === "audioinput")
        .map((d, idx) => ({
          deviceId: d.deviceId,
          groupId: d.groupId,
          label:
            d.label ||
            (d.deviceId === "default"
              ? "System Default Microphone"
              : `Microphone ${idx + 1} (label hidden until permission granted)`),
        }));
      setDevices(mics);
      return mics;
    } catch {
      return [];
    }
  }, []);

  const stopWaveformLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const releaseResources = useCallback(() => {
    stopWaveformLoop();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // ignore
      }
      analyserRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }

    mediaRecorderRef.current = null;
    onPcmChunkRef.current = null;
    isPausedRef.current = false;
    setIsCapturing(false);
    setIsPaused(false);
    setAudioLevels(Array(WAVEFORM_BAR_COUNT).fill(12));
  }, [stopWaveformLoop]);

  const startWaveformLoop = useCallback(() => {
    stopWaveformLoop();
    const analyser = analyserRef.current;
    if (!analyser) return;

    const frequencyData = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!analyserRef.current) return;
      if (isPausedRef.current) {
        setAudioLevels(Array(WAVEFORM_BAR_COUNT).fill(14));
      } else {
        analyserRef.current.getByteFrequencyData(frequencyData);
        const step = Math.max(
          1,
          Math.floor(frequencyData.length / WAVEFORM_BAR_COUNT)
        );
        const bars: number[] = [];
        for (let i = 0; i < WAVEFORM_BAR_COUNT; i++) {
          const start = i * step;
          let sum = 0;
          let count = 0;
          for (
            let j = start;
            j < Math.min(frequencyData.length, start + step);
            j++
          ) {
            sum += frequencyData[j];
            count++;
          }
          const avg = count > 0 ? sum / count : 0;
          // Normalize 0..255 -> 12..100%
          const pct = Math.min(100, Math.max(12, Math.round((avg / 255) * 115)));
          bars.push(pct);
        }
        setAudioLevels(bars);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [stopWaveformLoop]);

  const startCapture = useCallback(
    async (options?: {
      deviceId?: string;
      onPcmChunk?: (pcm16Mono16k: ArrayBuffer) => void;
    }): Promise<boolean> => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        const msg =
          "This browser does not support MediaDevices / MediaRecorder microphone capture.";
        setPermissionState("unsupported");
        setCaptureError(msg);
        return false;
      }

      releaseResources();
      setCaptureError(null);
      setPermissionState("requesting");
      onPcmChunkRef.current = options?.onPcmChunk || null;

      try {
        const audioConstraints: MediaTrackConstraints = {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          ...(options?.deviceId && options.deviceId !== "default"
            ? { deviceId: { exact: options.deviceId } }
            : {}),
        };

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraints,
          video: false,
        });

        streamRef.current = stream;
        setPermissionState("granted");

        // Refresh device labels now that permission has been granted
        enumerateMicrophones().catch(() => {});

        // 1. MediaRecorder captures actual microphone audio chunks
        const mimeType = getSupportedRecorderMimeType();
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        setRecorderMimeType(recorder.mimeType || mimeType || "audio/webm");

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          if (chunksRef.current.length > 0) {
            const blob = new Blob(chunksRef.current, {
              type: recorder.mimeType || "audio/webm",
            });
            const url = URL.createObjectURL(blob);
            setRecordedAudioUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return url;
            });
          }
        };

        recorder.start(250);
        mediaRecorderRef.current = recorder;

        // 2. Web Audio API for real-time AnalyserNode waveform + 16kHz PCM16 streaming
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") {
          await audioCtx.resume();
        }
        audioContextRef.current = audioCtx;

        const sourceNode = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        analyserRef.current = analyser;
        sourceNode.connect(analyser);

        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        // Connect processor through a silent gain node so onaudioprocess fires without echoing mic audio to speakers
        const silentGain = audioCtx.createGain();
        silentGain.gain.value = 0;

        processor.onaudioprocess = (audioEvent) => {
          if (isPausedRef.current) return;
          if (mediaRecorderRef.current?.state !== "recording") return;
          const callback = onPcmChunkRef.current;
          if (!callback) return;

          const inputSamples = audioEvent.inputBuffer.getChannelData(0);
          const pcm16 = downsampleToPcm16(
            inputSamples,
            audioCtx.sampleRate,
            TARGET_SAMPLE_RATE
          );
          callback(pcm16);
        };

        sourceNode.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(audioCtx.destination);

        isPausedRef.current = false;
        setIsCapturing(true);
        setIsPaused(false);
        startWaveformLoop();

        return true;
      } catch (err) {
        releaseResources();
        let message = "Unable to access microphone.";
        if (err instanceof DOMException) {
          if (
            err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError"
          ) {
            setPermissionState("denied");
            message =
              "Microphone permission was denied. Please allow microphone access in your browser site settings and try again.";
          } else if (
            err.name === "NotFoundError" ||
            err.name === "DevicesNotFoundError"
          ) {
            message =
              "No microphone device was found. Connect a microphone and refresh devices.";
          } else if (err.name === "NotReadableError") {
            message =
              "Microphone is currently in use by another application or could not be read.";
          } else {
            message = err.message || message;
          }
        } else if (err instanceof Error) {
          message = err.message;
        }
        setCaptureError(message);
        return false;
      }
    },
    [enumerateMicrophones, releaseResources, startWaveformLoop]
  );

  const pauseCapture = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.pause();
    }
    if (audioContextRef.current && audioContextRef.current.state === "running") {
      await audioContextRef.current.suspend().catch(() => {});
    }
    isPausedRef.current = true;
    setIsPaused(true);
  }, []);

  const resumeCapture = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "paused") {
      recorder.resume();
    }
    if (audioContextRef.current && audioContextRef.current.state === "suspended") {
      await audioContextRef.current.resume().catch(() => {});
    }
    isPausedRef.current = false;
    setIsPaused(false);
  }, []);

  const stopCapture = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        const origOnStop = recorder.onstop;
        recorder.onstop = (ev) => {
          origOnStop?.call(recorder, ev);
          resolve();
        };
        try {
          recorder.stop();
        } catch {
          resolve();
        }
      });
    }
    releaseResources();
  }, [releaseResources]);

  // Listen for hardware device changes (without requesting permission)
  useEffect(() => {
    let active = true;

    async function syncInitialDevices() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        if (active) setPermissionState("unsupported");
        return;
      }

      if (navigator.permissions?.query) {
        try {
          const status = await navigator.permissions.query({
            name: "microphone" as PermissionName,
          });
          if (active) {
            setPermissionState(status.state as MicPermissionState);
            status.onchange = () => {
              if (active) {
                setPermissionState(status.state as MicPermissionState);
              }
            };
          }
        } catch {
          // Ignore unsupported permissions query
        }
      }

      if (active) {
        await enumerateMicrophones();
      }
    }

    void syncInitialDevices();

    if (typeof navigator !== "undefined" && navigator.mediaDevices) {
      const handler = () => {
        void enumerateMicrophones();
      };
      navigator.mediaDevices.addEventListener("devicechange", handler);
      return () => {
        active = false;
        navigator.mediaDevices.removeEventListener("devicechange", handler);
      };
    }

    return () => {
      active = false;
    };
  }, [enumerateMicrophones]);

  // Ensure tracks are always released if component unmounts
  useEffect(() => {
    return () => {
      releaseResources();
    };
  }, [releaseResources]);

  return {
    devices,
    permissionState,
    captureError,
    isCapturing,
    isPaused,
    audioLevels,
    recordedAudioUrl,
    recorderMimeType,
    enumerateMicrophones,
    refreshPermissionState,
    startCapture,
    pauseCapture,
    resumeCapture,
    stopCapture,
  };
}
