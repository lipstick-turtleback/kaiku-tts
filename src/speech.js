// One language, ready to speak in the browser. The engine itself is phonon-tts
// by Gradium, which runs in a worker: the page never freezes.
import { concatPcm, encodeWav, PhononTTS } from "phonon-tts";
import { download, filesFor, kept, namesIn, openStore, read } from "./files.js";
import { checkLanguage, checkVoice, voicesOf } from "./languages.js";
import { Player } from "./player.js";
import { trimSilence } from "./trim.js";

// Downloads what is missing, and returns how to read a file. This happens in
// the page and not in a worker: Safari forgets what a worker kept.
async function getAll(files, { onProgress, signal }) {
  const store = await openStore();
  const here = await namesIn(store);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  let loaded = files.reduce((sum, file) => sum + kept(here, file), 0);
  onProgress?.({ loaded, total });
  for (const file of files)
    await download(store, file, {
      signal,
      onBytes: (bytes) => {
        loaded += bytes;
        onProgress?.({ loaded, total });
      },
    });
  return (file) => read(store, file);
}

export class Speech {
  #tts;
  #playing = null;

  static async load(options = {}) {
    const { language, models, threads, onProgress, signal } = options;
    // The graphics chip where there is one that works, or else the processor.
    const { device = "auto" } = options;
    checkLanguage(language);
    const files = filesFor(language, { models, threads });
    const get = options.file ?? (await getAll(files, { onProgress, signal }));
    const urls = {}; // Addresses inside this page, only while it loads.
    try {
      for (const file of files) {
        // The browser starts the engine faster when it knows what it is.
        const type = file.name.endsWith(".wasm") ? "application/wasm" : "";
        const blob = new Blob([await get(file)], { type });
        urls[file.name] = URL.createObjectURL(blob);
      }
      signal?.throwIfAborted();
      const names = voicesOf(language);
      const single = urls["engine/single.wasm"];
      const several = urls["engine/threads.wasm"];
      const speech = new Speech();
      speech.language = language;
      speech.voices = names;
      speech.#tts = await PhononTTS.load({
        lang: language,
        device,
        threads: several ? threads : 1,
        cache: false,
        model: {
          weights: { q8: urls[`${language}/model.q8.gguf`] },
          config: urls[`${language}/config.json`],
          tokenizer: urls[`${language}/tokenizer.json`],
          voices: Object.fromEntries(
            names.map((name) => [name, urls[`voices/${name}.safetensors`]]),
          ),
        },
        voices: names,
        // It asks for the one that fits the browser, and so did filesFor.
        wasmUrl: single,
        simdWasmUrl: single,
        threadsWasmUrl: several,
        threadsSimdWasmUrl: several,
      });
      return speech;
    } finally {
      for (const url of Object.values(urls)) URL.revokeObjectURL(url);
    }
  }

  get sampleRate() {
    return this.#tts.sampleRate;
  }
  get device() {
    return this.#tts.device;
  }
  get threads() {
    return this.#tts.threads;
  }

  // The sound in pieces, while it is being made.
  stream(text, { voice = this.voices[0], ...options } = {}) {
    checkVoice(voice, this.language);
    return this.#tts.stream(text, { voice, ...options });
  }

  // Reads it aloud, instead of what was being read before.
  say(text, options = {}) {
    this.stop();
    const player = new Player();
    const abort = new AbortController();
    const signals = [abort.signal, options.signal].filter(Boolean);
    const signal = AbortSignal.any(signals);
    const stop = () => {
      abort.abort();
      player.stop();
    };
    signal.addEventListener("abort", () => player.stop(), { once: true });
    const play = async () => {
      try {
        for await (const pcm of this.stream(text, { ...options, signal }))
          player.push(pcm, this.sampleRate);
        await player.finish();
      } finally {
        player.stop();
        if (this.#playing === reading) this.#playing = null;
      }
    };
    const reading = { stop, player };
    this.#playing = reading;
    reading.finished = play();
    return reading;
  }
  stop() {
    this.#playing?.stop();
    this.#playing = null;
  }

  // The whole sound as a file, with the same short pause before and after.
  async wav(text, { trim = true, ...options } = {}) {
    const pieces = [];
    for await (const pcm of this.stream(text, options)) pieces.push(pcm);
    options.signal?.throwIfAborted();
    const pcm = concatPcm(pieces);
    return encodeWav(
      trim ? trimSilence(pcm, this.sampleRate) : pcm,
      this.sampleRate,
    );
  }

  // Frees the memory.
  dispose() {
    this.stop();
    this.#tts.dispose();
  }
}
