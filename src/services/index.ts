import { appEnv } from "@/config/env";
import { AppMode } from "@/types/api";
import { ServiceContainer } from "./contracts";
import { DemoMeetingService } from "./demo/demoMeetingService";
import { DemoRecordingService } from "./demo/demoRecordingService";
import { DemoUserService } from "./demo/demoUserService";
import { ApiMeetingService } from "./api/apiMeetingService";
import { ApiRecordingService } from "./api/apiRecordingService";
import { ApiUserService } from "./api/apiUserService";

export type { IMeetingService, IRecordingService, IUserService, ServiceContainer } from "./contracts";
export { apiClient, ApiClient, ApiClientError, BackendNotConfiguredError } from "./apiClient";

const demoServices: ServiceContainer = {
  mode: "demo",
  meetings: new DemoMeetingService(),
  recordings: new DemoRecordingService(),
  users: new DemoUserService(),
};

const apiServices: ServiceContainer = {
  mode: "api",
  meetings: new ApiMeetingService(),
  recordings: new ApiRecordingService(),
  users: new ApiUserService(),
};

export function getServices(mode: AppMode = appEnv.appMode): ServiceContainer {
  return mode === "api" ? apiServices : demoServices;
}
