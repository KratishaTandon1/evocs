"use client";

import Link from "next/link";
import {
  ArrowRight,
  HelpCircle,
  Mic,
  Share2,
  Sparkles,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const FAQS = [
  {
    q: "How does Demo Mode work in the Live Recording Studio?",
    a: "In this frontend-only prototype, starting a meeting streams predefined speaker-labeled transcript lines progressively, updates the live timer, animates the circular recording orb and layered waveforms, and lets you pause, resume, highlight moments, and simulate AI note generation.",
  },
  {
    q: "How do I highlight an important moment?",
    a: "Click 'Highlight Moment' in the studio header or visualizer card—or hover over any transcript row and click 'Highlight'. You can attach an optional note and the timestamp is saved automatically.",
  },
  {
    q: "What is the difference between Meeting Notes and Shared Notes?",
    a: "Meeting Notes (/notes/[id]) include interactive action-item checkboxes, copy, export (.md / .txt), and sharing controls. Shared Notes (/share/[shareId]) render a clean, read-only public page with zero editing controls.",
  },
];

export default function HelpPage() {
  return (
    <AppShell pageTitle="Help and Support">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#26334A]">
            Help and Support
          </h1>
          <p className="mt-1 text-sm text-[#68758A]">
            Quick walkthrough of Evocs&apos;s interactive flows and prototype
            features.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            href="/meetings/new"
            className="evocs-card rounded-3xl p-5 transition-all hover:-translate-y-0.5 hover:border-[#C9BEFF]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0EDFF] text-[#7966E8]">
              <Mic className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-bold text-[#26334A]">
              1. Setup &amp; Record
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#68758A]">
              Choose Microphone or Browser Tab and launch the Live Studio.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#7966E8]">
              Try New Meeting <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/recording"
            className="evocs-card rounded-3xl p-5 transition-all hover:-translate-y-0.5 hover:border-[#C9BEFF]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DCEBFF] text-[#397BC4]">
              <Star className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-bold text-[#26334A]">
              2. Highlight &amp; Stop
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#68758A]">
              Bookmark quotes live, then stop to trigger simulated AI processing.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#397BC4]">
              Open Studio <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/share/share-q4-release-sync"
            className="evocs-card rounded-3xl p-5 transition-all hover:-translate-y-0.5 hover:border-[#C9BEFF]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DDF5E8] text-emerald-800">
              <Share2 className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-bold text-[#26334A]">
              3. Share Read-Only
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#68758A]">
              Inspect a clean read-only recap URL ready for external stakeholders.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
              View Sample Share <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>

        <section className="evocs-card rounded-3xl p-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4.5 w-4.5 text-[#7966E8]" />
            <h2 className="text-base font-bold text-[#26334A]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-4 divide-y divide-[#EAE8F4]">
            {FAQS.map((item) => (
              <div key={item.q} className="py-4 first:pt-2 last:pb-0">
                <h3 className="text-sm font-bold text-[#26334A]">{item.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#68758A]">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex items-center gap-3 rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF] p-4 text-xs font-medium text-[#26334A]">
          <Sparkles className="h-4 w-4 shrink-0 text-[#7966E8]" />
          <span>
            This is a strictly frontend prototype. No audio is uploaded and no
            external API keys are required.
          </span>
        </div>
      </div>
    </AppShell>
  );
}
