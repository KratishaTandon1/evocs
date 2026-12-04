import {
  MeetingSummary,
  QuestionAnswerResult,
  Speaker,
  TranscriptSegment,
} from "./domain";
import { SupportedSampleRate } from "../utils/audio";

export interface SttStreamConfig {
  meetingId: string;
  languageCode: string;
  sampleRate: SupportedSampleRate;
  model?: string;
  format?: "verbatim" | "transcribe" | "codemix" | "transliterate";
  idleTimeoutSec?: number;
  requestId?: string;
}

export interface SttStreamCallbacks {
  onConnected?: (meta: Record<string, unknown>) => void;
  onProcessing?: (meta: Record<string, unknown>) => void;
  onTranscript: (segment: TranscriptSegment) => void;
  onError: (error: Error) => void;
  onClose?: (code: number, reason: string) => void;
}

export interface SttStreamSession {
  readonly sessionId: string;
  readonly isOpen: boolean;
  sendAudio(chunk: Buffer, channels?: 1 | 2): void;
  close(): Promise<void>;
}

/**
 * Replaceable Speech-to-Text provider contract.
 * Keeps Gnani AI decoupled from application services.
 */
export interface ISpeechToTextProvider {
  readonly providerName: string;
  readonly supportsSpeakerDiarization: boolean;
  startStream(
    config: SttStreamConfig,
    callbacks: SttStreamCallbacks
  ): Promise<SttStreamSession>;
}

/**
 * Separate speaker identification capability interface.
 * Gnani /stt/v3/stream does not expose speaker diarization in its stream event,
 * so diarization remains cleanly isolated here.
 */
export interface ISpeakerDiarizationProvider {
  readonly providerName: string;
  assignSpeakers(
    segments: TranscriptSegment[],
    audioBuffer?: Buffer
  ): Promise<{ segments: TranscriptSegment[]; speakers: Speaker[] }>;
}

export interface AnalyzeMeetingInput {
  meetingId: string;
  title: string;
  transcripts: TranscriptSegment[];
}

export interface AnswerMeetingQuestionInput {
  meetingId: string;
  title: string;
  question: string;
  transcripts: TranscriptSegment[];
}

/**
 * Replaceable AI Meeting Intelligence provider contract.
 * Keeps Adaption Labs Responses API decoupled from application services.
 */
export interface IMeetingIntelligenceProvider {
  readonly providerName: string;
  generateStructuredNotes(input: AnalyzeMeetingInput): Promise<MeetingSummary>;
  answerQuestion(input: AnswerMeetingQuestionInput): Promise<QuestionAnswerResult>;
}
