"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Sparkles, Star, Users } from "lucide-react";

export function ProductPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.14 }}
      className="relative mx-auto mt-12 max-w-5xl"
    >
      {/* Floating abstract lavender & pastel blue orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 -left-8 h-32 w-32 rounded-full bg-[#C9BEFF]/45 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-8 h-40 w-40 rounded-full bg-[#DCEBFF]/80 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-3xl border border-[#EAE8F4] bg-white shadow-[0_20px_60px_-15px_rgba(121,102,232,0.18)]">
        {/* Studio Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE8F4] bg-[#F8F7FF] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C9BEFF]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#DCEBFF]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#DDF5E8]" />
            </div>
            <div className="h-4 w-px bg-[#EAE8F4]" />
            <span className="text-xs font-bold text-[#26334A] sm:text-sm">
              Q4 Release Readiness Sync
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9BEFF] bg-[#F0EDFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#7966E8]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7966E8]" />
              Live · 10:32:18
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE8F4] bg-white px-2.5 py-1 font-semibold text-[#26334A]">
              <Users className="h-3.5 w-3.5 text-[#397BC4]" />3 Speakers
            </span>
            <span className="hidden items-center gap-1 rounded-xl bg-[#DDF5E8] px-2.5 py-1 font-semibold text-emerald-800 sm:inline-flex">
              <Sparkles className="h-3 w-3" />
              AI Notes Active
            </span>
          </div>
        </div>

        {/* Two-column preview */}
        <div className="grid grid-cols-1 divide-y divide-[#EAE8F4] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left: Live Transcript */}
          <div className="p-5 sm:p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#68758A]">
                Live Transcript
              </span>
              <span className="text-[11px] font-semibold text-[#397BC4]">
                Speaker labels active
              </span>
            </div>

            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F0EDFF] text-[11px] font-bold text-[#7966E8]">
                  S1
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#26334A]">
                      Speaker 1 · Aarav
                    </span>
                    <span className="font-mono text-[11px] text-[#68758A]">
                      10:32:04
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#68758A]">
                    Let&apos;s discuss the progress of our current project.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DCEBFF] text-[11px] font-bold text-[#397BC4]">
                  S2
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#26334A]">
                      Speaker 2 · Elena
                    </span>
                    <span className="font-mono text-[11px] text-[#68758A]">
                      10:32:09
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#68758A]">
                    We have completed the initial development phase.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 rounded-2xl border border-[#C9BEFF] bg-[#F0EDFF]/60 p-3.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7966E8] text-[11px] font-bold text-white">
                  S1
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#26334A]">
                        Speaker 1 · Aarav
                      </span>
                      <span className="font-mono text-[11px] text-[#68758A]">
                        10:32:15
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#7966E8] shadow-xs">
                      <Star className="h-2.5 w-2.5 fill-[#7966E8] text-[#7966E8]" />
                      Highlighted
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed font-medium text-[#26334A]">
                    Great. We should now focus on testing and deployment.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Smart Summary & Action Items */}
          <div className="bg-[#F8F7FF]/65 p-5 sm:p-6 lg:col-span-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-[#7966E8] to-[#397BC4] text-white shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7966E8]">
                AI Meeting Summary
              </span>
            </div>

            <div className="rounded-2xl border border-[#C9BEFF]/60 bg-[#F0EDFF]/70 p-4">
              <p className="text-xs leading-relaxed text-[#26334A]">
                Initial development is complete. Team is transitioning focus to
                regression testing, staging verification, and Tuesday release freeze.
              </p>
            </div>

            <div className="mt-4">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#68758A]">
                Extracted Action Items
              </p>
              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5 rounded-xl border border-[#EAE8F4] bg-white p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7966E8]" />
                  <div>
                    <p className="text-xs font-semibold text-[#26334A]">
                      Run cross-browser tab capture tests
                    </p>
                    <p className="text-[11px] text-[#68758A]">
                      Marcus Chen · Due Dec 6
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[#DDF5E8] bg-[#DDF5E8]/55 p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-xs font-semibold text-[#26334A]">
                      Lock Tuesday release freeze window
                    </p>
                    <p className="text-[11px] text-[#68758A]">
                      Aarav Mehta · Confirmed
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
