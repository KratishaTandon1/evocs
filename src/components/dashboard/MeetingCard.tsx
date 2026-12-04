"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Mic,
  Monitor,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";
import { Meeting } from "@/types/meeting";
import { cn } from "@/lib/utils";

interface MeetingCardProps {
  meeting: Meeting;
  onShare?: (meeting: Meeting) => void;
}

const AVATAR_TONES = [
  "bg-[#F0EDFF] text-[#7966E8] border-[#C9BEFF]",
  "bg-[#DCEBFF] text-[#397BC4] border-[#397BC4]/25",
  "bg-[#DDF5E8] text-emerald-800 border-emerald-300",
];

export function MeetingCard({ meeting, onShare }: MeetingCardProps) {
  const statusStyles: Record<Meeting["status"], string> = {
    shared: "bg-[#DCEBFF] text-[#397BC4]",
    completed: "bg-[#DDF5E8] text-emerald-800",
    draft: "bg-[#F0EDFF] text-[#7966E8]",
  };

  const statusLabels: Record<Meeting["status"], string> = {
    shared: "Shared Link",
    completed: "Notes Ready",
    draft: "Draft",
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
      className="evocs-card group flex flex-col justify-between rounded-3xl p-5 transition-all hover:border-[#C9BEFF] hover:shadow-[0_14px_34px_rgba(121,102,232,0.11)]"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                statusStyles[meeting.status]
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  meeting.status === "shared"
                    ? "bg-[#397BC4]"
                    : meeting.status === "completed"
                    ? "bg-emerald-600"
                    : "bg-[#7966E8]"
                )}
              />
              {statusLabels[meeting.status]}
            </span>
            {meeting.isDemoGenerated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F0EDFF] px-2 py-0.5 text-[10px] font-bold text-[#7966E8]">
                <Sparkles className="h-2.5 w-2.5" />
                New Demo
              </span>
            )}
          </div>

          <span
            className="inline-flex items-center gap-1 rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-2.5 py-1 text-[11px] font-semibold text-[#68758A]"
            title={
              meeting.source === "microphone"
                ? "Recorded via Microphone"
                : "Recorded via Browser Tab"
            }
          >
            {meeting.source === "microphone" ? (
              <Mic className="h-3 w-3 text-[#7966E8]" />
            ) : (
              <Monitor className="h-3 w-3 text-[#397BC4]" />
            )}
            {meeting.source === "microphone" ? "Mic" : "Tab"}
          </span>
        </div>

        <Link href={`/notes/${meeting.id}`} className="mt-3.5 block">
          <h3 className="line-clamp-1 text-base font-bold text-[#26334A] transition-colors group-hover:text-[#7966E8]">
            {meeting.title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#68758A]">
          {meeting.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#68758A]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#8E7BF0]" />
            {meeting.date}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#397BC4]" />
            {meeting.durationFormatted}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#7966E8]" />
            {meeting.speakers.length} Speakers
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#EAE8F4] pt-3.5">
        <div className="flex -space-x-2">
          {meeting.speakers.slice(0, 3).map((spk, idx) => (
            <span
              key={spk.id}
              title={`${spk.name} (${spk.role})`}
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold ring-2 ring-white",
                AVATAR_TONES[idx % AVATAR_TONES.length]
              )}
            >
              {spk.initials}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onShare && (
            <button
              type="button"
              onClick={() => onShare(meeting)}
              className="inline-flex items-center justify-center rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] p-2 text-[#68758A] transition-colors hover:border-[#C9BEFF] hover:bg-[#F0EDFF] hover:text-[#7966E8]"
              title="Share read-only link"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          )}
          <Link
            href={`/notes/${meeting.id}`}
            className="inline-flex items-center gap-1 rounded-xl bg-[#F0EDFF] px-3 py-1.5 text-xs font-bold text-[#7966E8] transition-colors hover:bg-[#7966E8] hover:text-white"
          >
            View notes
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
