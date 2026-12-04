"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  AudioLines,
  CheckSquare,
  FileText,
  Mic,
  Monitor,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { ProductPreview } from "@/components/landing/ProductPreview";
import { Modal } from "@/components/shared/Modal";
import { WelcomeWaveIllustration } from "@/components/graphics/EvocsIllustrations";
import { useApp } from "@/context/AppContext";

const FEATURES = [
  {
    icon: AudioLines,
    title: "Live Transcription",
    description:
      "Follow every word as it is spoken with clean timestamps, auto-scroll control, and instant transcript search.",
    iconBg: "bg-[#F0EDFF] text-[#7966E8]",
  },
  {
    icon: Users,
    title: "Speaker Identification",
    description:
      "Automatically separate voices into color-coded speaker badges so you always know who committed to what.",
    iconBg: "bg-[#DCEBFF] text-[#397BC4]",
  },
  {
    icon: Sparkles,
    title: "AI Meeting Summaries",
    description:
      "Turn 45-minute conversations into crisp executive summaries, key discussion points, and clear decisions.",
    iconBg: "bg-[#F0EDFF] text-[#8E7BF0]",
  },
  {
    icon: CheckSquare,
    title: "Action Items & Owners",
    description:
      "Track next steps with assignees, due dates, and interactive completion checkboxes across your workspace.",
    iconBg: "bg-[#DDF5E8] text-emerald-700",
  },
  {
    icon: Share2,
    title: "Shareable Read-Only Notes",
    description:
      "Publish a clean read-only recap link in one click so teammates and clients stay aligned without editing clutter.",
    iconBg: "bg-[#DCEBFF] text-[#397BC4]",
  },
  {
    icon: Monitor,
    title: "Mic & Browser Tab Capture",
    description:
      "Choose your local microphone for in-room syncs or a shared browser tab for remote video calls.",
    iconBg: "bg-[#F0EDFF] text-[#7966E8]",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Choose your source",
    description:
      "Name your meeting, add participants, pick your language, and select Microphone or Browser Tab recording.",
  },
  {
    step: "02",
    title: "Follow live & highlight moments",
    description:
      "Watch speaker-labeled captions stream in real time with a fluid waveform and bookmark pivotal quotes.",
  },
  {
    step: "03",
    title: "Review & share smart notes",
    description:
      "Get structured summaries, decisions, and action items ready to export or share via a read-only URL.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { showToast } = useApp();
  const [signInOpen, setSignInOpen] = useState(false);
  const [demoEmail, setDemoEmail] = useState("aarav.mehta@evocs.ai");

  const handleDemoSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setSignInOpen(false);
    showToast("Signed in to Demo Workspace", `Welcome back, ${demoEmail}`);
    router.push("/dashboard");
  };

  return (
    <div className="evocs-canvas min-h-screen text-[#26334A]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#EAE8F4] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href="/" size="md" showBadge />

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#68758A] md:flex">
            <a href="#features" className="transition-colors hover:text-[#7966E8]">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-[#7966E8]">
              How it works
            </a>
            <Link
              href="/share/share-q4-release-sync"
              className="transition-colors hover:text-[#397BC4]"
            >
              Sample Note
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-[#68758A] transition-colors hover:bg-[#F0EDFF] hover:text-[#7966E8]"
            >
              Sign in
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(121,102,232,0.28)] transition-all hover:brightness-105 active:scale-[0.98]"
            >
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C9BEFF] bg-[#F0EDFF] px-4 py-1.5 text-xs font-bold text-[#7966E8]">
              <Sparkles className="h-3.5 w-3.5" />
              AI Meeting Assistant · Interactive Prototype
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-[#26334A] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.12]">
              Your Meetings. Transcribed.{" "}
              <span className="bg-gradient-to-r from-[#7966E8] via-[#8E7BF0] to-[#397BC4] bg-clip-text text-transparent">
                Summarized. Ready to Share.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#68758A] sm:text-lg">
              Capture every conversation, follow discussions in real time, and turn
              meetings into clear summaries, decisions, and actionable notes.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/meetings/new"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(121,102,232,0.32)] transition-all hover:brightness-105 active:scale-[0.98]"
              >
                <Mic className="h-4 w-4" />
                Start Recording
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#EAE8F4] bg-white px-6 py-3.5 text-sm font-bold text-[#26334A] shadow-xs transition-all hover:border-[#C9BEFF] hover:bg-[#F0EDFF]/50"
              >
                <Play className="h-3.5 w-3.5 text-[#7966E8]" />
                Explore Features
              </a>
            </div>
          </motion.div>

          <ProductPreview />
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-[#EAE8F4] bg-white py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7966E8]">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#26334A] sm:text-4xl">
              From live audio to shareable clarity in three steps
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#68758A] sm:text-base">
              Designed for calm focus during meetings and instant alignment the
              moment you hang up.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.28, delay: idx * 0.08 }}
                className="rounded-3xl border border-[#EAE8F4] bg-[#F8F7FF] p-6 transition-all hover:-translate-y-1 hover:border-[#C9BEFF] hover:bg-white hover:shadow-[0_14px_32px_rgba(121,102,232,0.09)]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7966E8] to-[#397BC4] font-mono text-xs font-bold text-white shadow-sm">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#26334A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#68758A]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#397BC4]">
              Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#26334A] sm:text-4xl">
              Everything your team needs after every call
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#68758A] sm:text-base">
              Live transcription, speaker identification, AI meeting summaries, action
              items, and read-only shareable notes in one unified workspace.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.26, delay: idx * 0.05 }}
                  className="evocs-card rounded-3xl p-6 transition-all hover:-translate-y-1 hover:border-[#C9BEFF]"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${feat.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#26334A]">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#68758A]">
                    {feat.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#C9BEFF]/70 bg-gradient-to-br from-white via-[#F0EDFF]/70 to-[#DCEBFF]/60 p-8 shadow-[0_18px_48px_rgba(121,102,232,0.12)] sm:p-12">
            <div className="flex flex-col items-center justify-between gap-8 lg:flex-row">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF5E8] px-3 py-1 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Ready to explore the interactive prototype
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#26334A] sm:text-3xl">
                  Try the Live Recording Studio in Demo Mode
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#68758A] sm:text-base">
                  Launch a simulated recording session, watch real-time speaker
                  transcripts appear, highlight moments, and inspect generated AI
                  meeting notes.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href="/recording?autostart=1&mode=demo"
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_22px_rgba(121,102,232,0.3)] transition-all hover:brightness-105"
                  >
                    <Mic className="h-4 w-4" />
                    Launch Demo Studio
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-2xl border border-[#EAE8F4] bg-white px-5 py-3 text-sm font-bold text-[#26334A] transition-colors hover:border-[#C9BEFF] hover:bg-[#F0EDFF]/40"
                  >
                    <FileText className="h-4 w-4 text-[#7966E8]" />
                    Open Dashboard
                  </Link>
                </div>
              </div>
              <WelcomeWaveIllustration className="shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EAE8F4] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <Logo href="/" size="sm" />
            <p className="mt-2 text-xs text-[#68758A]">
              AI-Powered Live Meeting Transcription &amp; Smart Notes — Frontend Prototype.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[#68758A]">
            <Link href="/dashboard" className="hover:text-[#7966E8]">
              Dashboard
            </Link>
            <Link href="/meetings/new" className="hover:text-[#7966E8]">
              New Meeting
            </Link>
            <Link href="/recording" className="hover:text-[#7966E8]">
              Live Studio
            </Link>
            <Link href="/share/share-q4-release-sync" className="hover:text-[#7966E8]">
              Shared Notes
            </Link>
            <Link href="/settings" className="hover:text-[#7966E8]">
              Settings
            </Link>
          </div>
        </div>
      </footer>

      {/* Sign In Demo Modal */}
      <Modal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        title="Sign in to Evocs"
        description="Frontend prototype sign-in — enter any email to continue into the demo workspace."
      >
        <form onSubmit={handleDemoSignIn} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#26334A]">
              Work Email
            </label>
            <input
              type="email"
              required
              value={demoEmail}
              onChange={(e) => setDemoEmail(e.target.value)}
              className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2.5 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white focus:ring-2 focus:ring-[#7966E8]/15"
            />
          </div>
          <div className="rounded-xl border border-[#EAE8F4] bg-[#F0EDFF]/60 p-3 text-xs text-[#68758A]">
            Authentication is simulated locally for this frontend-only phase.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSignInOpen(false)}
              className="rounded-xl border border-[#EAE8F4] px-4 py-2 text-sm font-semibold text-[#68758A] hover:bg-[#F8F7FF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#7966E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8E7BF0]"
            >
              Continue to Workspace
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
