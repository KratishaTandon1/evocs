const REDACTED_KEYS = new Set([
  "apikey",
  "api_key",
  "authorization",
  "x-api-key-id",
  "gnani_api_key",
  "adaption_api_key",
  "database_url",
  "token",
  "password",
  "secret",
  "transcript",
  "transcripttext",
  "audio",
  "pcm",
  "text",
  "quote",
  "answer",
]);

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    // Mask Bearer tokens or long credential-looking strings
    if (/^Bearer\s+/i.test(value)) return "Bearer [REDACTED]";
    if (/^(pt_live_|sk-|gnani_)[A-Za-z0-9_-]{6,}/.test(value)) {
      return "[REDACTED_KEY]";
    }
    return value;
  }
  if (Buffer.isBuffer(value)) {
    return `[Buffer ${value.byteLength} bytes]`;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeValue(v);
      }
    }
    return out;
  }
  return value;
}

function writeLog(
  level: "info" | "warn" | "error",
  message: string,
  meta?: Record<string, unknown>
) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta: sanitizeValue(meta) } : {}),
  };
  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const safeLogger = {
  info: (message: string, meta?: Record<string, unknown>) =>
    writeLog("info", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) =>
    writeLog("warn", message, meta),
  error: (message: string, meta?: Record<string, unknown>) =>
    writeLog("error", message, meta),
  sanitize: sanitizeValue,
};
