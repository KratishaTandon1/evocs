"use client";

import { motion } from "framer-motion";
import { Mic, Pause, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Abstract 3D purple & royal-blue sound wave + floating spheres illustration
 * for the Dashboard welcome hero banner.
 */
export function WelcomeWaveIllustration({ className }: { className?: string }) {
  return (
    <div
      className={cn("relative h-44 w-full max-w-[300px] select-none", className)}
      aria-hidden="true"
    >
      {/* Floating translucent sphere top-left */}
      <motion.div
        animate={{ y: [0, -7, 0] }}
        transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
        className="absolute top-3 left-6 h-12 w-12 rounded-full bg-gradient-to-br from-[#C9BEFF] to-[#7966E8]/70 opacity-75 blur-[0.5px] shadow-[0_8px_24px_rgba(121,102,232,0.28)]"
      />
      {/* Floating translucent blue sphere bottom-right */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 5.2, ease: "easeInOut", delay: 0.6 }}
        className="absolute right-6 bottom-4 h-16 w-16 rounded-full bg-gradient-to-br from-[#DCEBFF] to-[#397BC4]/55 opacity-80 shadow-[0_10px_28px_rgba(57,123,196,0.22)]"
      />
      {/* Small floating accent orb */}
      <motion.div
        animate={{ y: [0, -5, 0], x: [0, 3, 0] }}
        transition={{ repeat: Infinity, duration: 3.8, ease: "easeInOut", delay: 0.3 }}
        className="absolute top-6 right-12 h-5 w-5 rounded-full bg-gradient-to-br from-[#DDF5E8] to-[#397BC4]/40 ring-2 ring-white/80"
      />

      {/* Abstract 3D layered SVG waves & geometric AI prism */}
      <svg
        viewBox="0 0 300 180"
        fill="none"
        className="relative z-10 h-full w-full drop-shadow-[0_14px_26px_rgba(121,102,232,0.18)]"
      >
        <defs>
          <linearGradient id="evocsWave1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7966E8" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#8E7BF0" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#397BC4" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="evocsWave2" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C9BEFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#DCEBFF" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="evocsOrb" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#F0EDFF" />
            <stop offset="100%" stopColor="#C9BEFF" />
          </linearGradient>
        </defs>

        {/* Background soft wave ribbon */}
        <path
          d="M16 112 C62 62, 108 148, 158 96 C206 46, 244 128, 286 78 L286 126 C244 166, 202 92, 156 134 C110 176, 60 104, 16 146 Z"
          fill="url(#evocsWave2)"
        />

        {/* Foreground rich purple-blue 3D wave ribbon */}
        <path
          d="M18 96 C68 42, 114 134, 162 82 C208 32, 246 112, 284 62 C284 82, 248 134, 202 96 C158 58, 114 152, 66 106 C42 84, 28 112, 18 114 Z"
          fill="url(#evocsWave1)"
        />

        {/* Glass card center medallion */}
        <rect
          x="104"
          y="46"
          width="92"
          height="84"
          rx="22"
          fill="url(#evocsOrb)"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        {/* Equalizer bars inside medallion */}
        <rect x="128" y="80" width="6" height="22" rx="3" fill="#7966E8" />
        <rect x="139" y="68" width="6" height="38" rx="3" fill="#8E7BF0" />
        <rect x="150" y="60" width="6" height="48" rx="3" fill="#397BC4" />
        <rect x="161" y="72" width="6" height="32" rx="3" fill="#7966E8" />
        <rect x="172" y="82" width="6" height="18" rx="3" fill="#C9BEFF" />
      </svg>
    </div>
  );
}

/**
 * Large circular recording visualization for Live Recording Studio hero.
 */
export function CircularRecordingOrb({
  active,
  size = "lg",
}: {
  active: boolean;
  size?: "md" | "lg";
}) {
  const outerSize = size === "lg" ? "h-44 w-44 sm:h-48 sm:w-48" : "h-32 w-32";

  return (
    <div
      className={cn(
        "relative flex items-center justify-center select-none",
        outerSize
      )}
    >
      {/* Outer pulsing soft lavender aura */}
      <motion.div
        animate={
          active
            ? { scale: [1, 1.14, 1], opacity: [0.45, 0.2, 0.45] }
            : { scale: 1, opacity: 0.2 }
        }
        transition={
          active
            ? { repeat: Infinity, duration: 2.6, ease: "easeInOut" }
            : { duration: 0.3 }
        }
        className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#C9BEFF] via-[#DCEBFF] to-[#F0EDFF]"
      />

      {/* Middle dashed rotating orbital ring */}
      <motion.div
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active
            ? { repeat: Infinity, duration: 16, ease: "linear" }
            : { duration: 0.3 }
        }
        className="absolute inset-3 rounded-full border-2 border-dashed border-[#7966E8]/35"
      />

      {/* Inner blue/purple ring */}
      <motion.div
        animate={
          active
            ? { scale: [1, 1.06, 1], opacity: [0.85, 1, 0.85] }
            : { scale: 1, opacity: 0.6 }
        }
        transition={
          active
            ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" }
            : { duration: 0.25 }
        }
        className="absolute inset-6 rounded-full border border-[#397BC4]/25 bg-gradient-to-br from-[#F0EDFF] via-white to-[#DCEBFF] shadow-[0_12px_32px_rgba(121,102,232,0.22)]"
      />

      {/* Core Glowing Orb */}
      <div
        className={cn(
          "relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-[0_10px_28px_rgba(121,102,232,0.38)] ring-4 ring-white transition-all",
          active
            ? "bg-gradient-to-br from-[#7966E8] via-[#8E7BF0] to-[#397BC4]"
            : "bg-gradient-to-br from-[#8E7BF0]/75 to-[#68758A]"
        )}
      >
        {active ? (
          <Mic className="h-8 w-8 text-white" />
        ) : (
          <Pause className="h-8 w-8 text-white" />
        )}
        {active && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#397BC4] opacity-75" />
            <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-white bg-[#7966E8]" />
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Small AI crystal sparkle emblem for AI summaries & insights.
 */
export function AIBrainSparkleBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#7966E8] to-[#397BC4] text-white shadow-[0_6px_16px_rgba(121,102,232,0.28)]",
        className
      )}
    >
      <Sparkles className="h-4 w-4" />
    </span>
  );
}

/**
 * Custom lightweight geometric empty-state illustration.
 */
export function EmptyStateIllustration({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9BEFF] bg-[#F8F7FF]/80 px-6 py-10 text-center">
      <div className="relative mb-4 flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#F0EDFF] to-[#DCEBFF]" />
        <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-[#EAE8F4]">
          <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
            <path
              d="M4 12h2M8 8v8M12 5v14M16 9v6M20 12h0"
              stroke="#7966E8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
      <p className="text-sm font-semibold text-[#26334A]">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#68758A]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
