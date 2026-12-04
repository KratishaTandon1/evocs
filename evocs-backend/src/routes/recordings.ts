import { Router } from "express";
import { z } from "zod";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { RecordingService } from "../services/recordingService";
import { ValidationError } from "../utils/errors";

const StartRecordingBodySchema = z.object({
  title: z.string().min(1).max(200).optional(),
  language: z.string().min(2).max(40).optional(),
  source: z.enum(["microphone", "browser-tab"]).optional(),
  sampleRate: z
    .union([
      z.literal(8000),
      z.literal(16000),
      z.literal(44100),
      z.literal(48000),
    ])
    .optional(),
});

export function createRecordingsRouter(recordingService: RecordingService): Router {
  const router = Router();
  router.use(requireAuth);

  router.post(
    "/:meetingId/start",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = StartRecordingBodySchema.safeParse(req.body || {});
        if (!parsed.success) {
          throw new ValidationError(
            parsed.error.issues.map((i) => i.message).join("; ")
          );
        }

        const session = await recordingService.startRecording(
          String(req.params.meetingId),
          req.user!.id,
          parsed.data
        );
        res.status(200).json({ data: session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    "/:meetingId/stop",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const session = await recordingService.stopRecording(
          String(req.params.meetingId),
          req.user!.id
        );
        res.status(200).json({ data: session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    "/:meetingId/status",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const session = await recordingService.getStatus(
          String(req.params.meetingId),
          req.user!.id
        );
        res.status(200).json({ data: session });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
