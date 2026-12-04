"use client";

import Link from "next/link";
import { Check, Copy, ExternalLink, Globe, Lock, Users } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useMeetings } from "@/hooks";
import { useApp } from "@/context/AppContext";
import { copyTextToClipboard } from "@/lib/utils";

export default function SharedNotesIndexPage() {
  const { meetings, markMeetingShared } = useMeetings();
  const { showToast } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (meetingId: string, shareId: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://app.evocs.ai";
    const ok = await copyTextToClipboard(`${origin}/share/${shareId}`);
    if (ok) {
      await markMeetingShared(meetingId);
      setCopiedId(meetingId);
      showToast("Read-only share link copied", `/share/${shareId}`);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <AppShell pageTitle="Shared Notes">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#26334A]">
          Shared Notes
        </h1>
        <p className="mt-1 text-sm text-[#68758A]">
          Manage and preview read-only meeting note links shared with teammates
          or external partners.
        </p>
      </div>

      <div className="mt-6 space-y-3.5">
        {meetings.map((m) => (
          <div
            key={m.id}
            className="evocs-card flex flex-col justify-between gap-4 rounded-3xl p-5 transition-all hover:border-[#C9BEFF] sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    m.status === "shared"
                      ? "bg-[#DCEBFF] text-[#397BC4]"
                      : "bg-[#F0EDFF] text-[#7966E8]"
                  }`}
                >
                  <Globe className="h-3 w-3" />
                  {m.status === "shared" ? "Public Link Active" : "Ready to Share"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF5E8] px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Lock className="h-3 w-3" />
                  Read-only
                </span>
              </div>

              <h2 className="mt-2.5 truncate text-base font-bold text-[#26334A]">
                {m.title}
              </h2>
              <p className="mt-1 line-clamp-1 text-xs text-[#68758A]">
                {m.summary}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-medium text-[#68758A]">
                <span>{m.date}</span>
                <span>{m.durationFormatted}</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#7966E8]" />
                  {m.speakers.length} Speakers
                </span>
                <span className="font-mono text-[11px] text-[#397BC4]">
                  /share/{m.shareId}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(m.id, m.shareId)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3.5 py-2 text-xs font-bold text-[#26334A] transition-colors hover:border-[#C9BEFF] hover:bg-[#F0EDFF] hover:text-[#7966E8]"
              >
                {copiedId === m.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </button>

              <Link
                href={`/share/${m.shareId}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:brightness-105"
              >
                Open Shared Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
