import { User, UserSettings } from "@/types/meeting";
import { IUserService } from "../contracts";

const USER_STORAGE_KEY = "evocs_api_user_profile_v1";
const SETTINGS_STORAGE_KEY = "evocs_api_user_settings_v1";

const LOCAL_API_USER: User = {
  id: "aarav-mehta",
  fullName: "Aarav Mehta",
  email: "aarav.mehta@evocs.ai",
  role: "Product Lead",
  workspaceName: "Evocs Product Team",
  avatarInitials: "AM",
};

const LOCAL_API_SETTINGS: UserSettings = {
  fullName: LOCAL_API_USER.fullName,
  email: LOCAL_API_USER.email,
  role: LOCAL_API_USER.role,
  workspaceName: LOCAL_API_USER.workspaceName,
  defaultLanguage: "English (US)",
  defaultSource: "microphone",
  autoScrollTranscript: true,
  autoDetectSpeakers: true,
  confirmBeforeStop: true,
  emailSummaryReady: true,
  actionItemReminders: true,
  sharedLinkActivity: false,
  privacyAutoRedactEmails: true,
  privacyLocalDemoOnly: false,
  appearance: "soft-light",
  compactDensity: false,
};

function readStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return { ...fallback };
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { ...fallback };
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return { ...fallback };
  }
}

function writeStoredJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * User & Settings adapter for API mode.
 * The standalone EVOCS backend (`evocs-backend`) does not expose /api/users/* routes,
 * so profile and workspace preferences are persisted locally in browser storage
 * without triggering 404 requests.
 */
export class ApiUserService implements IUserService {
  private currentUser: User = readStoredJson(USER_STORAGE_KEY, LOCAL_API_USER);
  private currentSettings: UserSettings = readStoredJson(
    SETTINGS_STORAGE_KEY,
    LOCAL_API_SETTINGS
  );

  async getCurrentUser(): Promise<User> {
    this.currentUser = readStoredJson(USER_STORAGE_KEY, this.currentUser);
    return { ...this.currentUser };
  }

  async getSettings(): Promise<UserSettings> {
    this.currentSettings = readStoredJson(
      SETTINGS_STORAGE_KEY,
      this.currentSettings
    );
    return { ...this.currentSettings };
  }

  async updateSettings(partial: Partial<UserSettings>): Promise<UserSettings> {
    this.currentSettings = { ...this.currentSettings, ...partial };
    writeStoredJson(SETTINGS_STORAGE_KEY, this.currentSettings);

    if (
      partial.fullName !== undefined ||
      partial.email !== undefined ||
      partial.role !== undefined ||
      partial.workspaceName !== undefined
    ) {
      const fullName = this.currentSettings.fullName;
      const initials = fullName
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      this.currentUser = {
        ...this.currentUser,
        fullName,
        email: this.currentSettings.email,
        role: this.currentSettings.role,
        workspaceName: this.currentSettings.workspaceName,
        avatarInitials: initials || this.currentUser.avatarInitials,
      };
      writeStoredJson(USER_STORAGE_KEY, this.currentUser);
    }

    return { ...this.currentSettings };
  }

  async resetDemoWorkspace(): Promise<never> {
    throw new Error("Reset demo workspace is only available in Demo Mode.");
  }
}
