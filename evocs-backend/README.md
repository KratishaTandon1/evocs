# EVOCS Backend — AI Meeting Recorder & Intelligence Service

Standalone Node.js + TypeScript backend for **EVOCS**, integrating **Gnani AI Speech-to-Text** and **Adaption Labs Responses API** behind replaceable provider interfaces (`ISpeechToTextProvider`, `ISpeakerDiarizationProvider`, `IMeetingIntelligenceProvider`).

> **Note:** This repository is strictly the backend service. Keep the EVOCS frontend separate and never expose provider keys (`GNANI_API_KEY`, `ADAPTION_API_KEY`) to the browser.

---

## 1. Account Setup Requirements

1. **Gnani AI (Vachana STT v3)**
   - Create an account on the Gnani / Vachana developer portal and generate an API key (`x-api-key-id`).
   - Confirm access to the real-time streaming WebSocket endpoint `wss://api.vachana.ai/stt/v3/stream` and models (`prisma-v3.0` for multilingual/code-mixed audio, `prisma-v2.5` for standard streaming).
   - If using a private/on-prem Gnani deployment with a custom Certificate Authority, obtain the `.pem` / `.crt` CA certificate file and store it outside version control.

2. **Adaption Labs (Responses API)**
   - Create an account on Adaption Labs (`adaptionlabs.ai`) and generate an API key from **Settings → API keys** (`ADAPTION_API_KEY`).
   - Select a hosted model ID (e.g., `qwen3.5-397b`, `glm-5.2`, `deepseek-v4-flash`) or an inference stack slug (`stack:<slug>`).

---

## 2. Credential & Environment Configuration

Copy `.env.example` to `.env` and populate your credentials:

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `8000` | HTTP + WebSocket listening port |
| `NODE_ENV` | No | `development` | `development` or `production` |
| `FRONTEND_URL` | Yes | `http://localhost:3000` | Allowed CORS origin for EVOCS frontend |
| `DATABASE_URL` | Planned | — | PostgreSQL connection URL for repository adapter |
| `GNANI_API_KEY` | Yes (STT) | — | Sent in `x-api-key-id` WebSocket upgrade header |
| `GNANI_API_URL` | Yes (STT) | `wss://api.vachana.ai/stt/v3/stream` | Gnani streaming endpoint |
| `GNANI_MODEL` | No | `prisma-v3.0` | `prisma-v3.0` or `prisma-v2.5` |
| `GNANI_SAMPLE_RATE` | No | `16000` | `8000`, `16000`, `44100`, or `48000` |
| `GNANI_IDLE_TIMEOUT_SEC` | No | `60` | Idle close timeout (`5`–`900` sec) |
| `GNANI_CA_CERT_PATH` | Optional | — | Path to custom TLS CA certificate for enterprise Gnani |
| `ADAPTION_API_KEY` | Yes (AI) | — | Bearer token for Adaption Responses API |
| `ADAPTION_API_URL` | No | `https://api.prod.adaptionlabs.ai/api/v1` | Adaption base URL |
| `ADAPTION_MODEL` | Yes (AI) | `qwen3.5-397b` | Hosted model ID or `stack:<slug>` |
| `ADAPTION_TIMEOUT_MS` | No | `180000` | Request abort timeout in milliseconds |

---

## 3. Provider Setup & Architecture Notes

### Gnani AI Speech-to-Text (`src/providers/gnani/gnaniSttProvider.ts`)
- Connects via WebSocket (`wss://api.vachana.ai/stt/v3/stream`) passing configuration in upgrade headers:
  - `x-api-key-id`, `model`, `language_code`, `format`, `x-sample-rate`, `x-idle-timeout-sec`, `x-api-request-id`.
- Normalizes `StreamTranscriptEvent` responses (`text`, `segment_index`, `segment_id`, `audio_duration_ms`, `timestamp`, `detected_language_code`) into `TranscriptSegment` objects.
- **Speaker Identification Separation:** Gnani `/stt/v3/stream` returns utterance transcripts without speaker diarization labels. Speaker identification is isolated behind `ISpeakerDiarizationProvider` (`src/providers/diarization/nullSpeakerProvider.ts` by default, assigning `"Unassigned"` until a dedicated diarization provider is configured).

### Adaption Labs Responses API (`src/providers/adaption/adaptionProvider.ts`)
- Calls `POST ${ADAPTION_API_URL}/responses` with `Authorization: Bearer ${ADAPTION_API_KEY}` and `{ model, instructions, input, store: false }`.
- Extracts `output_text` (or joins `output[].content[]` parts with `type === "output_text"`).
- Validates JSON outputs strictly using `zod` (`MeetingNotesAiSchema`, `QuestionAnswerAiSchema`), enforcing verbatim `evidenceQuote`s and explicit `uncertainOrMissingInfo` / `null` fields when evidence is absent.

---

## 4. Supported Languages (Gnani STT)

`normalizeGnaniLanguageCode` maps common EVOCS display names and passes through explicit Gnani BCP-47 / auto-detection codes:

| Input / Display Name | Gnani `language_code` |
| :--- | :--- |
| `English (US)` / `English (UK)` / `English (India)` | `en-IN` |
| `Hindi` | `hi-IN` |
| `Tamil` | `ta-IN` |
| `Telugu` | `te-IN` |
| `Kannada` | `kn-IN` |
| `Malayalam` | `ml-IN` |
| `Marathi` | `mr-IN` |
| `Bengali` | `bn-IN` |
| `Gujarati` | `gu-IN` |
| `Punjabi` | `pa-IN` |
| `auto` (with `prisma-v3.0`) | `indic-auto` |

Any explicit Gnani code (or comma-separated list supported by Gnani) is passed directly.

---

## 5. Audio Format Requirements

Gnani `/stt/v3/stream` requires raw binary uncompressed audio:
- **Container:** None (raw PCM stream)
- **Encoding:** PCM signed 16-bit little-endian (`linear16`)
- **Channels:** `1` (Mono)
- **Sample Rate:** `8000`, `16000` (default), `44100`, or `48000` Hz (must match `x-sample-rate`)
- **Frame Size:** Chunked into `1024`-byte binary WebSocket frames

`src/utils/audio.ts` (`preparePcm16MonoForGnani`) automatically validates incoming buffers, strips RIFF/WAV headers when WAV PCM16 is supplied, downmixes stereo (2-channel) PCM16 to mono, and rejects compressed/non-16-bit formats or mismatched sample rates.

---

## 6. REST API Endpoints

All `/api/*` routes require authentication (`Authorization: Bearer <token>`, or `x-user-id` in non-production testing) and enforce `meeting.ownerId === req.user.id` (`403 Forbidden` otherwise).

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health & active provider names |
| `GET` | `/api/meetings` | List meetings owned by authenticated user |
| `POST` | `/api/meetings` | Create a new meeting (`title`, `language`, `source`, `sampleRate`) |
| `POST` | `/api/recordings/:meetingId/start` | Start recording session (auto-creates meeting if owned/new) |
| `POST` | `/api/recordings/:meetingId/stop` | Stop active recording session |
| `GET` | `/api/recordings/:meetingId/status` | Get recording & transcription status |
| `POST` | `/api/meetings/:meetingId/transcription/start` | Open Gnani STT WebSocket stream for the meeting |
| `POST` | `/api/meetings/:meetingId/transcription/stop` | Gracefully close active Gnani STT stream |
| `GET` | `/api/meetings/:meetingId/transcripts` | Retrieve normalized `TranscriptSegment[]` |
| `POST` | `/api/meetings/:meetingId/generate-notes` | Generate & validate structured summary/decisions/action items via Adaption Labs |
| `GET` | `/api/meetings/:meetingId/summary` | Retrieve generated `MeetingSummary` |
| `POST` | `/api/meetings/:meetingId/ask` | Ask a transcript-grounded question via Adaption Labs (`{ question }`) |

---

## 7. WebSocket Message Format

**Endpoint:** `ws://localhost:8000/ws/meetings/:meetingId/transcription?language=en-IN`  
**Auth:** `Authorization: Bearer <token>` (or `x-user-id` in non-production) checked against meeting ownership during HTTP upgrade.

### Client → Server Messages
1. **Binary Audio Frame:** Raw PCM16 mono bytes (or WAV PCM16).
2. **JSON Base64 Audio Message:**
   ```json
   { "type": "audio", "data": "<base64-pcm16-or-wav>", "channels": 1 }
   ```
3. **Stop Control Message:**
   ```json
   { "type": "stop" }
   ```

### Server → Client Messages
- **Ready:** `{ "event": "ready", "meetingId": "..." }`
- **Live Transcript Segment:**
  ```json
  {
    "event": "transcript",
    "segment": {
      "id": "gnani_seg_1",
      "meetingId": "mtg-1",
      "segmentIndex": 1,
      "text": "Let's review the deployment timeline.",
      "timestamp": "2026-12-04T10:32:04.000Z",
      "elapsedMs": 0,
      "durationMs": 1850,
      "detectedLanguageCode": "en-IN",
      "speakerLabel": "Unassigned",
      "provider": "gnani"
    }
  }
  ```
- **Error:** `{ "event": "error", "message": "..." }`
- **Stopped:** `{ "event": "stopped", "meetingId": "..." }`

---

## 8. Error Handling & Security

- **Errors:** Standardized `{ "error": { "code": "...", "message": "..." } }` responses:
  - `400 VALIDATION_ERROR` (bad audio alignment/format, empty transcript/question)
  - `401 UNAUTHORIZED` (missing auth credentials)
  - `403 FORBIDDEN` (caller does not own the meeting)
  - `404 NOT_FOUND` (missing meeting or summary)
  - `502 PROVIDER_ERROR` / `INVALID_PROVIDER_JSON` / `INVALID_PROVIDER_SCHEMA`
  - `503 MISSING_PROVIDER_CREDENTIALS` (missing `GNANI_API_KEY` or `ADAPTION_API_KEY`)
  - `504 PROVIDER_TIMEOUT`
- **Logging:** `safeLogger` (`src/utils/logger.ts`) redacts API keys, `Authorization` headers, audio buffers, and transcript text.
- **CORS & Headers:** `helmet()` enabled and CORS restricted to `FRONTEND_URL`.

---

## 9. Testing Instructions

```bash
npm install
npm run typecheck
npm run build
npm test
```

> **Important:** `npm test` runs **mocked provider tests** (`tests/gnani.provider.test.ts` using a local mock WebSocket server, `tests/adaption.provider.test.ts` using mocked `fetch`, and `tests/api.routes.test.ts` using mocked providers + Supertest). Real live verification against Gnani AI and Adaption Labs requires setting valid `GNANI_API_KEY` and `ADAPTION_API_KEY` values in `.env`.
