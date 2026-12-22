import type { VoiceName } from "../languages.js";

export { trimSilence } from "../index.js";
export * from "../languages.js";

/** Samples a second. */
export declare const sampleRate: 24000;

export interface NodeSpeechOptions {
  /** It also decides the language. */
  voice: VoiceName;
  temperature?: number;
  seed?: bigint;
  signal?: AbortSignal;
}

/** Speaks in Node, on threads that start when they are first needed. */
export declare class Engine {
  constructor(options?: {
    /** The folder with the models, "models" by default. */
    models?: string;
    /** The most texts of one language at the same time, 2 by default. */
    atOnce?: number;
  });
  /** The sound in pieces while it is being made, from -1 to 1. */
  stream(
    text: string,
    options: NodeSpeechOptions,
  ): AsyncGenerator<Float32Array, void>;
  /** The whole sound. */
  speak(text: string, options: NodeSpeechOptions): Promise<Float32Array>;
  /** Ends the threads that have nothing to do. */
  close(): Promise<void>;
}
