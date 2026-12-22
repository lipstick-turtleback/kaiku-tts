import assert from "node:assert/strict";
import test from "node:test";
import { filesFor } from "../src/files.js";
import {
  checkVoice,
  isLanguage,
  languageOf,
  languages,
  voicesOf,
} from "../src/languages.js";

test("a voice name belongs to one language", () => {
  const names = Object.keys(languages).flatMap(voicesOf);
  assert.equal(new Set(names).size, 11);
  for (const language of Object.keys(languages))
    for (const name of voicesOf(language))
      assert.equal(languageOf(name), language);
  assert.equal(languageOf("toString"), undefined);
  assert.equal(isLanguage("constructor"), false);
});

test("a voice of another language is refused", () => {
  checkVoice("Aino", "fi");
  assert.throws(() => checkVoice("Aino", "en"), /Unknown voice Aino/u);
  assert.throws(() => checkVoice("toString", "en"), /Unknown voice/u);
});

test("files come from where the page has them", (t) => {
  t.after(() => {
    delete globalThis.location;
    delete globalThis.crossOriginIsolated;
  });
  globalThis.location = { href: "https://example.com/app/" };
  const url = (options) =>
    filesFor("fi", options).find(({ name }) => name.endsWith(".gguf")).url;
  assert.equal(url(), "https://example.com/app/models/fi/model.q8.gguf");
  assert.equal(
    url({ models: "/voice" }),
    "https://example.com/voice/fi/model.q8.gguf",
  );
  assert.equal(
    url({ models: new URL("https://files.example/a/") }),
    "https://files.example/a/fi/model.q8.gguf",
  );
  assert.throws(() => filesFor("sv"), /There are fi and en/u);
  // The engine for several threads only where a page can have them.
  const engines = (options) =>
    filesFor("en", options)
      .map(({ name }) => name)
      .filter((name) => name.startsWith("engine/"));
  assert.deepEqual(engines(), ["engine/single.wasm"]);
  globalThis.crossOriginIsolated = true;
  assert.deepEqual(engines(), ["engine/single.wasm", "engine/threads.wasm"]);
  assert.deepEqual(engines({ threads: 1 }), ["engine/single.wasm"]);
});
