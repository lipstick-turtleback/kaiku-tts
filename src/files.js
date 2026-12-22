// The files that a language needs, and how to keep them on the device. A page
// can use this without the engine: to show how much there is to download, say.
import catalog from "./catalog.js";
import { checkLanguage } from "./languages.js";
import { hasRelaxedSimd } from "./simd.js";

export * from "./store.js";

// Written out one by one, so that bundlers find them.
const engines = {
  relaxed: {
    single: new URL("phonon-tts/wasm/phonon_tts_bg.wasm", import.meta.url),
    threads: new URL(
      "phonon-tts/wasm-threads/phonon_tts_bg.wasm",
      import.meta.url,
    ),
  },
  plain: {
    single: new URL("phonon-tts/wasm/phonon_tts_simd_bg.wasm", import.meta.url),
    threads: new URL(
      "phonon-tts/wasm-threads/phonon_tts_simd_bg.wasm",
      import.meta.url,
    ),
  },
};

// `models` is where the page has the models. Everything is checked against the
// catalog, wherever it comes from.
export function filesFor(language, { models = "models/", threads } = {}) {
  checkLanguage(language);
  const build = hasRelaxedSimd() ? "relaxed" : "plain";
  // Several threads only work on pages that are kept apart from others. The
  // engine for one is there too, for when they don't start.
  const kinds =
    threads === 1 || !globalThis.crossOriginIsolated
      ? ["single"]
      : ["single", "threads"];
  const folder = new URL(
    String(models).replace(/\/?$/u, "/"),
    globalThis.document?.baseURI ?? globalThis.location?.href,
  );
  return [
    ...kinds.map((kind) => ({
      ...catalog.engines[build][kind],
      name: `engine/${kind}.wasm`,
      url: engines[build][kind].href,
    })),
    ...catalog.languages[language].map((file) => ({
      ...file,
      url: new URL(file.name, folder).href,
    })),
  ];
}
