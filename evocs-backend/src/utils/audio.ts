import { ValidationError } from "./errors";

export type SupportedSampleRate = 8000 | 16000 | 44100 | 48000;

export interface AudioFormatMetadata {
  container: "pcm16" | "wav";
  sampleRate: SupportedSampleRate;
  channels: number;
  bitsPerSample: number;
}

const ALLOWED_SAMPLE_RATES = new Set<number>([8000, 16000, 44100, 48000]);

/**
 * Parses and validates an audio buffer for Gnani v3 WebSocket streaming.
 * Gnani /stt/v3/stream requires raw PCM signed 16-bit little-endian (linear16),
 * 1 channel (mono), matching x-sample-rate (8000, 16000, 44100, or 48000 Hz).
 *
 * - If input has a RIFF/WAVE header, validates PCM16, strips the header,
 *   and downmixes stereo to mono if channels === 2.
 * - If input is raw PCM16, validates even byte length and channel count.
 */
export function preparePcm16MonoForGnani(
  input: Buffer,
  expectedSampleRate: SupportedSampleRate = 16000,
  declaredChannels = 1
): { pcm: Buffer; sampleRate: SupportedSampleRate; channels: 1 } {
  if (!Buffer.isBuffer(input) || input.byteLength === 0) {
    throw new ValidationError("Audio chunk must be a non-empty binary Buffer.");
  }

  let pcmData = input;
  let sampleRate: number = expectedSampleRate;
  let channels = declaredChannels;

  // Detect RIFF/WAVE header
  if (
    input.byteLength >= 44 &&
    input.toString("ascii", 0, 4) === "RIFF" &&
    input.toString("ascii", 8, 12) === "WAVE"
  ) {
    const audioFormat = input.readUInt16LE(20); // 1 = PCM linear16
    channels = input.readUInt16LE(22);
    sampleRate = input.readUInt32LE(24);
    const bitsPerSample = input.readUInt16LE(34);

    if (audioFormat !== 1) {
      throw new ValidationError(
        `Unsupported WAV audioFormat=${audioFormat}. Gnani streaming requires uncompressed PCM (format=1).`
      );
    }
    if (bitsPerSample !== 16) {
      throw new ValidationError(
        `Unsupported WAV bit depth ${bitsPerSample}-bit. Gnani streaming requires 16-bit PCM.`
      );
    }
    if (!ALLOWED_SAMPLE_RATES.has(sampleRate)) {
      throw new ValidationError(
        `Unsupported sample rate ${sampleRate}Hz. Gnani accepts 8000, 16000, 44100, or 48000 Hz.`
      );
    }

    // Locate 'data' subchunk safely (handles WAV headers with extra chunks like LIST)
    let offset = 12;
    let dataStart = -1;
    let dataSize = 0;
    while (offset + 8 <= input.byteLength) {
      const chunkId = input.toString("ascii", offset, offset + 4);
      const chunkSize = input.readUInt32LE(offset + 4);
      if (chunkId === "data") {
        dataStart = offset + 8;
        dataSize = Math.min(chunkSize, input.byteLength - dataStart);
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    if (dataStart < 0 || dataSize <= 0) {
      throw new ValidationError("Invalid WAV container: missing data chunk.");
    }

    pcmData = input.subarray(dataStart, dataStart + dataSize);
  }

  if (channels !== 1 && channels !== 2) {
    throw new ValidationError(
      `Unsupported channel count ${channels}. Only mono (1) or stereo (2) PCM16 is supported.`
    );
  }

  const bytesPerFrame = 2 * channels;
  if (pcmData.byteLength % bytesPerFrame !== 0) {
    throw new ValidationError(
      `Invalid PCM16 byte alignment (${pcmData.byteLength} bytes for ${channels} channel(s)).`
    );
  }

  // Downmix stereo PCM16 -> mono PCM16
  if (channels === 2) {
    const sampleCount = pcmData.byteLength / 4;
    const mono = Buffer.allocUnsafe(sampleCount * 2);
    for (let i = 0; i < sampleCount; i++) {
      const left = pcmData.readInt16LE(i * 4);
      const right = pcmData.readInt16LE(i * 4 + 2);
      const avg = Math.round((left + right) / 2);
      mono.writeInt16LE(Math.max(-32768, Math.min(32767, avg)), i * 2);
    }
    pcmData = mono;
  }

  return {
    pcm: pcmData,
    sampleRate: sampleRate as SupportedSampleRate,
    channels: 1,
  };
}

/**
 * Splits a PCM16 buffer into steady streaming frames (default 1024 bytes per Gnani v3 docs).
 */
export function chunkPcmBuffer(pcm: Buffer, chunkSizeBytes = 1024): Buffer[] {
  if (chunkSizeBytes <= 0 || chunkSizeBytes % 2 !== 0) {
    throw new ValidationError("Chunk size must be a positive even integer.");
  }
  const chunks: Buffer[] = [];
  for (let offset = 0; offset < pcm.byteLength; offset += chunkSizeBytes) {
    chunks.push(pcm.subarray(offset, Math.min(offset + chunkSizeBytes, pcm.byteLength)));
  }
  return chunks;
}
