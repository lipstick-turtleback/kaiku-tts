import type { Language } from "./languages.js";

export interface SpeechFile {
  /** For example "fi/model.q8.gguf" or "voices/Aino.safetensors". */
  name: string;
  url: string;
  /** In bytes. */
  size: number;
  /** The SHA-256 of each piece of 8 MB. */
  pieces: string[];
}

export interface FileOptions {
  /** Where the page has the models, "models/" by default. */
  models?: string | URL;
  /** With 1, the engine for several threads is left out. */
  threads?: number;
}

/** What this browser needs for a language: the engine, the model and voices. */
export declare function filesFor(
  language: Language,
  options?: FileOptions,
): SpeechFile[];

/** The bytes in each piece of a file. */
export declare const pieceSize: number;

/** Opens a place in the browser's Cache Storage, "kaiku-tts" by default. */
export declare function openStore(name?: string): Promise<Cache>;

/** The names of all pieces that are here, for `kept`. */
export declare function namesIn(store: Cache): Promise<Set<string>>;

/** How many bytes of a file are here. */
export declare function kept(names: Set<string>, file: SpeechFile): number;

/**
 * Downloads what is missing of a file, and checks it. Fails with an error named
 * ServerError, DamagedError or NetworkError, or as `fetch` does.
 */
export declare function download(
  store: Cache,
  file: SpeechFile,
  options?: {
    /** Another address to get it from. */
    url?: string | URL;
    signal?: AbortSignal;
    /** Gets the bytes that arrived; less than 0 for a damaged piece. */
    onBytes?: (bytes: number) => void;
  },
): Promise<void>;

export declare function read(
  store: Cache,
  file: SpeechFile,
): Promise<Uint8Array>;

/** Deletes everything that doesn't belong to `files`. */
export declare function tidy(store: Cache, files: SpeechFile[]): Promise<void>;
