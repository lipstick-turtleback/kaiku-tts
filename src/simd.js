// The engine comes in two builds. The faster one needs Relaxed SIMD, which
// Safari doesn't have. The only way to know is to offer the browser a tiny
// program that uses it (the same one as in phonon-tts, which keeps it inside).
const program = Uint8Array.from([
  ...[0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0],
  ...[10, 61, 1, 59, 0],
  ...[1, 2, 3].flatMap(() => [253, 12, ...new Array(16).fill(0)]),
  ...[253, 133, 2, 11],
]);
export const hasRelaxedSimd = () => WebAssembly.validate(program);
