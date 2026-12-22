import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import catalog from "../src/catalog.js";
import { languages, voicesOf } from "../src/languages.js";
import { hasRelaxedSimd } from "../src/simd.js";
import { pieceSize } from "../src/store.js";

const engine = join(import.meta.dirname, "../node_modules/phonon-tts");

async function check(path, { name, size, pieces }) {
  const bytes = await readFile(path);
  assert.equal(bytes.length, size, name);
  const hashes = pieces.map((_, i) =>
    createHash("sha256")
      .update(bytes.subarray(i * pieceSize, (i + 1) * pieceSize))
      .digest("hex"),
  );
  assert.deepEqual(hashes, pieces, name);
}

test("the engine is the one in the catalog", async () => {
  for (const build of Object.values(catalog.engines))
    for (const file of Object.values(build))
      await check(join(engine, file.name), file);
});

test("each language has its model and all its voices", () => {
  for (const language of Object.keys(languages))
    assert.deepEqual(
      catalog.languages[language].map(({ name }) => name),
      [
        `${language}/model.q8.gguf`,
        `${language}/config.json`,
        `${language}/tokenizer.json`,
        ...voicesOf(language).map((name) => `voices/${name}.safetensors`),
      ],
    );
});

const skip = !existsSync("models/fi/model.q8.gguf") && "the models are missing";
test("the models are the ones in the catalog", { skip }, async () => {
  for (const file of Object.values(catalog.languages).flat())
    await check(join("models", file.name), file);
});

test("the engine is chosen as phonon-tts does", async () => {
  const theirs = await import(join(engine, "simd.js"));
  assert.equal(hasRelaxedSimd(), theirs.hasRelaxedSimd());
  // Safari's answer: the same program, but the instruction is not there.
  const { validate } = WebAssembly;
  let asked;
  WebAssembly.validate = (program) => {
    asked = program;
    return false;
  };
  assert.equal(hasRelaxedSimd(), false);
  WebAssembly.validate = validate;
  assert.deepEqual([...asked], [...theirs.RELAXED_SIMD_PROBE]);
});
