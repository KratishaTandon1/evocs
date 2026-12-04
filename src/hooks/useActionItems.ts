"use client";

import { useCallback, useMemo } from "react";
import { useApp } from "@/context/AppContext";

export function useActionItems(meetingId?: string) {
  const { meetings, toggleActionItem, showToast } = useApp();

  const items = useMemo(() => {
    if (meetingId) {
      const found = meetings.find((m) => m.id === meetingId);
      return (found?.actionItems || []).map((a) => ({
        ...a,
        meetingId,
        meetingTitle: found?.title || "",
      }));
    }
    return meetings.flatMap((m) =>
      m.actionItems.map((a) => ({
        ...a,
        meetingId: m.id,
        meetingTitle: m.title,
      }))
    );
  }, [meetings, meetingId]);

  const openItems = useMemo(() => items.filter((i) => !i.completed), [items]);
  const completedItems = useMemo(() => items.filter((i) => i.completed), [items]);

  const toggleItem = useCallback(
    async (targetMeetingId: string, actionItemId: string, notify = true) => {
      const current = items.find(
        (i) => i.meetingId === targetMeetingId && i.id === actionItemId
      );
      await toggleActionItem(targetMeetingId, actionItemId);
      if (notify && current) {
        showToast(
          current.completed ? "Task reopened" : "Action item completed",
          current.task
        );
      }
    },
    [items, toggleActionItem, showToast]
  );

  return {
    items,
    openItems,
    completedItems,
    openCount: openItems.length,
    completedCount: completedItems.length,
    totalCount: items.length,
    toggleItem,
  };
}
