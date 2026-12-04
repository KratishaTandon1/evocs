import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import { BackendEnvConfig, envConfig } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { AdaptionProvider } from "./providers/adaption/adaptionProvider";
import { NullSpeakerDiarizationProvider } from "./providers/diarization/nullSpeakerProvider";
import { GnaniSttProvider } from "./providers/gnani/gnaniSttProvider";
import {
  IMeetingRepository,
  InMemoryMeetingRepository,
} from "./repositories/meetingRepository";
import { createMeetingsRouter } from "./routes/meetings";
import { createRecordingsRouter } from "./routes/recordings";
import { IntelligenceService } from "./services/intelligenceService";
import { RecordingService } from "./services/recordingService";
import { TranscriptionService } from "./services/transcriptionService";
import {
  IMeetingIntelligenceProvider,
  ISpeakerDiarizationProvider,
  ISpeechToTextProvider,
} from "./types/providers";

export interface AppDependencies {
  config?: BackendEnvConfig;
  repo?: IMeetingRepository;
  sttProvider?: ISpeechToTextProvider;
  speakerProvider?: ISpeakerDiarizationProvider;
  aiProvider?: IMeetingIntelligenceProvider;
}

export function createEvocsBackendApp(deps: AppDependencies = {}): {
  app: Express;
  repo: IMeetingRepository;
  recordingService: RecordingService;
  transcriptionService: TranscriptionService;
  intelligenceService: IntelligenceService;
  config: BackendEnvConfig;
} {
  const config = deps.config || envConfig;
  const repo = deps.repo || new InMemoryMeetingRepository();
  const sttProvider = deps.sttProvider || new GnaniSttProvider(config.gnani);
  const speakerProvider =
    deps.speakerProvider || new NullSpeakerDiarizationProvider();
  const aiProvider = deps.aiProvider || new AdaptionProvider(config.adaption);

  const recordingService = new RecordingService(repo);
  const transcriptionService = new TranscriptionService(
    repo,
    sttProvider,
    speakerProvider
  );
  const intelligenceService = new IntelligenceService(repo, aiProvider);

  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: config.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "evocs-backend",
      providers: {
        stt: sttProvider.providerName,
        diarization: speakerProvider.providerName,
        intelligence: aiProvider.providerName,
      },
    });
  });

  app.use("/api/recordings", createRecordingsRouter(recordingService));
  app.use(
    "/api/meetings",
    createMeetingsRouter({
      repo,
      transcriptionService,
      intelligenceService,
    })
  );

  app.use(errorHandler);

  return {
    app,
    repo,
    recordingService,
    transcriptionService,
    intelligenceService,
    config,
  };
}
