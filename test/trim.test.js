import assert from "node:assert/strict";
import test from "node:test";
import { trimSilence } from "../src/trim.js";

const rate = 1000;
const sound = (before, length, after) =>
  Float32Array.from({ length: before + length + after }, (_, i) =>
    i >= before && i < before + length ? 0.5 : 0,
  );

test("long silences get shorter and missing ones are added", () => {
  for (const pcm of [sound(500, 100, 1500), sound(0, 100, 0)]) {
    const out = trimSilence(pcm, rate);
    assert.equal(out.length, 80 + 100 + 250);
    assert.equal(out.indexOf(0.5), 80);
    assert.equal(out.lastIndexOf(0.5), 179);
  }
});

test("silence stays as it is", () => {
  const silence = new Float32Array(50);
  assert.equal(trimSilence(silence, rate), silence);
});
