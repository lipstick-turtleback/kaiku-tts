#!/usr/bin/env node
// Gets the models and voices from Hugging Face: npx kaiku-tts <folder> [fi] [en]
//
// Voices are open to everyone. For the models, each person first accepts
// Gradium's conditions there, and gives a token of their own as HF_TOKEN.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import catalog from "../catalog.js";
import { isLanguage, languages } from "../languages.js";
import { pieceSize } from "../store.js";

const site = process.env.HF_ENDPOINT ?? "https://huggingface.co";
// Always the same versions: others would not match the catalog.
const versions = {
  fi: "gradium/phonon-40m-fi/resolve/a824fb0974ccd069372022d154ce69c21835717c",
  en: "gradium/phonon-40m-en/resolve/7f272ab628805f627d4551034d9b7be3555723e9",
  voices:
    "gradium/phonon-voices/resolve/48cc4f312168a83651a71485b58640f09ad4bc36/voices",
};

const isRight = (bytes, { size, pieces }) =>
  bytes.length === size &&
  pieces.every(
    (hash, i) =>
      createHash("sha256")
        .update(bytes.subarray(i * pieceSize, (i + 1) * pieceSize))
        .digest("hex") === hash,
  );

// The address of a file, and whether it needs the token.
function source(language, name) {
  const [folder, file] = name.split("/");
  if (folder !== "voices")
    return { url: `${site}/${versions[language]}/${file}`, closed: true };
  const { id } = languages[language].voices[file.split(".")[0]];
  return { url: `${site}/${versions.voices}/${id}.safetensors` };
}

async function get(language, file, folder) {
  const path = join(folder, file.name);
  const before = await readFile(path).catch(() => null);
  if (before && isRight(before, file)) return "already here";
  const { url, closed } = source(language, file.name);
  const token = process.env.HF_TOKEN;
  const reply = await fetch(url, {
    headers: closed && token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (closed && [401, 403].includes(reply.status))
    throw Error(
      `Hugging Face doesn’t give out this model without your consent.
Accept the conditions on https://huggingface.co/gradium/phonon-40m-${language}
and run this again with a token of yours in HF_TOKEN.`,
    );
  if (!reply.ok) throw Error(`${url} answered ${reply.status}`);
  const bytes = new Uint8Array(await reply.arrayBuffer());
  if (!isRight(bytes, file)) throw Error(`${file.name} arrived damaged`);
  await mkdir(dirname(path), { recursive: true });
  // Under its name only once it is complete.
  await writeFile(`${path}.part`, bytes);
  await rename(`${path}.part`, path);
  return `${(file.size / 1e6).toFixed(1)} MB`;
}

const { positionals } = parseArgs({ allowPositionals: true });
const [folder, ...asked] = positionals;
if (!folder || !asked.every(isLanguage)) {
  console.error("Usage: npx kaiku-tts <folder> [fi] [en]");
  process.exit(2);
}
try {
  for (const language of asked.length ? asked : Object.keys(languages))
    for (const file of catalog.languages[language])
      console.log(`${file.name}: ${await get(language, file, folder)}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
