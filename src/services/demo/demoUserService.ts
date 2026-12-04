import { INITIAL_MEETINGS } from "@/mock-data/meetings.mock";
import {
  DEFAULT_RECORDING_CONFIG,
  DEFAULT_USER_SETTINGS,
  DEMO_USER,
} from "@/mock-data/user.mock";
import { User, UserSettings } from "@/types/meeting";
import { IUserService } from "../contracts";

export class DemoUserService implements IUserService {
  private currentUser: User = { ...DEMO_USER };
  private currentSettings: UserSettings = { ...DEFAULT_USER_SETTINGS };

  async getCurrentUser(): Promise<User> {
    return { ...this.currentUser };
  }

  async getSettings(): Promise<UserSettings> {
    return { ...this.currentSettings };
  }

  async updateSettings(partial: Partial<UserSettings>): Promise<UserSettings> {
    this.currentSettings = { ...this.currentSettings, ...partial };
    if (partial.fullName || partial.email || partial.role || partial.workspaceName) {
      const fullName = this.currentSettings.fullName;
      const initials = fullName
        .split(" ")
        .map((n) => n[0])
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
    }
    return { ...this.currentSettings };
  }

  async resetDemoWorkspace() {
    this.currentUser = { ...DEMO_USER };
    this.currentSettings = { ...DEFAULT_USER_SETTINGS };
    return {
      meetings: INITIAL_MEETINGS.map((m) => ({ ...m })),
      user: { ...DEMO_USER },
      settings: { ...DEFAULT_USER_SETTINGS },
      recordingConfig: { ...DEFAULT_RECORDING_CONFIG },
    };
  }
}
