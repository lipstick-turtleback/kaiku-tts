import type { FileOptions, SpeechFile } from "./files.js";
import type { Language, VoiceName } from "./languages.js";

export * from "./languages.js";

export interface LoadOptions extends FileOptions {
  language: Language;
  /**
   * Where to make the sound. By default "auto": on the graphics chip where
   * WebGPU works, and otherwise on the processor.
   */
  device?: "cpu" | "webgpu" | "auto";
  /** Called while the files are downloaded, with numbers of bytes. */
  onProgress?: (progress: { loaded: number; total: number }) => void;
  /** Stops the download. The next one goes on from there. */
  signal?: AbortSignal;
  /** Gets a file in another way. Nothing is downloaded or kept then. */
  file?: (
    file: SpeechFile,
  ) => Uint8Array<ArrayBuffer> | Promise<Uint8Array<ArrayBuffer>>;
}

export interface SpeechOptions {
  /** The first voice of the language by default. */
  voice?: VoiceName;
  /** How much one reading differs from another, 0.3 by default. */
  temperature?: number;
  /** Another number gives another reading. The same always sounds the same. */
  seed?: number | bigint;
  signal?: AbortSignal;
}

/** A text being read aloud. */
export interface Reading {
  /** Resolves when it has been heard or stopped. Rejects if it failed. */
  finished: Promise<void>;
  stop(): void;
  player: Player;
}

export declare class Speech {
  private constructor();
  static load(options: LoadOptions): Promise<Speech>;

  readonly language: Language;
  readonly voices: VoiceName[];
  /** Samples a second: 24,000. */
  readonly sampleRate: number;
  readonly device: "cpu" | "webgpu";
  readonly threads: number;

  /** Reads a text aloud. Call it right when a button is pressed. */
  say(text: string, options?: SpeechOptions): Reading;
  /** Stops what is being read aloud. */
  stop(): void;
  /** The sound in pieces while it is being made, from -1 to 1. */
  stream(text: string, options?: SpeechOptions): AsyncIterable<Float32Array>;
  /** The whole sound as a WAV file. */
  wav(
    text: string,
    options?: SpeechOptions & {
      /** Whether to shorten the silence around it. True by default. */
      trim?: boolean;
    },
  ): Promise<Blob>;
  /** Frees the memory. */
  dispose(): void;
}

/** Plays pieces of sound one after another. Make it when a button is pressed. */
export declare class Player {
  constructor();
  readonly context: AudioContext;
  push(pcm: Float32Array, sampleRate: number): void;
  /** Seconds heard so far. */
  readonly heard: number;
  /** Seconds still to be heard. */
  readonly left: number;
  /** Silences because a piece came too late, and their length. */
  readonly gaps: number;
  readonly gapSeconds: number;
  /** Resolves when everything has been heard, and ends it. */
  finish(): Promise<void>;
  stop(): void;
}

/** Gives a sound the same short pause before and after the speech. */
export declare function trimSilence(
  pcm: Float32Array,
  sampleRate: number,
): Float32Array;
export declare function encodeWav(pcm: Float32Array, sampleRate: number): Blob;
export declare function concatPcm(pieces: Float32Array[]): Float32Array;
