// The languages and their voices. `id` is the voice's file in
// gradium/phonon-voices.
export const languages = {
  fi: {
    name: "Finnish",
    voices: {
      Emmi: { id: "gfk9VOQEKFfIIUez", about: "woman" },
      Aino: { id: "GaFJ6DaiBtM9Q0ur", about: "woman" },
      Sami: { id: "NdveHDEwQSnuPmlA", about: "man" },
      Petri: { id: "FNNORZdLMmuYp91E", about: "man" },
      Juha: { id: "CcbGTEi5TjGqfxy8", about: "man" },
    },
  },
  en: {
    name: "English",
    voices: {
      Imogen: { id: "gDT1nz7Ie36ZhL-C", about: "British woman" },
      Bryony: { id: "gfP44RlHwr2kEwk7", about: "British woman" },
      Hugh: { id: "YyKcxPG7iIgS3jsK", about: "British man" },
      Edwin: { id: "zUCxzrOrugTSis03", about: "British man" },
      Harper: { id: "4SZHfMpw-p46Ywgs", about: "American woman" },
      Preston: { id: "qIxlZ7Ei8KvWlyQH", about: "American man" },
    },
  },
};

export const isLanguage = (language) => Object.hasOwn(languages, language);
export const voicesOf = (language) => Object.keys(languages[language].voices);

// Voice names are unique, so a name also tells the language.
export const languageOf = (voice) =>
  Object.keys(languages).find((l) => Object.hasOwn(languages[l].voices, voice));

export function checkLanguage(language) {
  if (!isLanguage(language))
    throw RangeError(
      `Unknown language ${language}. There are ${Object.keys(languages).join(" and ")}`,
    );
}
export function checkVoice(voice, language = languageOf(voice)) {
  if (!language || !Object.hasOwn(languages[language].voices, voice))
    throw RangeError(`Unknown voice ${voice}`);
}
