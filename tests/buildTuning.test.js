import { test } from "node:test";
import assert from "node:assert/strict";

import { buildTuningInstructions, resolvePair, PAIRS, TONES, SCRIPTS } from "../core/buildTuning.mjs";

test("defaults to the first pair, neutral tone, default script", () => {
  const out = buildTuningInstructions();
  assert.match(out, /English → Japanese/);
  assert.match(out, /Tone: neutral/);
  assert.doesNotMatch(out, /## Script/);
});

test("unknown pair falls back to the first pair instead of throwing", () => {
  assert.equal(resolvePair("xx-yy"), PAIRS[0]);
  assert.doesNotThrow(() => buildTuningInstructions({ pair: "xx-yy" }));
});

test("applies a known tone and is case-insensitive", () => {
  const out = buildTuningInstructions({ pair: "en-es", tone: "FORMAL" });
  assert.match(out, /English → Spanish/);
  assert.match(out, /Tone: formal/);
  assert.match(out, /usted/);
});

test("script section only appears when the pair supports it", () => {
  const withScript = buildTuningInstructions({ pair: "en-jp", script: "kanaonly" });
  assert.match(withScript, /## Script: kanaonly/);
  assert.match(withScript, /hiragana/);

  // en-es has no script variants — an unsupported script arg must not crash
  // or fabricate a section.
  const noScript = buildTuningInstructions({ pair: "en-es", script: "kanaonly" });
  assert.doesNotMatch(noScript, /## Script/);
});

test("every declared pair, tone, and script combination builds without throwing", () => {
  for (const pair of PAIRS) {
    for (const tone of TONES) {
      for (const script of SCRIPTS) {
        assert.doesNotThrow(() => buildTuningInstructions({ pair, tone, script }));
      }
    }
  }
});
