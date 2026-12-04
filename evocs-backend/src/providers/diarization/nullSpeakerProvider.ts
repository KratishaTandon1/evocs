import { Speaker, TranscriptSegment } from "../../types/domain";
import { ISpeakerDiarizationProvider } from "../../types/providers";

/**
 * Default pass-through speaker capability when the configured STT provider
 * (such as Gnani /stt/v3/stream) does not perform speaker diarization.
 * Keeps speaker identification cleanly separated so a dedicated diarization
 * model/provider can be plugged in later without changing core services.
 */
export class NullSpeakerDiarizationProvider
  implements ISpeakerDiarizationProvider
{
  readonly providerName = "none";

  async assignSpeakers(
    segments: TranscriptSegment[]
  ): Promise<{ segments: TranscriptSegment[]; speakers: Speaker[] }> {
    return {
      segments: segments.map((seg) => ({
        ...seg,
        speakerLabel: seg.speakerLabel || "Unassigned",
      })),
      speakers: [],
    };
  }
}
