import {
  LiveSessionResult,
  Meeting,
  RecordingConfig,
  RecordingSession,
  Speaker,
  TranscriptSegment,
} from "@/types/meeting";
import { buildMeetingFromLiveSession } from "@/mock-data/meetings.mock";
import { DEMO_SPEAKERS, LIVE_DEMO_SCRIPT } from "@/mock-data/transcript.mock";
import { DEFAULT_RECORDING_CONFIG } from "@/mock-data/user.mock";
import { IRecordingService } from "../contracts";

export class DemoRecordingService implements IRecordingService {
  getDefaultConfig(): RecordingConfig {
    return { ...DEFAULT_RECORDING_CONFIG, mode: "demo" };
  }

  getDefaultSpeakers(): Speaker[] {
    return DEMO_SPEAKERS.map((s) => ({ ...s }));
  }

  getSimulatedTranscriptScript(): Omit<TranscriptSegment, "isHighlighted">[] {
    return LIVE_DEMO_SCRIPT.map((seg) => ({ ...seg }));
  }

  async createSession(config: RecordingConfig): Promise<RecordingSession> {
    return {
      id: `rec-demo-${Date.now()}`,
      config,
      status: "recording",
      elapsedSeconds: 0,
      startedAt: new Date().toISOString(),
      speakers: this.getDefaultSpeakers(),
      transcript: [],
      highlights: [],
      isSimulated: true,
    };
  }

  async finalizeSession(result: LiveSessionResult): Promise<Meeting> {
    return buildMeetingFromLiveSession(result);
  }
}
