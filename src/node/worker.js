// Runs one language's model on a thread of its own, one text at a time.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parentPort, workerData } from "node:worker_threads";
import * as phonon from "phonon-tts/raw";
import { hasRelaxedSimd } from "../simd.js";

const { models, lang, stop } = workerData;
console.log = () => {}; // The engine announces every load.

async function load() {
  const build = hasRelaxedSimd() ? "phonon_tts_bg" : "phonon_tts_simd_bg";
  const wasm = import.meta.resolve(`phonon-tts/wasm/${build}.wasm`);
  await phonon.default({
    module_or_path: await readFile(fileURLToPath(wasm)),
  });
  const [weights, tokenizer, config] = await Promise.all(
    ["model.q8.gguf", "tokenizer.json", "config.json"].map((name) =>
      readFile(join(models, lang, name)),
    ),
  );
  return phonon.Model.load(
    ...[weights, tokenizer, config, "q8", lang],
    ...[undefined, [], "cpu"],
  );
}

let model;
const voices = new Map(); // Name → its number in the model.
parentPort.on("message", async ({ text, voice, temperature, seed }) => {
  try {
    model ??= await load();
    if (!voices.has(voice)) {
      const file = join(models, "voices", `${voice}.safetensors`);
      voices.set(voice, model.add_voice(await readFile(file)));
    }
    model.start_generation(voices.get(voice), text, temperature, seed);
    const stopped = () => Atomics.load(stop, 0) === 1;
    while (!stopped() && model.next_chunk() !== undefined)
      while (!stopped()) {
        const pcm = await model.generation_step();
        if (!pcm) break;
        parentPort.postMessage({ pcm }, [pcm.buffer]);
      }
    model.stop_generation();
    parentPort.postMessage({ done: true });
  } catch (err) {
    parentPort.postMessage({ error: err?.message ?? String(err) });
  }
});
