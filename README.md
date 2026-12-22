# Kaiku

[![Check](https://github.com/lipstick-turtleback/kaiku-tts/actions/workflows/check.yml/badge.svg)](https://github.com/lipstick-turtleback/kaiku-tts/actions/workflows/check.yml)

**Finnish and English text to speech in the browser**, on the graphics chip through
WebGPU. No server, no key, and no internet once a language is downloaded. _Kaiku_ is
Finnish for "echo".

```js
import { Speech } from "kaiku-tts";

const speech = await Speech.load({ language: "fi" });

button.onclick = () => speech.say("Hyvää huomenta!", { voice: "Aino" });
```

- **Fast**: 50 times faster than it is spoken on an M4, and the first sound comes
  after about 10 ms.
- **Eleven voices**: five Finnish, and six British and American.
- **Small**: 82 MB for each language, checked piece by piece and kept in the browser.
  An interrupted download goes on where it stopped.
- **Works without WebGPU** too: then the processor does it, still 8 to 15 times
  faster than it is spoken.
- **The same voices in Node**, for scripts and servers.

The voice model is [Phonon 40M](https://huggingface.co/gradium) by Gradium, and their
[phonon-tts](https://www.npmjs.com/package/phonon-tts) runs it. Kaiku adds what an app
needs around it: languages and voices by name, a download that can stop and go on,
playing, saving, and Node. [Lausu](https://lausu.vercel.app) and
[Apurini](https://apurini.vercel.app) are the apps it comes from. This is a project of
my own and not by Gradium.

> [!IMPORTANT]
> The models are **not for commercial use** (CC BY-NC 4.0). See [Licences](#licences).

## Install

```bash
npm install github:lipstick-turtleback/kaiku-tts
```

**Get the models.** They are not part of the package: Gradium gives them to everyone
who accepts the conditions. Do that once on the page of each language you want,
[Finnish](https://huggingface.co/gradium/phonon-40m-fi) or
[English](https://huggingface.co/gradium/phonon-40m-en), and make a
[token](https://huggingface.co/settings/tokens) that can read. Then this puts them
in the public folder of your page and checks them:

```bash
HF_TOKEN=… npx kaiku-tts public/models fi en
```

**Set up the bundler.** It has to understand `new URL("…", import.meta.url)`. With
Vite, add this to `vite.config.js`:

```js
export default {
  worker: { format: "es" },
  optimizeDeps: { exclude: ["kaiku-tts", "phonon-tts"] },
};
```

Tested in Chrome on a Mac with an M4 and with Vite 8. **Not tested**: other browsers,
other systems, phones and other bundlers.

## Use it

[examples/speak](examples/speak) is a small page that reads aloud and saves files:

```bash
npm run example
```

```js
const speech = await Speech.load({ language: "en", onProgress: show });

const reading = speech.say("Good morning!", { voice: "Hugh" });
await reading.finished; // Or reading.stop().

const file = await speech.wav("Good morning!", { voice: "Harper" });
```

**[The API](docs/api.md)** has everything else: your own download, the sound while it is
being made, several threads, and Node.

## Voices

| Finnish |       | English |                |
| ------- | ----- | ------- | -------------- |
| Emmi    | woman | Imogen  | British woman  |
| Aino    | woman | Bryony  | British woman  |
| Sami    | man   | Hugh    | British man    |
| Petri   | man   | Edwin   | British man    |
| Juha    | man   | Harper  | American woman |
|         |       | Preston | American man   |

In code they are in `languages`. `kaiku-tts/languages` has only this list, without the
engine.

## How fast it is

To speak ten seconds on an M4, in Chrome:

| Where                    | First sound | Everything |
| ------------------------ | ----------: | ---------: |
| WebGPU                   |       10 ms |      0.2 s |
| Processor, three threads |       20 ms |      0.6 s |
| Processor, one thread    |       40 ms |      1.2 s |

## How it works

**[How it works](docs/how-it-works.md)** explains the parts and the reasons behind them.
In short: the engine by Gradium runs in a worker, so the page never freezes. Every file
is checked against a list in the package, wherever it comes from. The browser keeps the
files, so a language is downloaded only once.

## Work on it

It needs Node 24 or newer, and the models in `models/`:
`HF_TOKEN=… node src/node/get-models.js models`. Tests that need them are left out
when they are missing.

| Command           | What it does                                                         |
| ----------------- | -------------------------------------------------------------------- |
| `npm run example` | The example, with changes shown at once                              |
| `npm test`        | The tests                                                            |
| `npm run check`   | Everything that has to be right: lint, format, types, example, tests |
| `npm run catalog` | Writes down the files to download and their checksums                |

Run `npm run catalog` after changing the version of `phonon-tts` or the models. Files
that differ from the catalog are refused, and a test says so first.

```text
src/            the package; src/node/ is for Node
docs/           the API, and how it works
examples/       a small page
scripts/        makes the catalog
licences/       of what others made
test/           tests for Node's own test runner
```

## Related projects

All of them run on your own device, in the browser.

- [Lausu](https://lausu.vercel.app) ([code](https://github.com/lipstick-turtleback/lausu)): an app that reads Finnish and English texts aloud
- [Apurini](https://apurini.vercel.app): an app with a helper that answers questions without internet
- [Kipinä](https://github.com/lipstick-turtleback/kipina-llm): LFM3 on the graphics chip as a package

## Licences

The code is [MIT](LICENSE). What others made has its own terms:

- **Models:** [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), by
  Gradium. Not for commercial use, and name Gradium where you share them. A public
  page with the models in it shares them.
- **Voices:** Apache 2.0, from
  [gradium/phonon-voices](https://huggingface.co/gradium/phonon-voices).
- **phonon-tts:** MIT or Apache 2.0. Its texts are in `licences/`; publish them with
  your page.

Gradium also asks: don't impersonate a real person, don't deceive listeners about who is
speaking, and tell them when speech is synthetic where that matters. Phonon builds on
[Pocket TTS](https://github.com/kyutai-labs/pocket-tts) and the Mimi codec by Kyutai.
