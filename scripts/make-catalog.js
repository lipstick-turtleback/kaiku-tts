// Writes src/catalog.js: the files for each language, with the SHA-256 of every
// piece. Run it after changing phonon-tts or the models: npm run catalog
import { createHash } from "node:crypto";
import { createReadStream, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { languages, voicesOf } from "../src/languages.js";
import { pieceSize } from "../src/store.js";

const project = join(import.meta.dirname, "..");

async function describe(name, path) {
  const file = join(project, path);
  const pieces = [];
  const stream = createReadStream(file, { highWaterMark: pieceSize });
  for await (const piece of stream)
    pieces.push(createHash("sha256").update(piece).digest("hex"));
  return { name, size: statSync(file).size, pieces };
}
const engine = (path) => describe(path, `node_modules/phonon-tts/${path}`);
const model = (name) => describe(name, `models/${name}`);

const catalog = {
  engines: {
    relaxed: {
      single: await engine("wasm/phonon_tts_bg.wasm"),
      threads: await engine("wasm-threads/phonon_tts_bg.wasm"),
    },
    plain: {
      single: await engine("wasm/phonon_tts_simd_bg.wasm"),
      threads: await engine("wasm-threads/phonon_tts_simd_bg.wasm"),
    },
  },
  languages: {},
};
for (const language of Object.keys(languages))
  catalog.languages[language] = await Promise.all([
    model(`${language}/model.q8.gguf`),
    model(`${language}/config.json`),
    model(`${language}/tokenizer.json`),
    ...voicesOf(language).map((name) => model(`voices/${name}.safetensors`)),
  ]);

writeFileSync(
  join(project, "src/catalog.js"),
  `// Made by scripts/make-catalog.js.\nexport default ${JSON.stringify(catalog, null, 2)};\n`,
);
