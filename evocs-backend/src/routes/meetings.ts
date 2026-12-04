import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { IMeetingRepository } from "../repositories/meetingRepository";
import { IntelligenceService } from "../services/intelligenceService";
import { TranscriptionService } from "../services/transcriptionService";
import { ForbiddenError, NotFoundError, ValidationError } from "../utils/errors";

const CreateMeetingSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  title: z.string().min(1).max(200),
  language: z.string().min(2).max(40).default("en-IN"),
  source: z.enum(["microphone", "browser-tab"]).default("microphone"),
  sampleRate: z
    .union([
      z.literal(8000),
      z.literal(16000),
      z.literal(44100),
      z.literal(48000),
    ])
    .default(16000),
});

const StartTranscriptionSchema = z.object({
  language: z.string().min(2).max(40).optional(),
  sampleRate: z
    .union([
      z.literal(8000),
      z.literal(16000),
      z.literal(44100),
      z.literal(48000),
    ])
    .optional(),
  model: z.string().min(1).max(80).optional(),
  format: z
    .enum(["verbatim", "transcribe", "codemix", "transliterate"])
    .optional(),
});

const AskQuestionSchema = z.object({
  question: z.string().min(1).max(1000),
});

export function createMeetingsRouter(deps: {
  repo: IMeetingRepository;
  transcriptionService: TranscriptionService;
  intelligenceService: IntelligenceService;
}): Router {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (req: AuthenticatedRequest, res, next) => {
    try {
      const items = await deps.repo.listByOwner(req.user!.id);
      res.status(200).json({ data: { items, total: items.length } });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:meetingId", async (req: AuthenticatedRequest, res, next) => {
    try {
      const meeting = await deps.repo.findById(String(req.params.meetingId));
      if (!meeting) {
        throw new NotFoundError(
          `Meeting '${String(req.params.meetingId)}' not found`
        );
      }
      if (meeting.ownerId !== req.user!.id) {
        throw new ForbiddenError();
      }
      res.status(200).json({ data: { meeting } });
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = CreateMeetingSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(
          parsed.error.issues.map((i) => i.message).join("; ")
        );
      }
      const meeting = await deps.repo.create({
        id: parsed.data.id || `mtg-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: req.user!.id,
        title: parsed.data.title,
        language: parsed.data.language,
        source: parsed.data.source,
        sampleRate: parsed.data.sampleRate,
      });
      res.status(201).json({ data: { meeting } });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    "/:meetingId/transcription/start",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = StartTranscriptionSchema.safeParse(req.body || {});
        if (!parsed.success) {
          throw new ValidationError(
            parsed.error.issues.map((i) => i.message).join("; ")
          );
        }

        const result = await deps.transcriptionService.startTranscription(
          String(req.params.meetingId),
          req.user!.id,
          parsed.data
        );
        res.status(200).json({ data: result });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    "/:meetingId/transcription/stop",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const result = await deps.transcriptionService.stopTranscription(
          String(req.params.meetingId),
          req.user!.id
        );
        res.status(200).json({ data: result });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    "/:meetingId/transcripts",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const transcripts = await deps.transcriptionService.getTranscripts(
          String(req.params.meetingId),
          req.user!.id
        );
        res.status(200).json({
          data: {
            meetingId: String(req.params.meetingId),
            transcripts,
            total: transcripts.length,
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    "/:meetingId/generate-notes",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const summary = await deps.intelligenceService.generateNotes(
          String(req.params.meetingId),
          req.user!.id
        );
        res.status(200).json({ data: summary });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    "/:meetingId/summary",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const summary = await deps.intelligenceService.getSummary(
          String(req.params.meetingId),
          req.user!.id
        );
        res.status(200).json({ data: summary });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    "/:meetingId/ask",
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = AskQuestionSchema.safeParse(req.body);
        if (!parsed.success) {
          throw new ValidationError(
            parsed.error.issues.map((i) => i.message).join("; ")
          );
        }
        const answer = await deps.intelligenceService.askQuestion(
          String(req.params.meetingId),
          req.user!.id,
          parsed.data.question
        );
        res.status(200).json({ data: answer });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
