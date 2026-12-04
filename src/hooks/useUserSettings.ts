"use client";

import { useApp } from "@/context/AppContext";

export function useUserSettings() {
  const {
    user,
    settings,
    updateSettings,
    resetDemoWorkspace,
    appMode,
    isDemoMode,
    isApiConfigured,
    showToast,
  } = useApp();

  return {
    user,
    settings,
    updateSettings,
    resetDemoWorkspace,
    appMode,
    isDemoMode,
    isApiConfigured,
    showToast,
  };
}
