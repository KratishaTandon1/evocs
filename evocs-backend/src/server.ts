import http from "http";
import { createEvocsBackendApp } from "./app";
import { safeLogger } from "./utils/logger";
import { attachTranscriptionWebSocketGateway } from "./ws/transcriptionGateway";

const { app, repo, transcriptionService, config } = createEvocsBackendApp();

const server = http.createServer(app);
attachTranscriptionWebSocketGateway(server, {
  repo,
  transcriptionService,
});

server.listen(config.port, () => {
  safeLogger.info("EVOCS backend server listening", {
    port: config.port,
    frontendUrl: config.frontendUrl,
    gnaniConfigured: Boolean(config.gnani.apiKey),
    adaptionConfigured: Boolean(config.adaption.apiKey),
    adaptionModel: config.adaption.model,
  });
});
