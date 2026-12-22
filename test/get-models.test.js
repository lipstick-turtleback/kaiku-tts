import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { languages } from "../src/languages.js";

const skip = !existsSync("models/en/config.json") && "the models are missing";

// Stands in for Hugging Face, with the same files behind the same rules.
async function setUp(t, { damaged } = {}) {
  const folder = await mkdtemp(join(tmpdir(), "kaiku-tts-"));
  const asked = [];
  const server = createServer(async (req, res) => {
    const { authorization } = req.headers;
    asked.push({ url: req.url, authorization });
    const [, language, file] =
      /phonon-40m-(..)\/resolve\/\w+\/(.+)$/u.exec(req.url) ?? [];
    if (language && authorization !== "Bearer right")
      return res.writeHead(401).end();
    const id = /voices\/([\w-]+)\.safetensors$/u.exec(req.url)?.[1];
    const voices = Object.values(languages).flatMap((l) =>
      Object.entries(l.voices),
    );
    const name = voices.find(([, voice]) => voice.id === id)?.[0];
    const path = language
      ? `models/${language}/${file}`
      : `models/voices/${name}.safetensors`;
    const bytes = await readFile(path);
    if (damaged && name === damaged) bytes[1000] ^= 1;
    res.end(bytes);
  }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    server.close();
    await rm(folder, { recursive: true });
  });
  const run = (args, token) =>
    new Promise((resolve) => {
      const env = {
        ...process.env,
        HF_ENDPOINT: `http://127.0.0.1:${server.address().port}`,
        HF_TOKEN: token ?? "",
      };
      const command = ["src/node/get-models.js", ...args];
      execFile(process.execPath, command, { env }, (error, out, problem) =>
        resolve({ code: error?.code ?? 0, out, problem }),
      );
    });
  return { folder, asked, run };
}

test(
  "gets a language once, and the token goes only to its model",
  {
    skip,
  },
  async (t) => {
    const { folder, asked, run } = await setUp(t);
    assert.equal((await run([folder, "en"], "right")).problem, "");
    assert.deepEqual((await readdir(join(folder, "en"))).sort(), [
      "config.json",
      "model.q8.gguf",
      "tokenizer.json",
    ]);
    assert.equal((await readdir(join(folder, "voices"))).length, 6);
    for (const { url, authorization } of asked)
      assert.equal(Boolean(authorization), !url.includes("phonon-voices"));
    // A changed file comes again, and the others stay.
    await writeFile(join(folder, "en/config.json"), "{}");
    const before = asked.length;
    assert.match((await run([folder, "en"], "right")).out, /already here/u);
    assert.equal(asked.length, before + 1);
  },
);

test(
  "says what to do without a token, and for damaged files",
  {
    skip,
  },
  async (t) => {
    const { folder, run } = await setUp(t, { damaged: "Aino" });
    const refused = await run([folder, "fi"]);
    assert.equal(refused.code, 1);
    assert.match(refused.problem, /Accept the conditions on .*40m-fi/u);
    const damaged = await run([folder, "fi"], "right");
    assert.equal(damaged.code, 1);
    assert.match(damaged.problem, /Aino.safetensors arrived damaged/u);
    assert.ok(
      !(await readdir(join(folder, "voices"))).includes("Aino.safetensors"),
    );
    assert.equal((await run([])).code, 2);
    assert.equal((await run([folder, "sv"])).code, 2);
  },
);
