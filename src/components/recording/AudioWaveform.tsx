"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AudioWaveformProps {
  active: boolean;
  levels?: number[];
  className?: string;
}

const DEMO_BAR_HEIGHTS = [
  24, 52, 38, 76, 44, 88, 62, 32, 70, 94, 54, 40, 82, 66, 36, 74, 50, 86, 46,
  64, 30, 58, 78, 42, 68, 34, 56, 28,
];

export function AudioWaveform({ active, levels, className }: AudioWaveformProps) {
  const hasLiveLevels = Array.isArray(levels) && levels.length > 0;
  const barCount = hasLiveLevels ? levels.length : DEMO_BAR_HEIGHTS.length;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#EAE8F4] bg-gradient-to-br from-[#F8F7FF] via-white to-[#DCEBFF]/45 p-4",
        className
      )}
      aria-label={
        active
          ? hasLiveLevels
            ? "Live microphone audio waveform active"
            : "Animated audio waveform active"
          : "Audio waveform paused"
      }
    >
      {/* Layered fluid purple & royal-blue background sound-wave curves */}
      <svg
        viewBox="0 0 400 72"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        <motion.path
          d="M0 44 Q 55 18, 110 44 T 220 44 T 330 44 T 400 44 L400 72 L0 72 Z"
          fill="#DCEBFF"
          animate={
            active
              ? {
                  d: [
                    "M0 44 Q 55 18, 110 44 T 220 44 T 330 44 T 400 44 L400 72 L0 72 Z",
                    "M0 40 Q 55 62, 110 40 T 220 40 T 330 40 T 400 40 L400 72 L0 72 Z",
                    "M0 44 Q 55 18, 110 44 T 220 44 T 330 44 T 400 44 L400 72 L0 72 Z",
                  ],
                }
              : undefined
          }
          transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
        />
        <motion.path
          d="M0 48 Q 50 64, 100 46 T 200 48 T 300 46 T 400 48 L400 72 L0 72 Z"
          fill="#F0EDFF"
          animate={
            active
              ? {
                  d: [
                    "M0 48 Q 50 64, 100 46 T 200 48 T 300 46 T 400 48 L400 72 L0 72 Z",
                    "M0 46 Q 50 26, 100 48 T 200 46 T 300 48 T 400 46 L400 72 L0 72 Z",
                    "M0 48 Q 50 64, 100 46 T 200 48 T 300 46 T 400 48 L400 72 L0 72 Z",
                  ],
                }
              : undefined
          }
          transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
        />
      </svg>

      {/* Foreground equalizer bars: driven by real Web Audio AnalyserNode when available */}
      <div className="relative z-10 flex h-16 items-center justify-between gap-1">
        {Array.from({ length: barCount }).map((_, idx) => {
          const isBlueAccent = idx % 3 === 0;
          const barClass = cn(
            "w-1.5 rounded-full transition-colors",
            !active
              ? "bg-[#C9BEFF]/60"
              : isBlueAccent
              ? "bg-gradient-to-t from-[#397BC4] to-[#7966E8]"
              : "bg-gradient-to-t from-[#7966E8] to-[#C9BEFF]"
          );

          if (hasLiveLevels) {
            const pct = active ? Math.max(12, Math.min(100, levels[idx] ?? 12)) : 18;
            return (
              <span
                key={idx}
                className={cn(barClass, "transition-[height] duration-75 ease-out")}
                style={{ height: `${pct}%` }}
              />
            );
          }

          const peak = DEMO_BAR_HEIGHTS[idx];
          const minH = 16;
          const duration = 0.6 + (idx % 5) * 0.14;
          return (
            <motion.span
              key={idx}
              className={barClass}
              animate={
                active
                  ? {
                      height: [
                        `${minH}%`,
                        `${peak}%`,
                        `${Math.max(20, peak * 0.45)}%`,
                        `${minH}%`,
                      ],
                    }
                  : { height: "20%" }
              }
              transition={
                active
                  ? {
                      repeat: Infinity,
                      duration,
                      ease: "easeInOut",
                      delay: (idx % 7) * 0.05,
                    }
                  : { duration: 0.25 }
              }
              style={{ height: "20%" }}
            />
          );
        })}
      </div>
    </div>
  );
}
