import { AppMode } from "@/types/api";

/**
 * Public frontend runtime configuration.
 * Only NEXT_PUBLIC_* environment variables are read here.
 * Never store private API keys, LLM secrets, or database credentials in frontend code.
 */
export interface AppEnvConfig {
  appMode: AppMode;
  apiBaseUrl: string;
  isDemoMode: boolean;
  isApiConfigured: boolean;
}

const rawMode = process.env.NEXT_PUBLIC_APP_MODE?.toLowerCase();
const rawApiUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");

const resolvedMode: AppMode = rawMode === "api" ? "api" : "demo";

export const appEnv: AppEnvConfig = {
  appMode: resolvedMode,
  apiBaseUrl: rawApiUrl,
  isDemoMode: resolvedMode === "demo",
  isApiConfigured: rawApiUrl.length > 0,
};
