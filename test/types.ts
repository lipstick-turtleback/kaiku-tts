// Never run: npm run check looks whether the types fit how the package is used.
import { languages, Speech, type VoiceName, voicesOf } from "kaiku-tts";
import { filesFor, kept, namesIn, openStore } from "kaiku-tts/files";
import { Engine, sampleRate } from "kaiku-tts/node";

const speech = await Speech.load({
  language: "fi",
  models: "/models/",
  threads: 1,
  onProgress: ({ loaded, total }) => console.log(loaded / total),
});
const voice: VoiceName | undefined = speech.voices[1];
const reading = speech.say("Hyvää huomenta!", { voice });
console.log(reading.player.heard, languages.fi.name, voicesOf("en"));
reading.stop();
await reading.finished;
for await (const pcm of speech.stream("Hei.", { seed: 7 }))
  console.log(pcm.length / speech.sampleRate);
const file: Blob = await speech.wav("Hei.", { trim: false });
console.log(file.size);
// @ts-expect-error There is no Swedish.
await Speech.load({ language: "sv" });
speech.dispose();

const store = await openStore();
const here = await namesIn(store);
console.log(filesFor("en").every((f) => kept(here, f) === f.size));

const engine = new Engine({ models: "models" });
const pcm = await engine.speak("Hello.", { voice: "Hugh" });
console.log(pcm.length / sampleRate);
await engine.close();
