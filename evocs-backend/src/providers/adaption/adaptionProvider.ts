import crypto from "crypto";
import { z } from "zod";
import { BackendEnvConfig, envConfig } from "../../config/env";
import {
  MeetingSummary,
  QuestionAnswerResult,
  TranscriptSegment,
} from "../../types/domain";
import {
  AnalyzeMeetingInput,
  AnswerMeetingQuestionInput,
  IMeetingIntelligenceProvider,
} from "../../types/providers";
import {
  MissingCredentialError,
  ProviderError,
  ProviderTimeoutError,
  ValidationError,
} from "../../utils/errors";
import { safeLogger } from "../../utils/logger";

const DecisionAiSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  owner: z.string().nullable().default(null),
  impact: z.enum(["High", "Medium", "Low"]).default("Medium"),
  evidenceQuote: z.string().min(1),
  timestamp: z.string().nullable().default(null),
  uncertain: z.boolean().default(false),
});

const ActionItemAiSchema = z.object({
  task: z.string().min(1),
  assignee: z.string().nullable().default(null),
  dueDate: z.string().nullable().default(null),
  priority: z.enum(["High", "Medium", "Normal"]).default("Normal"),
  evidenceQuote: z.string().min(1),
  uncertain: z.boolean().default(false),
});

const SuggestedParticipantSchema = z.object({
  name: z.string().min(1),
  evidenceQuote: z.string().min(1),
});

export const MeetingNotesAiSchema = z.object({
  overview: z.string().min(1),
  keyPoints: z.array(z.string().min(1)).default([]),
  decisions: z.array(DecisionAiSchema).default([]),
  actionItems: z.array(ActionItemAiSchema).default([]),
  suggestedParticipants: z.array(SuggestedParticipantSchema).default([]),
  uncertainOrMissingInfo: z.array(z.string().min(1)).default([]),
});

export const QuestionAnswerAiSchema = z.object({
  answer: z.string().min(1),
  groundedInTranscript: z.boolean(),
  evidenceQuotes: z.array(z.string()).default([]),
  uncertaintyNote: z.string().nullable().default(null),
});

interface AdaptionResponsesApiPayload {
  id?: string;
  status?: string;
  model?: string;
  output_text?: string;
  output?: Array<{
    type?: string;
    status?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  usage?: Record<string, unknown>;
  error?: {
    message?: string;
    code?: string;
    type?: string;
  };
}

function redactSecretStrings(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/\b(?:pt_live_|vach_|sk-)[A-Za-z0-9_-]{6,}\b/g, "[REDACTED_KEY]");
}

function summarizeResponseBodyForLog(rawBody: string, parsed?: AdaptionResponsesApiPayload): unknown {
  if (parsed && typeof parsed === "object") {
    return {
      id: parsed.id ?? null,
      status: parsed.status ?? null,
      model: parsed.model ?? null,
      hasOutputText: typeof parsed.output_text === "string" && parsed.output_text.trim().length > 0,
      outputTextLength: typeof parsed.output_text === "string" ? parsed.output_text.length : 0,
      outputTypes: Array.isArray(parsed.output)
        ? parsed.output.map((item) => item.type || "unknown")
        : [],
      usage: parsed.usage ?? null,
      error: parsed.error
        ? {
            code: parsed.error.code ?? null,
            type: parsed.error.type ?? null,
            message: parsed.error.message ? redactSecretStrings(parsed.error.message) : null,
          }
        : null,
    };
  }
  const sanitized = redactSecretStrings(rawBody).trim();
  return sanitized.length > 400 ? `${sanitized.slice(0, 400)}... [truncated]` : sanitized;
}

function extractOutputText(payload: AdaptionResponsesApiPayload): string {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  if (Array.isArray(payload.output)) {
    const parts: string[] = [];
    for (const item of payload.output) {
      if (!Array.isArray(item.content)) continue;
      for (const contentPart of item.content) {
        if (
          contentPart.type === "output_text" &&
          typeof contentPart.text === "string"
        ) {
          parts.push(contentPart.text);
        }
      }
    }
    const joined = parts.join("\n").trim();
    if (joined) return joined;
  }

  throw new ProviderError(
    "Adaption Labs",
    "Response payload did not contain output_text or message output_text content parts.",
    502,
    "INVALID_PROVIDER_RESPONSE"
  );
}

function parseJsonFromModelOutput(rawText: string): unknown {
  let cleaned = rawText.trim();
  // Strip optional markdown code fences if the model wrapped its JSON output
  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch?.[1]) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new ProviderError(
      "Adaption Labs",
      `Model returned non-JSON output: ${
        err instanceof Error ? err.message : "parse error"
      }`,
      502,
      "INVALID_PROVIDER_JSON"
    );
  }
}

function formatTranscriptForPrompt(transcripts: TranscriptSegment[]): string {
  return [...transcripts]
    .filter((seg) => typeof seg.text === "string" && seg.text.trim().length > 0)
    .sort((a, b) => a.segmentIndex - b.segmentIndex)
    .map(
      (seg) =>
        `[#${seg.segmentIndex} | ${seg.timestamp} | Speaker: ${seg.speakerLabel}] ${seg.text.trim()}`
    )
    .join("\n");
}

const NOTES_SYSTEM_INSTRUCTIONS = `You are EVOCS Meeting Intelligence.
Analyze ONLY the provided meeting transcript and return strictly valid JSON matching this schema:
{
  "overview": "concise factual summary",
  "keyPoints": ["bullet point grounded in transcript"],
  "decisions": [
    {
      "title": "decision title",
      "description": "what was decided",
      "owner": "person name or null if not stated",
      "impact": "High" | "Medium" | "Low",
      "evidenceQuote": "exact short quote from transcript",
      "timestamp": "timestamp from transcript or null",
      "uncertain": false
    }
  ],
  "actionItems": [
    {
      "task": "actionable task",
      "assignee": "person name or null if not explicitly assigned",
      "dueDate": "date string or null if not stated",
      "priority": "High" | "Medium" | "Normal",
      "evidenceQuote": "exact short quote from transcript",
      "uncertain": false
    }
  ],
  "suggestedParticipants": [
    { "name": "participant name explicitly mentioned or labeled", "evidenceQuote": "exact quote" }
  ],
  "uncertainOrMissingInfo": ["list any ambiguities, missing owners, or unclear deadlines"]
}

STRICT GROUNDING RULES:
1. NEVER invent decisions, speakers, assignees, due dates, or action items absent from the transcript.
2. If an owner, assignee, or due date is not explicitly supported by the transcript, set it to null and set "uncertain": true or explain in "uncertainOrMissingInfo".
3. Every decision, action item, and suggested participant MUST include a verbatim "evidenceQuote" from the transcript.
4. Output raw JSON only, with no prose outside the JSON object.`;

const QA_SYSTEM_INSTRUCTIONS = `You are EVOCS Meeting Q&A Assistant.
Answer the user's question using ONLY the provided meeting transcript and return strictly valid JSON matching this schema:
{
  "answer": "clear factual answer grounded in the transcript",
  "groundedInTranscript": true | false,
  "evidenceQuotes": ["verbatim supporting quotes from transcript"],
  "uncertaintyNote": "string explaining what is missing or ambiguous, or null if fully clear"
}

STRICT RULES:
1. If the transcript does not contain enough information to answer, set "groundedInTranscript": false, state clearly what is missing in "answer", and populate "uncertaintyNote".
2. NEVER guess or fabricate facts absent from the transcript.
3. Output raw JSON only.`;

export class AdaptionProvider implements IMeetingIntelligenceProvider {
  readonly providerName = "adaption";

  private readonly config: BackendEnvConfig["adaption"];
  private readonly fetchImpl: typeof fetch;

  constructor(
    adaptionConfig: BackendEnvConfig["adaption"] = envConfig.adaption,
    fetchImpl: typeof fetch = fetch
  ) {
    this.config = adaptionConfig;
    this.fetchImpl = fetchImpl;
  }

  private assertConfigured() {
    if (!this.config.apiKey) {
      throw new MissingCredentialError("Adaption Labs", "ADAPTION_API_KEY");
    }
    if (!this.config.model) {
      throw new MissingCredentialError("Adaption Labs", "ADAPTION_MODEL");
    }
    if (!this.config.apiUrl) {
      throw new MissingCredentialError("Adaption Labs", "ADAPTION_API_URL");
    }
  }

  private async callResponsesApi(
    operation: "generateStructuredNotes" | "answerQuestion",
    instructions: string,
    input: string
  ): Promise<string> {
    this.assertConfigured();

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => {
      controller.abort();
    }, this.config.timeoutMs);

    const endpoint = `${this.config.apiUrl}/responses`;
    const startedAt = Date.now();

    try {
      const response = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.model,
          instructions,
          input,
          store: false,
        }),
        signal: controller.signal,
      });

      const durationMs = Date.now() - startedAt;
      const rawBody = await response.text();
      let parsedBody: AdaptionResponsesApiPayload | undefined;
      try {
        parsedBody = JSON.parse(rawBody) as AdaptionResponsesApiPayload;
      } catch {
        parsedBody = undefined;
      }

      if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        if (parsedBody?.error?.message) {
          detail = `${detail}: ${redactSecretStrings(parsedBody.error.message)}`;
        }
        safeLogger.error("Adaption Responses API HTTP error", {
          operation,
          endpoint,
          model: this.config.model,
          httpStatus: response.status,
          durationMs,
          timeoutMs: this.config.timeoutMs,
          responseBody: summarizeResponseBodyForLog(rawBody, parsedBody),
        });
        throw new ProviderError("Adaption Labs", detail, 502);
      }

      if (!parsedBody) {
        safeLogger.error("Adaption Responses API returned non-JSON HTTP 2xx body", {
          operation,
          endpoint,
          model: this.config.model,
          httpStatus: response.status,
          durationMs,
          responseBody: summarizeResponseBodyForLog(rawBody),
        });
        throw new ProviderError(
          "Adaption Labs",
          "Response payload was not valid JSON.",
          502,
          "INVALID_PROVIDER_RESPONSE"
        );
      }

      safeLogger.info("Adaption Responses API completed", {
        operation,
        endpoint,
        model: this.config.model,
        httpStatus: response.status,
        durationMs,
        responseBody: summarizeResponseBodyForLog(rawBody, parsedBody),
      });

      if (parsedBody.status && parsedBody.status !== "completed") {
        throw new ProviderError(
          "Adaption Labs",
          `Unexpected response status: ${parsedBody.status}`,
          502
        );
      }

      return extractOutputText(parsedBody);
    } catch (err) {
      const durationMs = Date.now() - startedAt;
      if (err instanceof ProviderError || err instanceof MissingCredentialError) {
        throw err;
      }
      if (err instanceof Error && err.name === "AbortError") {
        safeLogger.error("Adaption Responses API request timed out", {
          operation,
          endpoint,
          model: this.config.model,
          timeoutMs: this.config.timeoutMs,
          durationMs,
        });
        throw new ProviderTimeoutError("Adaption Labs", this.config.timeoutMs);
      }
      safeLogger.error("Adaption Responses API request failed", {
        operation,
        endpoint,
        model: this.config.model,
        durationMs,
        error: err instanceof Error ? redactSecretStrings(err.message) : "Network request failed",
      });
      throw new ProviderError(
        "Adaption Labs",
        err instanceof Error ? err.message : "Network request failed"
      );
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  async generateStructuredNotes(
    input: AnalyzeMeetingInput
  ): Promise<MeetingSummary> {
    const formattedTranscript = formatTranscriptForPrompt(input.transcripts);
    if (!formattedTranscript) {
      throw new ValidationError(
        "Cannot generate meeting notes from an empty transcript."
      );
    }

    const prompt = `Meeting Title: ${input.title}\n\nTranscript:\n${formattedTranscript}`;

    safeLogger.info("Sending transcript to Adaption Responses API", {
      meetingId: input.meetingId,
      model: this.config.model,
      segmentCount: input.transcripts.length,
      combinedCharLength: formattedTranscript.length,
      timeoutMs: this.config.timeoutMs,
    });

    const rawText = await this.callResponsesApi(
      "generateStructuredNotes",
      NOTES_SYSTEM_INSTRUCTIONS,
      prompt
    );
    const parsedJson = parseJsonFromModelOutput(rawText);
    const validated = MeetingNotesAiSchema.safeParse(parsedJson);

    if (!validated.success) {
      throw new ProviderError(
        "Adaption Labs",
        `AI output failed schema validation: ${validated.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`,
        502,
        "INVALID_PROVIDER_SCHEMA"
      );
    }

    const data = validated.data;

    return {
      meetingId: input.meetingId,
      overview: data.overview,
      keyPoints: data.keyPoints,
      decisions: data.decisions.map((d, idx) => ({
        id: `dec-${crypto.randomUUID().slice(0, 8)}-${idx + 1}`,
        title: d.title,
        description: d.description,
        owner: d.owner,
        impact: d.impact,
        evidenceQuote: d.evidenceQuote,
        timestamp: d.timestamp,
        uncertain: d.uncertain,
      })),
      actionItems: data.actionItems.map((a, idx) => ({
        id: `act-${crypto.randomUUID().slice(0, 8)}-${idx + 1}`,
        task: a.task,
        assignee: a.assignee,
        dueDate: a.dueDate,
        priority: a.priority,
        completed: false,
        evidenceQuote: a.evidenceQuote,
        uncertain: a.uncertain,
      })),
      suggestedParticipants: data.suggestedParticipants,
      uncertainOrMissingInfo: data.uncertainOrMissingInfo,
      model: this.config.model,
      generatedAt: new Date().toISOString(),
    };
  }

  async answerQuestion(
    input: AnswerMeetingQuestionInput
  ): Promise<QuestionAnswerResult> {
    if (!input.question.trim()) {
      throw new ValidationError("Question must not be empty.");
    }
    if (input.transcripts.length === 0) {
      throw new ValidationError(
        "Cannot answer questions before any transcript segments exist."
      );
    }

    const formattedTranscript = formatTranscriptForPrompt(input.transcripts);
    const prompt = `Meeting Title: ${input.title}\nQuestion: ${input.question.trim()}\n\nTranscript:\n${formattedTranscript}`;

    const rawText = await this.callResponsesApi(
      "answerQuestion",
      QA_SYSTEM_INSTRUCTIONS,
      prompt
    );
    const parsedJson = parseJsonFromModelOutput(rawText);
    const validated = QuestionAnswerAiSchema.safeParse(parsedJson);

    if (!validated.success) {
      throw new ProviderError(
        "Adaption Labs",
        `Q&A output failed schema validation: ${validated.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`,
        502,
        "INVALID_PROVIDER_SCHEMA"
      );
    }

    return {
      meetingId: input.meetingId,
      question: input.question.trim(),
      answer: validated.data.answer,
      groundedInTranscript: validated.data.groundedInTranscript,
      evidenceQuotes: validated.data.evidenceQuotes,
      uncertaintyNote: validated.data.uncertaintyNote,
      model: this.config.model,
      answeredAt: new Date().toISOString(),
    };
  }
}
