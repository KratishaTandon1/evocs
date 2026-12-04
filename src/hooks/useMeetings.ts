"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { MeetingStatus, RecordingSource } from "@/types/meeting";

export function useMeetings() {
  const {
    meetings,
    isLoadingWorkspace,
    workspaceError,
    isDemoMode,
    getMeetingById,
    getMeetingByShareId,
    markMeetingShared,
    completeProcessingAndSaveMeeting,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MeetingStatus>("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | RecordingSource>("all");

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return meetings.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (sourceFilter !== "all" && m.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.speakers.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [meetings, searchQuery, statusFilter, sourceFilter]);

  const stats = useMemo(() => {
    const totalSeconds = meetings.reduce((acc, m) => acc + m.durationSeconds, 0);
    const sharedCount = meetings.filter((m) => m.status === "shared").length;
    const completedCount = meetings.filter((m) => m.status === "completed").length;
    const totalDecisions = meetings.reduce((acc, m) => acc + m.decisions.length, 0);
    const totalSegments = meetings.reduce((acc, m) => acc + m.transcript.length, 0);
    return {
      totalMeetings: meetings.length,
      totalSeconds,
      sharedCount,
      completedCount,
      totalDecisions,
      totalSegments,
    };
  }, [meetings]);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSourceFilter("all");
  };

  return {
    meetings,
    filteredMeetings,
    stats,
    isLoading: isLoadingWorkspace,
    error: workspaceError,
    isDemoMode,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sourceFilter,
    setSourceFilter,
    resetFilters,
    getMeetingById,
    getMeetingByShareId,
    markMeetingShared,
    completeProcessingAndSaveMeeting,
  };
}
