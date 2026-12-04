"use client";

import { useState } from "react";
import Link from "next/link";
import { Mic, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingCard } from "@/components/dashboard/MeetingCard";
import { ShareModal } from "@/components/shared/ShareModal";
import { EmptyStateIllustration } from "@/components/graphics/EvocsIllustrations";
import { useMeetings } from "@/hooks";
import { Meeting } from "@/types/meeting";

export default function MeetingsListPage() {
  const {
    meetings,
    filteredMeetings,
    stats,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    resetFilters,
  } = useMeetings();
  const [shareTarget, setShareTarget] = useState<Meeting | null>(null);

  return (
    <AppShell pageTitle="My Meetings">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#26334A]">
            My Meetings
          </h1>
          <p className="mt-1 text-sm text-[#68758A]">
            Browse all recorded meetings, transcripts, and AI-generated notes.
          </p>
        </div>
        <Link
          href="/meetings/new"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(121,102,232,0.28)] transition-all hover:brightness-105"
        >
          <Mic className="h-4 w-4" />
          New Meeting
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-2xl border border-[#EAE8F4] bg-white p-1">
          {(
            [
              { id: "all", label: `All (${meetings.length})` },
              {
                id: "completed",
                label: `Notes Ready (${stats.completedCount})`,
              },
              {
                id: "shared",
                label: `Shared (${stats.sharedCount})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === item.id
                  ? "bg-[#F0EDFF] text-[#7966E8]"
                  : "text-[#68758A] hover:text-[#26334A]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7966E8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search meetings..."
            className="w-full rounded-2xl border border-[#EAE8F4] bg-white py-2 pr-3 pl-10 text-sm text-[#26334A] outline-none focus:border-[#7966E8] focus:ring-2 focus:ring-[#7966E8]/15"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredMeetings.map((meeting) => (
          <MeetingCard
            key={meeting.id}
            meeting={meeting}
            onShare={(m) => setShareTarget(m)}
          />
        ))}
      </div>

      {filteredMeetings.length === 0 && (
        <div className="mt-6">
          <EmptyStateIllustration
            title="No meetings found"
            description={`No recorded meetings matched "${searchQuery || statusFilter}".`}
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl bg-[#F0EDFF] px-4 py-2 text-xs font-bold text-[#7966E8]"
              >
                Show all meetings
              </button>
            }
          />
        </div>
      )}

      {shareTarget && (
        <ShareModal
          open={Boolean(shareTarget)}
          onClose={() => setShareTarget(null)}
          meeting={shareTarget}
        />
      )}
    </AppShell>
  );
}
