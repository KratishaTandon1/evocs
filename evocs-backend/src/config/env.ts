import dotenv from "dotenv";

dotenv.config();

export interface BackendEnvConfig {
  port: number;
  nodeEnv: string;
  frontendUrl: string;
  databaseUrl: string;
  gnani: {
    apiKey: string;
    apiUrl: string;
    model: string;
    sampleRate: 8000 | 16000 | 44100 | 48000;
    idleTimeoutSec: number;
    caCertPath?: string;
  };
  adaption: {
    apiKey: string;
    apiUrl: string;
    model: string;
    timeoutMs: number;
  };
}

const VALID_SAMPLE_RATES = [8000, 16000, 44100, 48000] as const;

function parseSampleRate(raw: string | undefined): 8000 | 16000 | 44100 | 48000 {
  const n = Number(raw || "16000");
  return (VALID_SAMPLE_RATES.includes(n as (typeof VALID_SAMPLE_RATES)[number])
    ? n
    : 16000) as 8000 | 16000 | 44100 | 48000;
}

export function loadEnvConfig(
  overrides?: Partial<NodeJS.ProcessEnv>
): BackendEnvConfig {
  const source = { ...process.env, ...overrides };

  const idleRaw = Number(source.GNANI_IDLE_TIMEOUT_SEC || "60");
  const idleTimeoutSec = Number.isFinite(idleRaw)
    ? Math.min(900, Math.max(5, idleRaw))
    : 60;

  const timeoutRaw = Number(source.ADAPTION_TIMEOUT_MS || "180000");
  const timeoutMs =
    Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 180000;

  return {
    port: Number(source.PORT || "8000"),
    nodeEnv: source.NODE_ENV || "development",
    frontendUrl: source.FRONTEND_URL || "http://localhost:3000",
    databaseUrl: source.DATABASE_URL || "",
    gnani: {
      apiKey: (source.GNANI_API_KEY || "").trim(),
      apiUrl: (
        source.GNANI_API_URL || "wss://api.vachana.ai/stt/v3/stream"
      ).trim(),
      model: (source.GNANI_MODEL || "prisma-v3.0").trim(),
      sampleRate: parseSampleRate(source.GNANI_SAMPLE_RATE),
      idleTimeoutSec,
      caCertPath: source.GNANI_CA_CERT_PATH?.trim() || undefined,
    },
    adaption: {
      apiKey: (source.ADAPTION_API_KEY || "").trim(),
      apiUrl: (
        source.ADAPTION_API_URL || "https://api.prod.adaptionlabs.ai/api/v1"
      )
        .trim()
        .replace(/\/+$/, ""),
      model: (source.ADAPTION_MODEL || "qwen3.5-397b").trim(),
      timeoutMs,
    },
  };
}

export const envConfig = loadEnvConfig();
