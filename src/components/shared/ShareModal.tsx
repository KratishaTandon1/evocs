"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Globe, Lock } from "lucide-react";
import { Meeting } from "@/types/meeting";
import { Modal } from "./Modal";
import { copyTextToClipboard } from "@/lib/utils";
import { useApp } from "@/context/AppContext";

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  meeting: Meeting;
}

export function ShareModal({ open, onClose, meeting }: ShareModalProps) {
  const { markMeetingShared, showToast } = useApp();
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://app.evocs.ai";
  const sharePath = `/share/${meeting.shareId}`;
  const fullUrl = `${origin}${sharePath}`;

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(fullUrl);
    if (ok) {
      markMeetingShared(meeting.id);
      setCopied(true);
      showToast("Share link copied", "Anyone with this link can view read-only notes.");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share Meeting Notes"
      description="Generate a clean, read-only link for teammates or external stakeholders."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-[#DCEBFF] bg-[#DCEBFF]/45 p-3.5">
          <div className="mt-0.5 rounded-xl bg-white p-2 text-[#397BC4] shadow-xs">
            <Globe className="h-4 w-4" />
          </div>
          <div className="text-xs leading-relaxed text-[#26334A]">
            <p className="font-semibold">Read-only public view enabled</p>
            <p className="mt-0.5 text-[#68758A]">
              Recipients can read the AI summary, decisions, action items, and
              transcript with all editing controls hidden.
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#68758A]">
            Read-only share link
          </label>
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-2 overflow-hidden rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] px-3 py-2.5 text-sm text-[#26334A]">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#7966E8]" />
              <span className="truncate font-mono text-xs">{fullUrl}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#7966E8] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(121,102,232,0.28)] transition-all hover:bg-[#8E7BF0] active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE8F4] pt-4">
          <span className="text-xs text-[#68758A]">
            Includes {meeting.decisions.length} decisions · {meeting.actionItems.length} action items
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#EAE8F4] bg-white px-3.5 py-2 text-sm font-semibold text-[#68758A] transition-colors hover:bg-[#F8F7FF] hover:text-[#26334A]"
            >
              Close
            </button>
            <Link
              href={sharePath}
              onClick={() => {
                markMeetingShared(meeting.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C9BEFF] bg-[#F0EDFF] px-3.5 py-2 text-sm font-semibold text-[#7966E8] transition-colors hover:bg-[#C9BEFF]/40"
            >
              Open Read-Only View
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
