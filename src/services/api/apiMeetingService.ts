import {
  ApiResponse,
  CreateMeetingSessionPayload,
  MeetingDetailResponse,
  PaginatedResponse,
  ShareLinkResponse,
  ToggleActionItemPayload,
  ToggleActionItemResponse,
} from "@/types/api";
import { Meeting } from "@/types/meeting";
import { apiClient, ApiClientError } from "../apiClient";
import { IMeetingService } from "../contracts";
import {
  BackendMeeting,
  BackendMeetingSummary,
  BackendTranscriptSegment,
  mapBackendMeetingToFrontend,
} from "./mappers";

/**
 * REST API adapter aligned with EVOCS Backend (`evocs-backend`).
 */
export class ApiMeetingService implements IMeetingService {
  private readonly cache = new Map<string, Meeting>();

  async listMeetings(): Promise<Meeting[]> {
    const res = await apiClient.get<
      ApiResponse<{ items: BackendMeeting[]; total: number } | PaginatedResponse<BackendMeeting>>
    >("/meetings");
    const mapped = (res.data.items || []).map((bm) =>
      mapBackendMeetingToFrontend(bm)
    );
    mapped.forEach((m) => this.cache.set(m.id, m));
    return mapped;
  }

  async getMeetingById(id: string): Promise<Meeting | null> {
    try {
      const res = await apiClient.get<
        ApiResponse<MeetingDetailResponse | BackendMeeting>
      >(`/meetings/${id}`);
      const data = res.data;
      if ("meeting" in data && data.meeting) {
        const inner = data.meeting as Meeting | BackendMeeting;
        if ("recording" in inner) {
          const mapped = mapBackendMeetingToFrontend(inner);
          this.cache.set(mapped.id, mapped);
          return mapped;
        }
        return inner;
      }
      if ("recording" in data) {
        const mapped = mapBackendMeetingToFrontend(data);
        this.cache.set(mapped.id, mapped);
        return mapped;
      }
      return null;
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        // Fallback: reconstruct from backend endpoints that ARE implemented (/transcripts + /summary + list)
        const cached = this.cache.get(id);
        if (cached) return cached;
        const all = await this.listMeetings();
        const found = all.find((m) => m.id === id);
        if (!found) return null;
        try {
          const [trRes, sumRes] = await Promise.allSettled([
            apiClient.get<
              ApiResponse<{ transcripts: BackendTranscriptSegment[] }>
            >(`/meetings/${id}/transcripts`),
            apiClient.get<ApiResponse<BackendMeetingSummary>>(
              `/meetings/${id}/summary`
            ),
          ]);
          const transcripts =
            trRes.status === "fulfilled" ? trRes.value.data.transcripts : [];
          const summary =
            sumRes.status === "fulfilled" ? sumRes.value.data : null;
          return mapBackendMeetingToFrontend({
            id: found.id,
            ownerId: "",
            title: found.title,
            language: found.language,
            recording: {
              meetingId: found.id,
              ownerId: "",
              status: "stopped",
              transcriptionStatus: "stopped",
              source: found.source,
              language: found.language,
              sampleRate: 16000,
              startedAt: null,
              stoppedAt: null,
              bytesStreamed: 0,
              lastError: null,
            },
            transcripts,
            summary,
            createdAt: found.date,
            updatedAt: found.date,
          });
        } catch {
          return found;
        }
      }
      throw err;
    }
  }

  async getMeetingByShareId(shareId: string): Promise<Meeting | null> {
    const res = await apiClient.get<ApiResponse<MeetingDetailResponse>>(
      `/meetings/share/${shareId}`
    );
    return res.data.meeting;
  }

  async createMeetingFromSession(
    payload: CreateMeetingSessionPayload
  ): Promise<Meeting> {
    const res = await apiClient.post<ApiResponse<{ meeting: BackendMeeting }>>(
      "/meetings",
      {
        title: payload.config.title,
        language: payload.config.language,
        source: payload.config.source,
        sampleRate: 16000,
      }
    );
    const mapped = mapBackendMeetingToFrontend(
      res.data.meeting,
      payload.highlights
    );
    this.cache.set(mapped.id, mapped);
    return mapped;
  }

  async toggleActionItem(
    payload: ToggleActionItemPayload
  ): Promise<ToggleActionItemResponse> {
    const res = await apiClient.patch<ApiResponse<ToggleActionItemResponse>>(
      `/meetings/${payload.meetingId}/action-items/${payload.actionItemId}`,
      { completed: payload.completed }
    );
    return res.data;
  }

  async enableShareLink(meetingId: string): Promise<ShareLinkResponse> {
    const res = await apiClient.post<ApiResponse<ShareLinkResponse>>(
      `/meetings/${meetingId}/share`
    );
    return res.data;
  }
}
