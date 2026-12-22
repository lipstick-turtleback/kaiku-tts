# How it works

```mermaid
flowchart LR
  subgraph page["Your page"]
    say["speech.say()"] --> player[Player]
    store[(Cache Storage<br>engine, model, voices)]
  end
  subgraph worker["Worker"]
    engine[phonon-tts<br>WebGPU or WebAssembly]
  end
  host[Your website] -- "once, in checked pieces" --> store
  store -- "when it loads" --> engine
  say -- text --> engine
  engine -- "sound, piece by piece" --> player
```

## The parts

| File                                       | What it does                                            |
| ------------------------------------------ | ------------------------------------------------------- |
| [speech.js](../src/speech.js)              | Loads a language, reads aloud, makes files              |
| [player.js](../src/player.js)              | Plays the sound while it is still being made            |
| [files.js](../src/files.js)                | Knows which files a language needs in this browser      |
| [store.js](../src/store.js)                | Downloads files in pieces and keeps them                |
| [catalog.js](../src/catalog.js)            | The size and SHA-256 of every piece; made by a script   |
| [languages.js](../src/languages.js)        | The languages and their voices                          |
| [trim.js](../src/trim.js)                  | Gives every file the same short pause before and after  |
| [simd.js](../src/simd.js)                  | Finds out which build of the engine the browser can run |
| [node/engine.js](../src/node/engine.js)    | Speaks in Node, on a pool of threads                    |
| [get-models.js](../src/node/get-models.js) | The command that gets the models                        |

## The reasons

**The graphics chip first.** On an M4 it is about three times as fast as three threads
of the processor, and six times as fast as one. Where WebGPU doesn't work, the engine
goes on with the processor by itself.

**Downloads go on where they stopped.** A language is 82 MB, which is a lot to lose on a
phone. Files are kept in pieces of 8 MB, named after their SHA-256. After an interruption
only the missing pieces are requested, and a new version never mixes with an old one.

**Every file is checked.** The package knows the exact files it was tested with. A file
that differs in a single byte is refused, wherever your page has it.

**The page downloads, not the worker.** Safari forgets what a worker has kept once the
worker ends.

**Two builds of the engine.** One uses Relaxed SIMD and is faster; Safari doesn't have
that. Only the build that fits is downloaded. The one for several threads comes in
addition where a page can use threads.

**The models are not in the package.** On Hugging Face, each user accepts Gradium's
conditions first. So nobody gets the models from here: `npx kaiku-tts` gets them with your
own token, which is sent only to Hugging Face and only for the two models.

**Threads in Node.** Making speech blocks its thread, so each text is spoken on a worker
thread from a small pool. A shared flag stops it at any moment, even while it is busy. A
thread that failed is replaced.
