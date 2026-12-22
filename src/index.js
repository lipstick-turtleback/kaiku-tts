// Finnish and English speech in the browser. This is what the package offers;
// for Node there is node/engine.js.
export { concatPcm, encodeWav } from "phonon-tts";
export { isLanguage, languageOf, languages, voicesOf } from "./languages.js";
export { Player } from "./player.js";
export { Speech } from "./speech.js";
export { trimSilence } from "./trim.js";
