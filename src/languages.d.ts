export type Language = "fi" | "en";
export type FinnishVoice = "Emmi" | "Aino" | "Sami" | "Petri" | "Juha";
export type EnglishVoice =
  "Imogen" | "Bryony" | "Hugh" | "Edwin" | "Harper" | "Preston";
export type VoiceName = FinnishVoice | EnglishVoice;

/** The languages and their voices, the first being the usual one. */
export declare const languages: Record<
  Language,
  {
    name: string;
    voices: Record<string, { id: string; about: string }>;
  }
>;

export declare function isLanguage(language: string): language is Language;
export declare function voicesOf(language: Language): VoiceName[];

/** The language that a voice speaks. */
export declare function languageOf(voice: string): Language | undefined;
