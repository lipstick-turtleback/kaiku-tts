import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { Engine, languages } from "../src/node/engine.js";

// The models can't be part of the repository, so a fresh copy has none.
const skip = !existsSync("models/fi/model.q8.gguf") && "the models are missing";
const hello = { fi: "Hei.", en: "Hello." };
const engine = new Engine({ atOnce: 1 });
test.after(() => engine.close());

test("every voice speaks, and repeats itself exactly", { skip }, async () => {
  for (const [language, { voices }] of Object.entries(languages))
    for (const voice of Object.keys(voices)) {
      const pcm = await engine.speak(hello[language], { voice });
      assert.ok(pcm.length > 5000, voice);
      assert.ok(Math.max(...pcm.map(Math.abs)) > 0.05, voice);
    }
  const again = () => engine.speak("Hei.", { voice: "Aino" });
  assert.deepEqual(await again(), await again());
});

test("a stopped text frees its thread for the next", { skip }, async () => {
  const long = "Tänään sataa lunta, mutta huomenna paistaa aurinko. ".repeat(
    20,
  );
  const stop = new AbortController();
  const waiting = new AbortController();
  const first = engine.stream(long, { voice: "Aino", signal: stop.signal });
  assert.ok((await first.next()).value.length);
  // The only thread is busy: one text gives up waiting, one keeps waiting.
  const gaveUp = engine.speak("Hei.", {
    voice: "Aino",
    signal: waiting.signal,
  });
  const next = engine.speak("Hei.", { voice: "Aino" });
  waiting.abort();
  await assert.rejects(gaveUp, { name: "AbortError" });
  stop.abort();
  await assert.rejects(first.next(), { name: "AbortError" });
  assert.ok((await next).length > 5000);
});

test("missing models are reported, and later texts still get an answer", async () => {
  const empty = new Engine({ models: "/nowhere", atOnce: 1 });
  const speak = () => empty.speak("Hei.", { voice: "Aino" });
  await Promise.all(
    [speak(), speak()].map((p) => assert.rejects(p, /\/nowhere\/fi/u)),
  );
  await assert.rejects(empty.speak("Hei.", { voice: "Nobody" }), /Unknown/u);
});
