import { languageOf, languages, Speech } from "kaiku-tts";

const { voice, text, speak, stop, save } =
  document.querySelector("form").elements;
const status = document.querySelector("[role=status]");
const hello = {
  fi: "Hyvää huomenta! Juna lähtee kello viisi.",
  en: "Good morning! The train leaves at five.",
};

for (const { name, voices } of Object.values(languages)) {
  const group = document.createElement("optgroup");
  group.label = name;
  for (const [name, { about }] of Object.entries(voices))
    group.append(new Option(`${name}, ${about}`, name));
  voice.append(group);
}
const language = () => languageOf(voice.value);
voice.onchange = () => {
  if (Object.values(hello).includes(text.value) || !text.value)
    text.value = hello[language()];
};
voice.onchange();

// Each language is loaded when it is first needed.
const loaded = {};
const load = (language) => {
  loaded[language] ??= Speech.load({
    language,
    onProgress: ({ loaded, total }) => {
      status.textContent = `Getting ${languages[language].name}: ${Math.floor((loaded / total) * 100)}%`;
    },
  });
  loaded[language].catch(() => delete loaded[language]); // To try again.
  return loaded[language];
};

async function work(button, task) {
  button.disabled = true;
  try {
    const speech = await load(language());
    status.textContent = `${speech.voices.length} voices are ready.`;
    await task(speech);
  } catch (error) {
    status.textContent = `It did not work: ${error.message}`;
  }
  button.disabled = false;
}

let reading;
speak.form.onsubmit = (event) => {
  event.preventDefault();
  work(speak, (speech) => {
    reading = speech.say(text.value, { voice: voice.value });
    return reading.finished;
  });
};
stop.onclick = () => reading?.stop();
save.onclick = () =>
  work(save, async (speech) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      await speech.wav(text.value, { voice: voice.value }),
    );
    link.download = `${voice.value}.wav`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  });
