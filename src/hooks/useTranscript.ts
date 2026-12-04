"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TranscriptSegment } from "@/types/meeting";

interface UseTranscriptOptions {
  segments: TranscriptSegment[];
  initialAutoScroll?: boolean;
}

export function useTranscript({
  segments,
  initialAutoScroll = true,
}: UseTranscriptOptions) {
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyHighlighted, setOnlyHighlighted] = useState(false);
  const [autoScroll, setAutoScroll] = useState(initialAutoScroll);
  const [showJumpLatest, setShowJumpLatest] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filteredSegments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return segments.filter((seg) => {
      if (onlyHighlighted && !seg.isHighlighted) return false;
      if (!q) return true;
      return (
        seg.text.toLowerCase().includes(q) ||
        seg.speakerName.toLowerCase().includes(q) ||
        seg.speakerLabel.toLowerCase().includes(q)
      );
    });
  }, [segments, searchQuery, onlyHighlighted]);

  useEffect(() => {
    if (!autoScroll || searchQuery.trim()) return;
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [segments.length, autoScroll, searchQuery]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpLatest(distanceFromBottom > 90);
  };

  const jumpToLatest = () => {
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      setShowJumpLatest(false);
    }
  };

  return {
    searchQuery,
    setSearchQuery,
    onlyHighlighted,
    setOnlyHighlighted,
    autoScroll,
    setAutoScroll,
    showJumpLatest,
    containerRef,
    filteredSegments,
    handleScroll,
    jumpToLatest,
  };
}
