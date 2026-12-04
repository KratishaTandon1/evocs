"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Info,
  Mic,
  Monitor,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAudioCapture, useUserSettings } from "@/hooks";
import { useApp } from "@/context/AppContext";
import { RecordingSource } from "@/types/meeting";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  "English (US)",
  "English (UK)",
  "English (India)",
  "Hindi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Marathi",
  "Bengali",
  "auto",
];

const BROWSER_TABS = [
  "Google Meet — Browser Tab",
  "Zoom Web Client — Browser Tab",
  "Microsoft Teams — Browser Tab",
];

export default function NewMeetingPage() {
  const router = useRouter();
  const { activeRecordingConfig, setActiveRecordingConfig, isDemoMode } =
    useApp();
  const { settings, showToast } = useUserSettings();
  const {
    devices,
    permissionState,
    enumerateMicrophones,
  } = useAudioCapture();

  const [sessionMode, setSessionMode] = useState<"live" | "demo">(
    isDemoMode ? "demo" : "live"
  );
  const [title, setTitle] = useState(
    activeRecordingConfig.title || "Project Progress & Deployment Sync"
  );
  const [description, setDescription] = useState(
    activeRecordingConfig.description || ""
  );
  const [language, setLanguage] = useState(
    settings.defaultLanguage || "English (US)"
  );
  const [source, setSource] = useState<RecordingSource>(
    settings.defaultSource || "microphone"
  );
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(
    activeRecordingConfig.deviceId || "default"
  );
  const [tabDevice, setTabDevice] = useState(BROWSER_TABS[0]);
  const [participants, setParticipants] = useState<string[]>(
    activeRecordingConfig.participants || [
      "Aarav Mehta (Product Lead)",
      "Elena Rostova (Engineering Lead)",
      "Marcus Chen (QA & Release)",
    ]
  );
  const [newParticipant, setNewParticipant] = useState("");
  const [titleError, setTitleError] = useState("");
  const [isRefreshingDevices, setIsRefreshingDevices] = useState(false);

  // Derive effective deviceId without calling setState inside an effect
  const effectiveDeviceId = devices.some((d) => d.deviceId === selectedDeviceId)
    ? selectedDeviceId
    : devices[0]?.deviceId || "default";

  const handleRefreshDevices = async () => {
    setIsRefreshingDevices(true);
    await enumerateMicrophones();
    setIsRefreshingDevices(false);
  };

  const handleAddParticipant = () => {
    const trimmed = newParticipant.trim();
    if (!trimmed) return;
    if (!participants.includes(trimmed)) {
      setParticipants((prev) => [...prev, trimmed]);
    }
    setNewParticipant("");
  };

  const handleRemoveParticipant = (name: string) => {
    setParticipants((prev) => prev.filter((p) => p !== name));
  };

  const selectedMicLabel =
    devices.find((d) => d.deviceId === effectiveDeviceId)?.label ||
    "System Default Microphone";

  const handleStartRecording = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError("Please enter a meeting title before starting.");
      return;
    }

    const isDemo = sessionMode === "demo";

    setActiveRecordingConfig({
      title: title.trim(),
      description: description.trim(),
      language,
      source,
      deviceId: source === "microphone" && !isDemo ? effectiveDeviceId : undefined,
      deviceLabel: isDemo
        ? source === "microphone"
          ? "Simulated Microphone (Demo)"
          : "Simulated Browser Tab (Demo)"
        : source === "microphone"
        ? selectedMicLabel
        : tabDevice,
      participants,
      mode: sessionMode,
    });

    showToast(
      isDemo ? "Launching Demo Studio" : "Opening Live Recording Studio",
      isDemo
        ? "Simulated mode selected."
        : "Microphone permission will be requested to begin live capture.",
      "info"
    );
    router.push(`/recording?autostart=1&mode=${sessionMode}`);
  };

  const permissionBadge = {
    granted: { label: "Mic Permission: Granted", cls: "bg-[#DDF5E8] text-emerald-800" },
    denied: { label: "Mic Permission: Denied", cls: "bg-rose-50 text-rose-700" },
    prompt: { label: "Mic Permission: Will ask on Start", cls: "bg-[#DCEBFF] text-[#397BC4]" },
    requesting: { label: "Requesting Mic...", cls: "bg-[#F0EDFF] text-[#7966E8]" },
    unsupported: { label: "Mic API Unsupported", cls: "bg-amber-50 text-amber-800" },
  }[permissionState];

  return (
    <AppShell pageTitle="New Meeting">
      <div className="mx-auto max-w-4xl">
        {/* Heading + Mode Selector */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9BEFF] bg-[#F0EDFF] px-3 py-1 text-xs font-bold text-[#7966E8]">
              <Sparkles className="h-3.5 w-3.5" />
              {sessionMode === "live"
                ? "Live Audio + Backend AI"
                : "Demo Mode (Simulated)"}
            </span>
            <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#26334A]">
              Prepare your meeting studio
            </h1>
            <p className="mt-1 text-sm text-[#68758A]">
              Configure your meeting title, participants, language, and real
              microphone device.
            </p>
          </div>

          {/* Separate Demo Mode vs Live Mode Option */}
          <div className="inline-flex rounded-2xl border border-[#EAE8F4] bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setSessionMode("live")}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-bold transition-colors",
                sessionMode === "live"
                  ? "bg-[#7966E8] text-white"
                  : "text-[#68758A] hover:text-[#26334A]"
              )}
            >
              Live Mic + Backend
            </button>
            <button
              type="button"
              onClick={() => setSessionMode("demo")}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-bold transition-colors",
                sessionMode === "demo"
                  ? "bg-[#F0EDFF] text-[#7966E8]"
                  : "text-[#68758A] hover:text-[#26334A]"
              )}
            >
              Demo Mode
            </button>
          </div>
        </div>

        <form onSubmit={handleStartRecording} className="mt-7 space-y-6">
          {/* Meeting Details & Language */}
          <div className="evocs-card rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#26334A]">
              Meeting Information
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="meeting-title"
                  className="mb-1.5 block text-xs font-bold text-[#26334A]"
                >
                  Meeting Title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="meeting-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (titleError) setTitleError("");
                  }}
                  placeholder="e.g., Q4 Product Roadmap & Testing Sync"
                  className={cn(
                    "w-full rounded-2xl border bg-[#F8F7FF] px-4 py-3 text-sm font-medium text-[#26334A] outline-none transition-all focus:bg-white focus:ring-2",
                    titleError
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                      : "border-[#EAE8F4] focus:border-[#7966E8] focus:ring-[#7966E8]/15"
                  )}
                />
                {titleError && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {titleError}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="meeting-description"
                  className="mb-1.5 block text-xs font-bold text-[#26334A]"
                >
                  Agenda / Description{" "}
                  <span className="font-normal text-[#68758A]">(Optional)</span>
                </label>
                <textarea
                  id="meeting-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add agenda topics or context to guide the AI summary..."
                  className="w-full rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] px-4 py-2.5 text-sm text-[#26334A] outline-none transition-all focus:border-[#7966E8] focus:bg-white focus:ring-2 focus:ring-[#7966E8]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-language"
                  className="mb-1.5 block text-xs font-bold text-[#26334A]"
                >
                  Transcription Language
                </label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7966E8]" />
                  <select
                    id="meeting-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] py-2.5 pr-4 pl-10 text-sm font-semibold text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white focus:ring-2 focus:ring-[#7966E8]/15"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang === "auto" ? "Auto-detect (Indic/Multilingual)" : lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="participant-input"
                  className="mb-1.5 block text-xs font-bold text-[#26334A]"
                >
                  Add Participant
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <UserPlus className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#397BC4]" />
                    <input
                      id="participant-input"
                      type="text"
                      value={newParticipant}
                      onChange={(e) => setNewParticipant(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddParticipant();
                        }
                      }}
                      placeholder="Name & role (e.g. Priya · Design)"
                      className="w-full rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] py-2.5 pr-3 pl-10 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddParticipant}
                    className="inline-flex items-center gap-1 rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF] px-3.5 py-2 text-xs font-bold text-[#7966E8] transition-colors hover:bg-[#7966E8] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>

              {/* Participant Chips */}
              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#68758A]">
                  <Users className="h-3.5 w-3.5 text-[#7966E8]" />
                  <span>Expected Participants ({participants.length})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {participants.map((person, idx) => (
                    <span
                      key={person}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border py-1.5 pr-2.5 pl-2 text-xs font-semibold",
                        idx % 2 === 0
                          ? "border-[#C9BEFF] bg-[#F0EDFF] text-[#7966E8]"
                          : "border-[#397BC4]/25 bg-[#DCEBFF] text-[#397BC4]"
                      )}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold">
                        {person.slice(0, 1).toUpperCase()}
                      </span>
                      {person}
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(person)}
                        className="rounded-full p-0.5 opacity-70 hover:bg-white/70 hover:opacity-100"
                        aria-label={`Remove ${person}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recording Mode Cards */}
          <div className="evocs-card rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#26334A]">
                  Choose Recording Mode
                </h2>
                <p className="mt-0.5 text-xs text-[#68758A]">
                  Select your real browser microphone or a shared browser tab.
                </p>
              </div>
              {sessionMode === "live" && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold",
                    permissionBadge.cls
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {permissionBadge.label}
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Microphone Card */}
              <motion.div
                whileHover={{ y: -2 }}
                role="button"
                tabIndex={0}
                onClick={() => setSource("microphone")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSource("microphone");
                  }
                }}
                className={cn(
                  "flex cursor-pointer flex-col justify-between rounded-3xl border-2 p-5 text-left transition-all",
                  source === "microphone"
                    ? "border-[#7966E8] bg-gradient-to-br from-[#F0EDFF]/75 via-white to-[#F8F7FF] shadow-[0_12px_30px_rgba(121,102,232,0.16)]"
                    : "border-[#EAE8F4] bg-white hover:border-[#C9BEFF]"
                )}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl transition-all",
                        source === "microphone"
                          ? "bg-gradient-to-br from-[#7966E8] to-[#8E7BF0] text-white shadow-md"
                          : "bg-[#F0EDFF] text-[#7966E8]"
                      )}
                    >
                      <Mic className="h-5 w-5" />
                    </div>
                    {source === "microphone" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF5E8] px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Selected
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-base font-bold text-[#26334A]">
                    Microphone Recording
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#68758A]">
                    Capture genuine audio from your hardware microphone via
                    MediaRecorder &amp; Web Audio API.
                  </p>

                  {source === "microphone" && sessionMode === "live" && (
                    <div
                      className="mt-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <label
                          htmlFor="real-mic-select"
                          className="block text-[11px] font-semibold text-[#68758A]"
                        >
                          Available Microphone Devices ({devices.length})
                        </label>
                        <button
                          type="button"
                          onClick={handleRefreshDevices}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7966E8] hover:underline"
                        >
                          <RefreshCw
                            className={cn(
                              "h-3 w-3",
                              isRefreshingDevices && "animate-spin"
                            )}
                          />
                          Refresh
                        </button>
                      </div>
                      <select
                        id="real-mic-select"
                        value={effectiveDeviceId}
                        onChange={(e) => setSelectedDeviceId(e.target.value)}
                        className="w-full rounded-xl border border-[#C9BEFF] bg-white px-3 py-2 text-xs font-semibold text-[#26334A] outline-none focus:border-[#7966E8]"
                      >
                        {devices.length === 0 ? (
                          <option value="default">
                            System Default Microphone (will prompt on Start)
                          </option>
                        ) : (
                          devices.map((d, idx) => (
                            <option key={`${d.deviceId}-${idx}`} value={d.deviceId}>
                              {d.label}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}

                  {source === "microphone" && sessionMode === "demo" && (
                    <div className="mt-4 rounded-xl border border-[#C9BEFF] bg-[#F0EDFF]/60 px-3 py-2 text-xs font-semibold text-[#7966E8]">
                      Simulated Demo Microphone (no permission required)
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSource("microphone");
                    }}
                    className={cn(
                      "w-full rounded-2xl px-4 py-2.5 text-xs font-bold transition-all",
                      source === "microphone"
                        ? "bg-[#7966E8] text-white shadow-xs"
                        : "border border-[#EAE8F4] bg-[#F8F7FF] text-[#26334A] hover:bg-[#F0EDFF]"
                    )}
                  >
                    {source === "microphone"
                      ? "Microphone Selected"
                      : "Select Microphone"}
                  </button>
                </div>
              </motion.div>

              {/* Browser Tab Card */}
              <motion.div
                whileHover={{ y: -2 }}
                role="button"
                tabIndex={0}
                onClick={() => setSource("browser-tab")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSource("browser-tab");
                  }
                }}
                className={cn(
                  "flex cursor-pointer flex-col justify-between rounded-3xl border-2 p-5 text-left transition-all",
                  source === "browser-tab"
                    ? "border-[#397BC4] bg-gradient-to-br from-[#DCEBFF]/70 via-white to-[#F8F7FF] shadow-[0_12px_30px_rgba(57,123,196,0.16)]"
                    : "border-[#EAE8F4] bg-white hover:border-[#C9BEFF]"
                )}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl transition-all",
                        source === "browser-tab"
                          ? "bg-gradient-to-br from-[#397BC4] to-[#7966E8] text-white shadow-md"
                          : "bg-[#DCEBFF] text-[#397BC4]"
                      )}
                    >
                      <Monitor className="h-5 w-5" />
                    </div>
                    {source === "browser-tab" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF5E8] px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Selected
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-base font-bold text-[#26334A]">
                    Browser Tab Recording
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#68758A]">
                    Capture audio from a shared browser meeting tab (Google
                    Meet, Zoom Web, or Teams).
                  </p>

                  {source === "browser-tab" && (
                    <div
                      className="mt-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <label className="mb-1 block text-[11px] font-semibold text-[#68758A]">
                        Tab Profile Label
                      </label>
                      <select
                        value={tabDevice}
                        onChange={(e) => setTabDevice(e.target.value)}
                        className="w-full rounded-xl border border-[#DCEBFF] bg-white px-3 py-2 text-xs font-semibold text-[#26334A] outline-none focus:border-[#397BC4]"
                      >
                        {BROWSER_TABS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSource("browser-tab");
                    }}
                    className={cn(
                      "w-full rounded-2xl px-4 py-2.5 text-xs font-bold transition-all",
                      source === "browser-tab"
                        ? "bg-[#397BC4] text-white shadow-xs"
                        : "border border-[#EAE8F4] bg-[#F8F7FF] text-[#26334A] hover:bg-[#DCEBFF]/60"
                    )}
                  >
                    {source === "browser-tab"
                      ? "Browser Tab Selected"
                      : "Select Tab"}
                  </button>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Info Banner + Start Recording Submit */}
          <div className="evocs-card flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DCEBFF] text-[#397BC4]">
                <Info className="h-4 w-4" />
              </div>
              <p className="text-xs leading-relaxed text-[#68758A]">
                {sessionMode === "live" ? (
                  <>
                    <span className="font-bold text-[#26334A]">
                      Real Microphone &amp; Backend Mode:
                    </span>{" "}
                    Microphone permission is requested only after you click Start
                    Recording. Audio streams to your EVOCS backend for Gnani STT
                    and Adaption AI summaries.
                  </>
                ) : (
                  <>
                    <span className="font-bold text-[#26334A]">Demo Mode:</span>{" "}
                    Runs simulated live transcription without requesting
                    microphone access or calling external providers.
                  </>
                )}
              </p>
            </div>

            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_26px_rgba(121,102,232,0.34)] transition-all hover:brightness-105 active:scale-[0.98]"
            >
              Start Recording
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
