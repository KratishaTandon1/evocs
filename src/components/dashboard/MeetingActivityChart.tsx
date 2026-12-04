"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIVITY_DAYS = [
  { day: "Mon", meetings: 2, minutes: 58, aiNotes: 2 },
  { day: "Tue", meetings: 3, minutes: 84, aiNotes: 3 },
  { day: "Wed", meetings: 1, minutes: 24, aiNotes: 1 },
  { day: "Thu", meetings: 4, minutes: 112, aiNotes: 4 },
  { day: "Fri", meetings: 3, minutes: 96, aiNotes: 3 },
  { day: "Sat", meetings: 1, minutes: 18, aiNotes: 1 },
  { day: "Sun", meetings: 2, minutes: 52, aiNotes: 2 },
];

export function MeetingActivityChart() {
  const [hoveredIdx, setHoveredIdx] = useState<number>(3);
  const maxMinutes = Math.max(...ACTIVITY_DAYS.map((d) => d.minutes));
  const activeDay = ACTIVITY_DAYS[hoveredIdx] ?? ACTIVITY_DAYS[3];

  return (
    <div className="evocs-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#7966E8] to-[#397BC4] text-white shadow-xs">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#26334A]">
                Meeting Activity
              </h2>
              <p className="text-xs text-[#68758A]">
                Weekly transcription &amp; AI note volume
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3 py-1.5 text-right">
          <p className="text-[11px] font-semibold text-[#68758A]">
            {activeDay.day} · {activeDay.meetings} meeting
            {activeDay.meetings === 1 ? "" : "s"}
          </p>
          <p className="text-xs font-bold text-[#7966E8]">
            {activeDay.minutes} min captured
          </p>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="mt-6 grid h-40 grid-cols-7 items-end gap-2.5 sm:gap-4">
        {ACTIVITY_DAYS.map((item, idx) => {
          const heightPct = Math.max(18, Math.round((item.minutes / maxMinutes) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <button
              key={item.day}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onFocus={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
              className="group flex h-full flex-col items-center justify-end gap-2 focus:outline-none"
            >
              <div className="relative flex h-full w-full items-end justify-center rounded-2xl bg-[#F8F7FF] p-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${heightPct}%` }}
                  transition={{ duration: 0.45, delay: idx * 0.04, ease: "easeOut" }}
                  className={cn(
                    "w-full max-w-[34px] rounded-xl transition-all duration-200",
                    isHovered
                      ? "bg-gradient-to-t from-[#7966E8] via-[#8E7BF0] to-[#397BC4] shadow-[0_6px_18px_rgba(121,102,232,0.32)]"
                      : "bg-gradient-to-t from-[#C9BEFF] to-[#DCEBFF] group-hover:from-[#8E7BF0] group-hover:to-[#397BC4]"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-[11px] font-semibold transition-colors",
                  isHovered ? "text-[#7966E8]" : "text-[#68758A]"
                )}
              >
                {item.day}
              </span>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE8F4] pt-3.5 text-xs">
        <div className="flex items-center gap-4 text-[#68758A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7966E8]" />
            Active Day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C9BEFF]" />
            Baseline
          </span>
        </div>
        <span className="font-semibold text-[#397BC4]">
          Total: 444 min · 16 AI notes
        </span>
      </div>
    </div>
  );
}
