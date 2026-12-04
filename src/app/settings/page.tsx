"use client";

import { useState } from "react";
import {
  Bell,
  Check,
  Globe,
  Lock,
  Mic,
  Palette,
  RotateCcw,
  Shield,
  User,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useUserSettings } from "@/hooks";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  "English (US)",
  "English (UK)",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Hindi",
];

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#7966E8]/30",
        checked ? "bg-[#7966E8]" : "bg-[#EAE8F4]"
      )}
    >
      <span
        className={cn(
          "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform",
          checked ? "translate-x-5.5" : "translate-x-1"
        )}
      />
    </button>
  );
}

export default function SettingsPage() {
  const {
    settings,
    updateSettings,
    resetDemoWorkspace,
    isDemoMode,
    isApiConfigured,
    showToast,
  } = useUserSettings();
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBanner(true);
    showToast("Settings saved", "Your workspace preferences have been updated.");
    setTimeout(() => setSavedBanner(false), 2200);
  };

  const initials = settings.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppShell pageTitle="Settings">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#26334A]">
              Settings
            </h1>
            <p className="mt-1 text-sm text-[#68758A]">
              Customize your profile, recording preferences, notifications,
              appearance, and privacy.
            </p>
          </div>
          {savedBanner && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#DDF5E8] px-3 py-1 text-xs font-bold text-emerald-800">
              <Check className="h-3.5 w-3.5" />
              Preferences saved
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-7 space-y-6">
          {/* Profile Section */}
          <section className="evocs-card rounded-3xl p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0EDFF] text-[#7966E8]">
                <User className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#26334A]">
                Profile Information
              </h2>
            </div>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7966E8] to-[#397BC4] text-lg font-extrabold text-white shadow-sm">
                {initials || "AM"}
              </div>
              <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26334A]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={settings.fullName}
                    onChange={(e) =>
                      updateSettings({ fullName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26334A]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => updateSettings({ email: e.target.value })}
                    className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26334A]">
                    Role / Title
                  </label>
                  <input
                    type="text"
                    value={settings.role}
                    onChange={(e) => updateSettings({ role: e.target.value })}
                    className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26334A]">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    value={settings.workspaceName}
                    onChange={(e) =>
                      updateSettings({ workspaceName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Language & Recording Preferences */}
          <section className="evocs-card rounded-3xl p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCEBFF] text-[#397BC4]">
                <Mic className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#26334A]">
                Language &amp; Recording Preferences
              </h2>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#26334A]">
                  <Globe className="h-3.5 w-3.5 text-[#7966E8]" />
                  Default Transcription Language
                </label>
                <select
                  value={settings.defaultLanguage}
                  onChange={(e) =>
                    updateSettings({ defaultLanguage: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2.5 text-sm font-semibold text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#26334A]">
                  Default Audio Source
                </label>
                <select
                  value={settings.defaultSource}
                  onChange={(e) =>
                    updateSettings({
                      defaultSource: e.target.value as
                        | "microphone"
                        | "browser-tab",
                    })
                  }
                  className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2.5 text-sm font-semibold text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
                >
                  <option value="microphone">Microphone Recording</option>
                  <option value="browser-tab">Browser Tab Recording</option>
                </select>
              </div>
            </div>

            <div className="mt-5 divide-y divide-[#EAE8F4] border-t border-[#EAE8F4]">
              {(
                [
                  {
                    key: "autoScrollTranscript",
                    label: "Auto-scroll live transcript",
                    desc: "Keep the newest spoken lines visible automatically during recording.",
                  },
                  {
                    key: "autoDetectSpeakers",
                    label: "Automatic speaker identification",
                    desc: "Separate voices into color-coded speaker avatars in real time.",
                  },
                  {
                    key: "confirmBeforeStop",
                    label: "Confirm before stopping recording",
                    desc: "Show a confirmation dialog before ending a studio session.",
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#26334A]">
                      {item.label}
                    </p>
                    <p className="text-xs text-[#68758A]">{item.desc}</p>
                  </div>
                  <ToggleSwitch
                    checked={settings[item.key]}
                    onChange={(val) => updateSettings({ [item.key]: val })}
                    label={item.label}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Notification Preferences */}
          <section className="evocs-card rounded-3xl p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0EDFF] text-[#7966E8]">
                <Bell className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#26334A]">
                Notification Preferences
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[#EAE8F4]">
              {(
                [
                  {
                    key: "emailSummaryReady",
                    label: "Meeting summary ready alerts",
                    desc: "Show a toast notification when simulated AI notes finish processing.",
                  },
                  {
                    key: "actionItemReminders",
                    label: "Action item due-date reminders",
                    desc: "Highlight open action items on your dashboard.",
                  },
                  {
                    key: "sharedLinkActivity",
                    label: "Shared link view activity",
                    desc: "Notify when collaborators open a read-only notes link.",
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#26334A]">
                      {item.label}
                    </p>
                    <p className="text-xs text-[#68758A]">{item.desc}</p>
                  </div>
                  <ToggleSwitch
                    checked={settings[item.key]}
                    onChange={(val) => updateSettings({ [item.key]: val })}
                    label={item.label}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Appearance Settings */}
          <section className="evocs-card rounded-3xl p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCEBFF] text-[#397BC4]">
                <Palette className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#26334A]">
                Appearance Settings
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => updateSettings({ appearance: "soft-light" })}
                className={cn(
                  "flex items-center justify-between rounded-2xl border-2 p-4 text-left transition-all",
                  settings.appearance === "soft-light"
                    ? "border-[#7966E8] bg-[#F0EDFF]/50"
                    : "border-[#EAE8F4] bg-white hover:border-[#C9BEFF]"
                )}
              >
                <div>
                  <p className="text-sm font-bold text-[#26334A]">
                    Soft Lavender Light (Default)
                  </p>
                  <p className="mt-0.5 text-xs text-[#68758A]">
                    Signature #F8F7FF canvas with pastel accents.
                  </p>
                </div>
                <span className="h-7 w-7 rounded-full border border-[#C9BEFF] bg-[#F8F7FF]" />
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ appearance: "crisp-white" })}
                className={cn(
                  "flex items-center justify-between rounded-2xl border-2 p-4 text-left transition-all",
                  settings.appearance === "crisp-white"
                    ? "border-[#7966E8] bg-[#F0EDFF]/50"
                    : "border-[#EAE8F4] bg-white hover:border-[#C9BEFF]"
                )}
              >
                <div>
                  <p className="text-sm font-bold text-[#26334A]">
                    Crisp Pure White
                  </p>
                  <p className="mt-0.5 text-xs text-[#68758A]">
                    High-clarity minimal white background.
                  </p>
                </div>
                <span className="h-7 w-7 rounded-full border border-[#EAE8F4] bg-white" />
              </button>
            </div>
          </section>

          {/* Privacy Settings & Demo Reset */}
          <section className="evocs-card rounded-3xl p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DDF5E8] text-emerald-800">
                <Lock className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#26334A]">
                Privacy &amp; Workspace Data
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[#EAE8F4]">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#26334A]">
                    Mask sensitive email mentions in shared links
                  </p>
                  <p className="text-xs text-[#68758A]">
                    Keep external read-only recaps focused on decisions and tasks.
                  </p>
                </div>
                <ToggleSwitch
                  checked={Boolean(settings.privacyAutoRedactEmails)}
                  onChange={(val) =>
                    updateSettings({ privacyAutoRedactEmails: val })
                  }
                  label="Mask sensitive email mentions"
                />
              </div>

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#26334A]">
                    Local frontend-only demo storage
                  </p>
                  <p className="text-xs text-[#68758A]">
                    All sample meetings and edits stay inside browser memory.
                  </p>
                </div>
                <ToggleSwitch
                  checked={Boolean(settings.privacyLocalDemoOnly)}
                  onChange={(val) =>
                    updateSettings({ privacyLocalDemoOnly: val })
                  }
                  label="Local frontend-only demo storage"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <Shield className="h-4 w-4 text-[#7966E8]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#26334A]">
                      {isDemoMode
                        ? "Prototype Demo Workspace"
                        : "Connected Backend Mode"}
                    </span>
                    <span className="rounded-full bg-[#DCEBFF] px-2 py-0.5 text-[10px] font-bold text-[#397BC4]">
                      {isDemoMode
                        ? "Mode: demo"
                        : isApiConfigured
                        ? "Mode: api (configured)"
                        : "Mode: api (awaiting URL)"}
                    </span>
                  </div>
                  <p className="text-xs text-[#68758A]">
                    {isDemoMode
                      ? "Restore original sample meetings and preferences anytime."
                      : "Configured via NEXT_PUBLIC_APP_MODE and NEXT_PUBLIC_API_BASE_URL."}
                  </p>
                </div>
              </div>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={resetDemoWorkspace}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#EAE8F4] bg-white px-3.5 py-2 text-xs font-bold text-[#26334A] transition-colors hover:border-[#C9BEFF] hover:bg-[#F0EDFF]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#7966E8]" />
                  Reset Demo Data
                </button>
              )}
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_22px_rgba(121,102,232,0.3)] transition-all hover:brightness-105"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
