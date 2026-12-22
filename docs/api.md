# API

What the package offers. The types are in [index.d.ts](../src/index.d.ts), and
[examples/speak](../examples/speak) shows it at work.

- [`Speech.load()`](#speechloadoptions)
- [`speech.say()`](#speechsaytext-options) reads aloud
- [`speech.wav()`](#speechwavtext-options) makes a file
- [`speech.stream()`](#speechstreamtext-options) gives the sound while it is made
- [`speech.dispose()`](#speechdispose)
- [Your own download](#your-own-download)
- [Without WebGPU](#without-webgpu)
- [In Node](#in-node)

## `Speech.load(options)`

Gets one language ready. For two languages, load two.

| Option       | What it does                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| `language`   | `"fi"` or `"en"`. Required                                                                                   |
| `models`     | Where your page has the models: `"models/"` by default                                                       |
| `device`     | `"auto"` (default) takes WebGPU where it works. `"cpu"` leaves the graphics chip to others                   |
| `threads`    | How many threads of the processor to use, 3 by default: see [below](#without-webgpu)                         |
| `onProgress` | Gets `{ loaded, total }` in bytes during the download                                                        |
| `signal`     | An `AbortSignal` that stops the download. The next one goes on from there                                    |
| `file`       | Gets each file in your own way: see [below](#your-own-download). Without it, the package downloads and keeps |

## `speech.say(text, options)`

Reads a text aloud, instead of what was being read before. Call it right when a button
is pressed: phones only allow sound then.

```js
const reading = speech.say("Juna lähtee kello viisi.", { voice: "Juha" });

reading.stop(); // Or speech.stop().
await reading.finished; // When it has been heard, or stopped.
```

`reading.player` knows how many seconds were `heard` and how many are `left`.

These options are the same everywhere:

| Option        | What it does                                                                |
| ------------- | --------------------------------------------------------------------------- |
| `voice`       | One of the [voices](../README.md#voices). The first of the language if none |
| `temperature` | How much one reading differs from another: 0.3 by default                   |
| `seed`        | Another number gives another reading                                        |
| `signal`      | An `AbortSignal` that stops it                                              |

## `speech.wav(text, options)`

Gives the whole sound as a `Blob` with a WAV file, 24 kHz and mono. It gets the same
short pause before and after; `trim: false` leaves the silence as it was.

## `speech.stream(text, options)`

Gives the sound while it is being made, in `Float32Array`s from -1 to 1 at
`speech.sampleRate`. For example to draw it, with the `Player` of the package:

```js
import { Player } from "kaiku-tts";

const player = new Player();
for await (const pcm of speech.stream("Hei!")) {
  player.push(pcm, speech.sampleRate);
  draw(pcm);
}
await player.finish();
```

## `speech.dispose()`

Frees the memory.

## Your own download

`kaiku-tts/files` has the list of files, and what the package itself uses to download
and keep them. This way a page can show the download without loading the engine:

```js
import { download, filesFor, openStore, read } from "kaiku-tts/files";

const store = await openStore("my-models");
for (const file of filesFor("en"))
  await download(store, file, { onBytes: (bytes) => count(bytes) });

const speech = await Speech.load({
  language: "en",
  file: (file) => read(store, file),
});
```

All functions are described in [files.d.ts](../src/files.d.ts). If your page has a
Content-Security-Policy, it must allow `'wasm-unsafe-eval'` for scripts and `blob:` for
connections.

## Without WebGPU

The processor can use several threads, but browsers allow that only on pages that
are kept apart from others, with these headers:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Without them it uses one thread.

On the processor, the same text with the same voice and `seed` always sounds exactly
the same. On the graphics chip it can sound a little different.

## In Node

```js
import { writeFile } from "node:fs/promises";
import { encodeWav } from "kaiku-tts";
import { Engine, sampleRate } from "kaiku-tts/node";

const engine = new Engine({ models: "public/models" });
const pcm = await engine.speak("Hyvää huomenta!", { voice: "Emmi" });
await writeFile("huomenta.wav", encodeWav(pcm, sampleRate).stream());
await engine.close();
```

The voice also decides the language. `engine.stream()` gives the sound while it is being
made. It runs on the processor, with up to two texts of a language at the same time
(`atOnce`). Each needs about 300 MB of memory.
