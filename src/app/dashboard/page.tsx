"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckSquare,
  Clock,
  FileText,
  Filter,
  Mic,
  Plus,
  Search,
  Share2,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingCard } from "@/components/dashboard/MeetingCard";
import { MeetingActivityChart } from "@/components/dashboard/MeetingActivityChart";
import { ShareModal } from "@/components/shared/ShareModal";
import {
  AIBrainSparkleBadge,
  EmptyStateIllustration,
  WelcomeWaveIllustration,
} from "@/components/graphics/EvocsIllustrations";
import { useActionItems, useMeetings, useUserSettings } from "@/hooks";
import { formatDurationLabel } from "@/lib/utils";
import { Meeting, MeetingStatus, RecordingSource } from "@/types/meeting";

export default function DashboardPage() {
  const {
    meetings,
    filteredMeetings,
    stats,
    error: workspaceError,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sourceFilter,
    setSourceFilter,
    resetFilters,
  } = useMeetings();
  const { openItems: openActionItems, toggleItem } = useActionItems();
  const { settings } = useUserSettings();
  const [shareTarget, setShareTarget] = useState<Meeting | null>(null);

  const firstName = settings.fullName.split(" ")[0] || "there";

  const statCards = [
    {
      label: "Total Meetings",
      value: String(stats.totalMeetings),
      meta: `${stats.sharedCount} shared links active`,
      icon: FileText,
      gradient: "from-[#7966E8] to-[#8E7BF0]",
      pillBg: "bg-[#F0EDFF] text-[#7966E8]",
    },
    {
      label: "Recording Hours",
      value: formatDurationLabel(stats.totalSeconds),
      meta: `${stats.totalSegments} spoken segments`,
      icon: Clock,
      gradient: "from-[#397BC4] to-[#63A4EC]",
      pillBg: "bg-[#DCEBFF] text-[#397BC4]",
    },
    {
      label: "AI Notes",
      value: String(stats.totalMeetings),
      meta: `${stats.totalDecisions} key decisions captured`,
      icon: Sparkles,
      gradient: "from-[#8E7BF0] to-[#C9BEFF]",
      pillBg: "bg-[#F0EDFF] text-[#7966E8]",
    },
    {
      label: "Pending Actions",
      value: String(openActionItems.length),
      meta:
        openActionItems.length === 0
          ? "All tasks completed"
          : "Across recent team calls",
      icon: CheckSquare,
      gradient: "from-emerald-500 to-teal-500",
      pillBg: "bg-[#DDF5E8] text-emerald-800",
    },
  ];

  return (
    <AppShell
      pageTitle="Dashboard"
      headerActions={
        <Link
          href="/meetings/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#7966E8] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          New
        </Link>
      }
    >
      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#C9BEFF]/60 bg-gradient-to-br from-white via-[#F0EDFF]/65 to-[#DCEBFF]/60 p-6 shadow-[0_14px_40px_-10px_rgba(121,102,232,0.14)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-[#C9BEFF]/30 blur-2xl"
        />

        <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9BEFF] bg-white/85 px-3 py-1 text-xs font-bold text-[#7966E8] shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome back, {firstName}
            </span>
            <h1 className="mt-3.5 text-3xl font-extrabold tracking-tight text-[#26334A] sm:text-4xl">
              Your meetings, made meaningful.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#68758A] sm:text-base">
              Record conversations in real time, surface key decisions with AI
              clarity, and share polished notes in seconds.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/meetings/new"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(121,102,232,0.34)] transition-all hover:brightness-105 active:scale-[0.98]"
              >
                <Mic className="h-4 w-4" />
                Start New Meeting
              </Link>
              <Link
                href="/recording?autostart=1&mode=demo"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#EAE8F4] bg-white px-5 py-3 text-sm font-bold text-[#26334A] shadow-xs transition-all hover:border-[#C9BEFF] hover:bg-[#F0EDFF]/50"
              >
                <Sparkles className="h-4 w-4 text-[#7966E8]" />
                Quick Demo Studio
              </Link>
            </div>
          </div>

          <div className="flex w-full justify-center lg:w-auto lg:justify-end">
            <WelcomeWaveIllustration />
          </div>
        </div>
      </section>

      {workspaceError && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Backend Workspace Notice</p>
            <p className="mt-0.5">{workspaceError}</p>
          </div>
        </div>
      )}

      {/* Four Premium Statistics Cards */}
      <section className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className="evocs-card rounded-3xl p-5 transition-all hover:border-[#C9BEFF]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#68758A]">
                  {card.label}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br ${card.gradient} text-white shadow-sm`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#26334A]">
                {card.value}
              </p>
              <span
                className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${card.pillBg}`}
              >
                {card.meta}
              </span>
            </motion.div>
          );
        })}
      </section>

      {/* Search & Filters */}
      <section className="evocs-card mt-7 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7966E8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search meetings by title, AI summary, or speaker..."
            className="w-full rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] py-2.5 pr-4 pl-10 text-sm text-[#26334A] outline-none transition-colors focus:border-[#7966E8] focus:bg-white focus:ring-2 focus:ring-[#7966E8]/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#68758A]">
            <Filter className="h-3.5 w-3.5 text-[#7966E8]" />
            <span>Filter:</span>
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | MeetingStatus)
            }
            className="rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3 py-2 text-xs font-semibold text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Notes Ready</option>
            <option value="shared">Shared Link</option>
          </select>

          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(e.target.value as "all" | RecordingSource)
            }
            className="rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3 py-2 text-xs font-semibold text-[#26334A] outline-none focus:border-[#7966E8] focus:bg-white"
          >
            <option value="all">All Sources</option>
            <option value="microphone">Microphone</option>
            <option value="browser-tab">Browser Tab</option>
          </select>
        </div>
      </section>

      {/* Main Grid: Recent Meetings + Chart & AI Insights */}
      <div className="mt-7 grid grid-cols-1 gap-7 xl:grid-cols-12">
        <div className="space-y-7 xl:col-span-8">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#26334A]">
                Recent Meetings
              </h2>
              <Link
                href="/meetings"
                className="text-xs font-bold text-[#7966E8] hover:text-[#8E7BF0]"
              >
                View all ({meetings.length}) →
              </Link>
            </div>

            {filteredMeetings.length === 0 ? (
              <EmptyStateIllustration
                title="No meetings match your filters"
                description="Try clearing your search query or switching status and audio source filters."
                action={
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-xl bg-[#F0EDFF] px-4 py-2 text-xs font-bold text-[#7966E8] hover:bg-[#C9BEFF]/50"
                  >
                    Reset filters
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredMeetings.map((meeting) => (
                  <MeetingCard
                    key={meeting.id}
                    meeting={meeting}
                    onShare={(m) => setShareTarget(m)}
                  />
                ))}
              </div>
            )}
          </section>

          <MeetingActivityChart />
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <div className="evocs-card rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AIBrainSparkleBadge />
                <div>
                  <h2 className="text-base font-bold text-[#26334A]">
                    Recent AI Insights
                  </h2>
                  <p className="text-[11px] text-[#68758A]">
                    Key takeaways from latest calls
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#F0EDFF] px-2.5 py-0.5 text-[11px] font-bold text-[#7966E8]">
                AI
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {meetings.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF]/80 p-3.5 transition-all hover:border-[#C9BEFF] hover:bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/notes/${m.id}`}
                      className="text-xs font-bold text-[#26334A] hover:text-[#7966E8]"
                    >
                      {m.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShareTarget(m)}
                      className="shrink-0 rounded-lg p-1 text-[#68758A] hover:bg-[#F0EDFF] hover:text-[#7966E8]"
                      title="Share note"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#68758A]">
                    {m.summary}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="rounded-full bg-[#DCEBFF] px-2 py-0.5 font-semibold text-[#397BC4]">
                      {m.decisions.length} decisions
                    </span>
                    <Link
                      href={`/notes/${m.id}`}
                      className="font-bold text-[#7966E8] hover:underline"
                    >
                      Open notes →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="evocs-card rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#26334A]">
                  Pending Actions
                </h2>
                <p className="mt-0.5 text-xs text-[#68758A]">
                  Check off completed follow-ups.
                </p>
              </div>
              <span className="rounded-full bg-[#DDF5E8] px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                {openActionItems.length} open
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {openActionItems.slice(0, 4).map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF]/60 p-3 transition-all hover:border-[#C9BEFF] hover:bg-white"
                >
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleItem(item.meetingId, item.id, false)}
                    className="mt-0.5 h-4 w-4 rounded border-[#C9BEFF] text-[#7966E8] accent-[#7966E8] focus:ring-[#7966E8]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#26334A]">
                      {item.task}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#68758A]">
                      {item.assignee} · Due {item.dueDate}
                    </p>
                  </div>
                </label>
              ))}
              {openActionItems.length === 0 && (
                <div className="rounded-2xl bg-[#DDF5E8] p-3.5 text-xs font-semibold text-emerald-800">
                  All action items across your meetings are completed!
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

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
