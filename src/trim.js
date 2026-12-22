// The model leaves over a second of silence after a single word, and some
// words start on the very first sample. A file gets the same short pause
// before and after its speech instead.
const pause = { before: 0.08, after: 0.25 };

export function trimSilence(pcm, sampleRate) {
  let peak = 0;
  for (const v of pcm) peak = Math.max(peak, Math.abs(v));
  if (!peak) return pcm;
  // Quiet endings such as -h or a fading vowel stay well above this.
  const quiet = peak * 0.01;
  let start = 0;
  let end = pcm.length;
  while (Math.abs(pcm[start]) < quiet) start++;
  while (Math.abs(pcm[end - 1]) < quiet) end--;
  const before = Math.round(pause.before * sampleRate);
  const after = Math.round(pause.after * sampleRate);
  const out = new Float32Array(before + end - start + after);
  // What was there is kept; only what is missing becomes silence.
  const from = Math.max(0, start - before);
  out.set(
    pcm.subarray(from, Math.min(pcm.length, end + after)),
    before - (start - from),
  );
  return out;
}
