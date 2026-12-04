import { describe, expect, it } from "vitest";
import { AdaptionProvider } from "../src/providers/adaption/adaptionProvider";
import { TranscriptSegment } from "../src/types/domain";
import {
  MissingCredentialError,
  ProviderError,
  ProviderTimeoutError,
} from "../src/utils/errors";

const SAMPLE_TRANSCRIPT: TranscriptSegment[] = [
  {
    id: "seg-1",
    meetingId: "mtg-1",
    segmentIndex: 1,
    text: "Let's freeze the release candidate on Tuesday so QA has 48 hours.",
    timestamp: "2026-12-04T10:32:04.000Z",
    elapsedMs: 0,
    speakerLabel: "Speaker 1",
    provider: "gnani",
  },
  {
    id: "seg-2",
    meetingId: "mtg-1",
    segmentIndex: 2,
    text: "Marcus will run browser tab capture tests before Thursday.",
    timestamp: "2026-12-04T10:32:12.000Z",
    elapsedMs: 8000,
    speakerLabel: "Speaker 2",
    provider: "gnani",
  },
];

describe("AdaptionProvider (Mocked Responses API Fetch)", () => {
  it("throws MissingCredentialError when ADAPTION_API_KEY is missing", async () => {
    const provider = new AdaptionProvider({
      apiKey: "",
      apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
      model: "qwen3.5-397b",
      timeoutMs: 5000,
    });

    await expect(
      provider.generateStructuredNotes({
        meetingId: "mtg-1",
        title: "Sync",
        transcripts: SAMPLE_TRANSCRIPT,
      })
    ).rejects.toBeInstanceOf(MissingCredentialError);
  });

  it("calls POST /api/v1/responses with Bearer auth & model and validates structured notes", async () => {
    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> = {};

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers || {}) as Record<string, string>;
      capturedBody = JSON.parse(String(init?.body || "{}"));

      return new Response(
        JSON.stringify({
          id: "resp_123",
          status: "completed",
          output_text: JSON.stringify({
            overview:
              "Team agreed on a Tuesday release freeze and browser tab capture testing.",
            keyPoints: ["48-hour QA regression window before release."],
            decisions: [
              {
                title: "Tuesday Release Freeze",
                description: "Freeze RC on Tuesday for 48-hour QA window.",
                owner: null,
                impact: "High",
                evidenceQuote:
                  "Let's freeze the release candidate on Tuesday so QA has 48 hours.",
                timestamp: "2026-12-04T10:32:04.000Z",
                uncertain: true,
              },
            ],
            actionItems: [
              {
                task: "Run browser tab capture tests",
                assignee: "Marcus",
                dueDate: "Thursday",
                priority: "High",
                evidenceQuote:
                  "Marcus will run browser tab capture tests before Thursday.",
                uncertain: false,
              },
            ],
            suggestedParticipants: [
              {
                name: "Marcus",
                evidenceQuote:
                  "Marcus will run browser tab capture tests before Thursday.",
              },
            ],
            uncertainOrMissingInfo: [
              "Decision owner for Tuesday freeze was not explicitly named.",
            ],
          }),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const provider = new AdaptionProvider(
      {
        apiKey: "pt_live_test_key",
        apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
        model: "qwen3.5-397b",
        timeoutMs: 5000,
      },
      mockFetch
    );

    const summary = await provider.generateStructuredNotes({
      meetingId: "mtg-1",
      title: "Release Sync",
      transcripts: SAMPLE_TRANSCRIPT,
    });

    expect(capturedUrl).toBe(
      "https://api.prod.adaptionlabs.ai/api/v1/responses"
    );
    expect(capturedHeaders["Authorization"]).toBe("Bearer pt_live_test_key");
    expect(capturedBody.model).toBe("qwen3.5-397b");
    expect(capturedBody.store).toBe(false);

    expect(summary.overview).toContain("Tuesday release freeze");
    expect(summary.decisions).toHaveLength(1);
    expect(summary.decisions[0].owner).toBeNull();
    expect(summary.decisions[0].uncertain).toBe(true);
    expect(summary.actionItems).toHaveLength(1);
    expect(summary.actionItems[0].assignee).toBe("Marcus");
    expect(summary.suggestedParticipants[0].name).toBe("Marcus");
    expect(summary.uncertainOrMissingInfo).toHaveLength(1);
  });

  it("answers meeting questions grounded in transcript and flags missing evidence", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          id: "resp_qa_1",
          status: "completed",
          output: [
            {
              type: "message",
              content: [
                {
                  type: "output_text",
                  text: JSON.stringify({
                    answer:
                      "The transcript does not state the production deployment budget.",
                    groundedInTranscript: false,
                    evidenceQuotes: [],
                    uncertaintyNote: "No budget figure was discussed.",
                  }),
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const provider = new AdaptionProvider(
      {
        apiKey: "pt_live_test_key",
        apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
        model: "qwen3.5-397b",
        timeoutMs: 5000,
      },
      mockFetch
    );

    const result = await provider.answerQuestion({
      meetingId: "mtg-1",
      title: "Release Sync",
      question: "What is our deployment budget?",
      transcripts: SAMPLE_TRANSCRIPT,
    });

    expect(result.groundedInTranscript).toBe(false);
    expect(result.uncertaintyNote).toBe("No budget figure was discussed.");
  });

  it("rejects invalid non-JSON or schema-violating provider responses", async () => {
    const nonJsonFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          status: "completed",
          output_text: "Not valid JSON at all",
        }),
        { status: 200 }
      );

    const provider1 = new AdaptionProvider(
      {
        apiKey: "pt_live_test_key",
        apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
        model: "qwen3.5-397b",
        timeoutMs: 5000,
      },
      nonJsonFetch
    );

    await expect(
      provider1.generateStructuredNotes({
        meetingId: "mtg-1",
        title: "Release Sync",
        transcripts: SAMPLE_TRANSCRIPT,
      })
    ).rejects.toBeInstanceOf(ProviderError);

    const badSchemaFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          status: "completed",
          output_text: JSON.stringify({ keyPoints: ["missing overview"] }),
        }),
        { status: 200 }
      );

    const provider2 = new AdaptionProvider(
      {
        apiKey: "pt_live_test_key",
        apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
        model: "qwen3.5-397b",
        timeoutMs: 5000,
      },
      badSchemaFetch
    );

    await expect(
      provider2.generateStructuredNotes({
        meetingId: "mtg-1",
        title: "Release Sync",
        transcripts: SAMPLE_TRANSCRIPT,
      })
    ).rejects.toBeInstanceOf(ProviderError);
  });

  it("throws ProviderTimeoutError when the Adaption API exceeds timeoutMs", async () => {
    const slowFetch: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      });

    const provider = new AdaptionProvider(
      {
        apiKey: "pt_live_test_key",
        apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
        model: "qwen3.5-397b",
        timeoutMs: 50,
      },
      slowFetch
    );

    await expect(
      provider.generateStructuredNotes({
        meetingId: "mtg-1",
        title: "Release Sync",
        transcripts: SAMPLE_TRANSCRIPT,
      })
    ).rejects.toBeInstanceOf(ProviderTimeoutError);
  });

  it("combines 5 transcript segments in segmentIndex order in the prompt input", async () => {
    let capturedInput = "";
    const mockFetch: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body || "{}")) as { input?: string };
      capturedInput = body.input || "";
      return new Response(
        JSON.stringify({
          id: "resp_5seg",
          status: "completed",
          output_text: JSON.stringify({
            overview: "Five segment summary.",
            keyPoints: ["Point 1"],
            decisions: [],
            actionItems: [],
            suggestedParticipants: [],
            uncertainOrMissingInfo: [],
          }),
        }),
        { status: 200 }
      );
    };

    const fiveSegments: TranscriptSegment[] = [5, 1, 3, 2, 4].map((idx) => ({
      id: `seg-${idx}`,
      meetingId: "mtg-5",
      segmentIndex: idx,
      text: `Segment number ${idx}`,
      timestamp: `2026-12-04T10:00:0${idx}.000Z`,
      elapsedMs: idx * 1000,
      speakerLabel: "Unassigned",
      provider: "gnani",
    }));

    const provider = new AdaptionProvider(
      {
        apiKey: "pt_live_test_key",
        apiUrl: "https://api.prod.adaptionlabs.ai/api/v1",
        model: "qwen3.5-397b",
        timeoutMs: 90000,
      },
      mockFetch
    );

    const summary = await provider.generateStructuredNotes({
      meetingId: "mtg-5",
      title: "Five Segment Sync",
      transcripts: fiveSegments,
    });

    expect(summary.overview).toBe("Five segment summary.");
    const lines = capturedInput.split("\n").filter((l) => l.startsWith("[#"));
    expect(lines).toHaveLength(5);
    expect(lines[0]).toContain("[#1 |");
    expect(lines[4]).toContain("[#5 |");
  });
});
