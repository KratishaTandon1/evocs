"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { appEnv } from "@/config/env";
import { apiClient, getServices, ServiceContainer } from "@/services";
import { AppMode } from "@/types/api";
import {
  LiveSessionResult,
  Meeting,
  RecordingConfig,
  Speaker,
  TranscriptSegment,
  User,
  UserSettings,
} from "@/types/meeting";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "info";
}

interface AppContextValue {
  appMode: AppMode;
  isDemoMode: boolean;
  isApiConfigured: boolean;
  isLoadingWorkspace: boolean;
  workspaceError: string | null;
  services: ServiceContainer;
  demoServices: ServiceContainer;
  user: User;
  meetings: Meeting[];
  activeRecordingConfig: RecordingConfig;
  setActiveRecordingConfig: (config: RecordingConfig) => void;
  getDefaultSpeakers: () => Speaker[];
  getSimulatedTranscriptScript: () => Omit<TranscriptSegment, "isHighlighted">[];
  pendingSessionResult: LiveSessionResult | null;
  setPendingSessionResult: (result: LiveSessionResult | null) => void;
  completeProcessingAndSaveMeeting: () => Promise<Meeting | null>;
  generateMeetingSummary: (meetingId: string) => Promise<Meeting | null>;
  isGeneratingSummaryFor: (meetingId: string) => boolean;
  toggleActionItem: (meetingId: string, actionItemId: string) => Promise<void>;
  markMeetingShared: (meetingId: string) => Promise<void>;
  getMeetingById: (id: string) => Meeting | undefined;
  getMeetingByShareId: (shareId: string) => Meeting | undefined;
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  resetDemoWorkspace: () => Promise<void>;
  toasts: ToastItem[];
  showToast: (
    title: string,
    description?: string,
    variant?: ToastItem["variant"]
  ) => void;
  dismissToast: (id: string) => void;
}

const FALLBACK_USER: User = {
  id: "aarav-mehta",
  fullName: "Aarav Mehta",
  email: "aarav.mehta@evocs.ai",
  role: "Product Lead",
  workspaceName: "Evocs Product Team",
  avatarInitials: "AM",
};

const FALLBACK_SETTINGS: UserSettings = {
  fullName: FALLBACK_USER.fullName,
  email: FALLBACK_USER.email,
  role: FALLBACK_USER.role,
  workspaceName: FALLBACK_USER.workspaceName,
  defaultLanguage: "English (US)",
  defaultSource: "microphone",
  autoScrollTranscript: true,
  autoDetectSpeakers: true,
  confirmBeforeStop: true,
  emailSummaryReady: true,
  actionItemReminders: true,
  sharedLinkActivity: false,
  privacyAutoRedactEmails: true,
  privacyLocalDemoOnly: appEnv.isDemoMode,
  appearance: "soft-light",
  compactDensity: false,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const services = useMemo(() => getServices(appEnv.appMode), []);
  const demoServices = useMemo(() => getServices("demo"), []);

  const [user, setUser] = useState<User>(FALLBACK_USER);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [settings, setSettings] = useState<UserSettings>(FALLBACK_SETTINGS);
  const [activeRecordingConfig, setActiveRecordingConfig] =
    useState<RecordingConfig>(() => services.recordings.getDefaultConfig());
  const [pendingSessionResult, setPendingSessionResult] =
    useState<LiveSessionResult | null>(null);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [generatingSummaryIds, setGeneratingSummaryIds] = useState<Set<string>>(
    () => new Set()
  );
  const inFlightSummaryRef = useRef<Map<string, Promise<Meeting | null>>>(
    new Map()
  );

  // Register default token synchronously before initial useEffect fetch runs
  if (typeof window !== "undefined" && !apiClient.getAccessToken()) {
    apiClient.setTokenProvider(() => `user:${FALLBACK_USER.id}`);
  }

  useEffect(() => {
    apiClient.setTokenProvider(() => `user:${user.id}`);
  }, [user.id]);

  useEffect(() => {
    let active = true;
    async function loadInitialWorkspace() {
      setIsLoadingWorkspace(true);
      setWorkspaceError(null);
      try {
        const [loadedMeetings, loadedUser, loadedSettings] = await Promise.all([
          services.meetings.listMeetings(),
          services.users.getCurrentUser(),
          services.users.getSettings(),
        ]);
        if (!active) return;
        setMeetings(loadedMeetings);
        setUser(loadedUser);
        setSettings(loadedSettings);
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load workspace from backend service.";
        setWorkspaceError(message);
      } finally {
        if (active) setIsLoadingWorkspace(false);
      }
    }
    loadInitialWorkspace();
    return () => {
      active = false;
    };
  }, [services]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastItem["variant"] = "success"
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const completeProcessingAndSaveMeeting = useCallback(async (): Promise<Meeting | null> => {
    if (!pendingSessionResult) {
      return meetings[0] || null;
    }

    const sessionKey =
      pendingSessionResult.meetingId ||
      `session-${pendingSessionResult.config.mode || "live"}`;
    const existingInFlight = inFlightSummaryRef.current.get(sessionKey);
    if (existingInFlight) {
      return existingInFlight;
    }

    const isSessionDemo = pendingSessionResult.config.mode === "demo";
    const task = (async (): Promise<Meeting | null> => {
      if (isSessionDemo) {
        const created = await demoServices.meetings.createMeetingFromSession({
          config: pendingSessionResult.config,
          durationSeconds: pendingSessionResult.durationSeconds,
          transcript: pendingSessionResult.transcript,
          highlights: pendingSessionResult.highlights,
        });
        setMeetings((prev) => [created, ...prev]);
        setPendingSessionResult(null);
        return created;
      }

      // Live backend mode -> calls POST /api/meetings/:id/generate-notes (Adaption Labs)
      const created = await services.recordings.finalizeSession(
        pendingSessionResult
      );
      setMeetings((prev) => [
        created,
        ...prev.filter((m) => m.id !== created.id),
      ]);
      setPendingSessionResult(null);
      return created;
    })().finally(() => {
      inFlightSummaryRef.current.delete(sessionKey);
    });

    inFlightSummaryRef.current.set(sessionKey, task);
    return task;
  }, [pendingSessionResult, meetings, services, demoServices]);

  const generateMeetingSummary = useCallback(
    async (meetingId: string): Promise<Meeting | null> => {
      const existingInFlight = inFlightSummaryRef.current.get(meetingId);
      if (existingInFlight) {
        return existingInFlight;
      }

      const existingMeeting = meetings.find((m) => m.id === meetingId);
      setGeneratingSummaryIds((prev) => {
        const next = new Set(prev);
        next.add(meetingId);
        return next;
      });

      const task = (async (): Promise<Meeting | null> => {
        if (services.recordings.generateNotesForMeeting) {
          const updated = await services.recordings.generateNotesForMeeting(
            meetingId,
            existingMeeting
          );
          setMeetings((prev) => [
            updated,
            ...prev.filter((m) => m.id !== updated.id),
          ]);
          return updated;
        }
        return existingMeeting || null;
      })().finally(() => {
        inFlightSummaryRef.current.delete(meetingId);
        setGeneratingSummaryIds((prev) => {
          const next = new Set(prev);
          next.delete(meetingId);
          return next;
        });
      });

      inFlightSummaryRef.current.set(meetingId, task);
      return task;
    },
    [meetings, services.recordings]
  );

  const isGeneratingSummaryFor = useCallback(
    (meetingId: string) => generatingSummaryIds.has(meetingId),
    [generatingSummaryIds]
  );

  const toggleActionItem = useCallback(
    async (meetingId: string, actionItemId: string) => {
      const targetMeeting = meetings.find((m) => m.id === meetingId);
      const targetItem = targetMeeting?.actionItems.find(
        (a) => a.id === actionItemId
      );
      const nextCompleted = targetItem ? !targetItem.completed : true;

      setMeetings((prev) =>
        prev.map((m) =>
          m.id === meetingId
            ? {
                ...m,
                actionItems: m.actionItems.map((item) =>
                  item.id === actionItemId
                    ? { ...item, completed: nextCompleted }
                    : item
                ),
              }
            : m
        )
      );

      try {
        await services.meetings.toggleActionItem({
          meetingId,
          actionItemId,
          completed: nextCompleted,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to update action item.";
        showToast("Backend sync note", message, "info");
      }
    },
    [meetings, services, showToast]
  );

  const markMeetingShared = useCallback(
    async (meetingId: string) => {
      setMeetings((prev) =>
        prev.map((m) => (m.id === meetingId ? { ...m, status: "shared" } : m))
      );
      try {
        await services.meetings.enableShareLink(meetingId);
      } catch {
        // Keep local shared state if share endpoint is not yet implemented on backend
      }
    },
    [services]
  );

  const getMeetingById = useCallback(
    (id: string) => meetings.find((m) => m.id === id),
    [meetings]
  );

  const getMeetingByShareId = useCallback(
    (shareId: string) => meetings.find((m) => m.shareId === shareId),
    [meetings]
  );

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      const updated = await services.users.updateSettings(partial);
      setSettings(updated);
      const refreshedUser = await services.users.getCurrentUser();
      setUser(refreshedUser);
    },
    [services]
  );

  const resetDemoWorkspace = useCallback(async () => {
    const restored = await demoServices.users.resetDemoWorkspace();
    setMeetings(restored.meetings);
    setUser(restored.user);
    setSettings(restored.settings);
    setActiveRecordingConfig(restored.recordingConfig);
    setPendingSessionResult(null);
    showToast(
      "Demo workspace restored",
      "Sample meetings and default preferences have been reset.",
      "info"
    );
  }, [demoServices, showToast]);

  const getDefaultSpeakers = useCallback(
    () => demoServices.recordings.getDefaultSpeakers(),
    [demoServices]
  );

  const getSimulatedTranscriptScript = useCallback(
    () => demoServices.recordings.getSimulatedTranscriptScript(),
    [demoServices]
  );

  return (
    <AppContext.Provider
      value={{
        appMode: services.mode,
        isDemoMode: services.mode === "demo",
        isApiConfigured: appEnv.isApiConfigured,
        isLoadingWorkspace,
        workspaceError,
        services,
        demoServices,
        user,
        meetings,
        activeRecordingConfig,
        setActiveRecordingConfig,
        getDefaultSpeakers,
        getSimulatedTranscriptScript,
        pendingSessionResult,
        setPendingSessionResult,
        completeProcessingAndSaveMeeting,
        generateMeetingSummary,
        isGeneratingSummaryFor,
        toggleActionItem,
        markMeetingShared,
        getMeetingById,
        getMeetingByShareId,
        settings,
        updateSettings,
        resetDemoWorkspace,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
