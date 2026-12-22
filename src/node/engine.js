// Speech without a browser: the same engine and models, on Node threads.
import { Worker } from "node:worker_threads";
import { checkVoice, languageOf } from "../languages.js";

export { isLanguage, languageOf, languages, voicesOf } from "../languages.js";
export { trimSilence } from "../trim.js";

export const sampleRate = 24000;
// The same as in a page, so the same text gives the same sound.
const defaults = { temperature: 0.3, seed: 4242424242424242n };

export class Engine {
  #models;
  #atOnce;
  #pools = new Map(); // Language → { idle, count, waiting }.

  // Each thread holds its own copy of a model, about 300 MB. Threads start
  // when first needed.
  constructor({ models = "models", atOnce = 2 } = {}) {
    this.#models = models;
    this.#atOnce = atOnce;
  }

  #pool(lang) {
    if (!this.#pools.has(lang))
      this.#pools.set(lang, { idle: [], count: 0, waiting: [] });
    return this.#pools.get(lang);
  }
  #start(lang) {
    const stop = new Int32Array(new SharedArrayBuffer(4));
    const worker = new Worker(new URL("worker.js", import.meta.url), {
      workerData: { models: this.#models, lang, stop },
    });
    this.#pool(lang).count++;
    return { worker, stop };
  }
  async #take(lang, signal) {
    signal?.throwIfAborted();
    const pool = this.#pool(lang);
    if (pool.idle.length) return pool.idle.pop();
    if (pool.count < this.#atOnce) return this.#start(lang);
    const { promise, resolve, reject } = Promise.withResolvers();
    const give = (thread) => {
      signal?.removeEventListener("abort", leave);
      resolve(thread);
    };
    const leave = () => {
      pool.waiting.splice(pool.waiting.indexOf(give), 1);
      reject(signal.reason);
    };
    signal?.addEventListener("abort", leave, { once: true });
    pool.waiting.push(give);
    return promise;
  }
  // A thread that failed may be broken, so the next text gets a new one.
  #giveBack(lang, thread, failed) {
    const pool = this.#pool(lang);
    if (failed) {
      pool.count--;
      thread.worker.terminate();
      if (pool.waiting.length) pool.waiting.shift()(this.#start(lang));
    } else if (pool.waiting.length) pool.waiting.shift()(thread);
    else {
      thread.worker.unref(); // An idle thread doesn't keep the program open.
      pool.idle.push(thread);
    }
  }

  // Yields the sound in 80 ms pieces while it is being made.
  async *stream(text, { voice, signal, ...options }) {
    checkVoice(voice);
    const lang = languageOf(voice);
    const thread = await this.#take(lang, signal);
    const { worker, stop } = thread;
    const pieces = [];
    let ended = false;
    let failure = null;
    let next = Promise.withResolvers();
    const finished = Promise.withResolvers();
    const end = (error) => {
      if (error) failure = Error(`Could not speak: ${error}`);
      ended = true;
      next.resolve();
      finished.resolve();
    };
    const onMessage = ({ pcm, error }) => {
      if (!pcm) return end(error);
      pieces.push(pcm);
      next.resolve();
    };
    const onError = (err) => end(err.message);
    const onExit = () => end("the speech thread stopped");
    const halt = () => {
      Atomics.store(stop, 0, 1);
      next.resolve();
    };
    worker.on("message", onMessage).on("error", onError).on("exit", onExit);
    worker.ref();
    signal?.addEventListener("abort", halt, { once: true });
    Atomics.store(stop, 0, 0);
    worker.postMessage({ text, voice, ...defaults, ...options });
    try {
      for (;;) {
        signal?.throwIfAborted();
        if (pieces.length) yield pieces.shift();
        else if (ended) break;
        else {
          await next.promise;
          next = Promise.withResolvers();
        }
      }
      if (failure) throw failure;
    } finally {
      halt();
      await finished.promise;
      signal?.removeEventListener("abort", halt);
      worker.off("message", onMessage).off("error", onError);
      worker.off("exit", onExit);
      this.#giveBack(lang, thread, failure);
    }
  }

  async speak(text, options) {
    const pieces = await Array.fromAsync(this.stream(text, options));
    const pcm = new Float32Array(pieces.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const piece of pieces) {
      pcm.set(piece, at);
      at += piece.length;
    }
    return pcm;
  }

  async close() {
    const idle = [...this.#pools.values()].flatMap((pool) => pool.idle);
    this.#pools.clear();
    await Promise.all(idle.map(({ worker }) => worker.terminate()));
  }
}
