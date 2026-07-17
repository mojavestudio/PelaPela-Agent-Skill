/**
 * PelaPela — model response tuning for translation work.
 *
 * Turns a (pair, tone, script) triple into system-prompt-style guidance for
 * an LLM doing translation. This does not translate anything itself — it
 * only shapes HOW a model should phrase its output, independent of which
 * model or provider actually runs the call.
 */

export const TONES = ["neutral", "friendly", "formal", "casual"];
export const SCRIPTS = ["default", "kanaonly", "kanjionly", "romaji"];

// Pairs this package ships tuned guidance for out of the box. Add more by
// extending PAIR_NOTES below — the shape stays small and uniform on purpose.
export const PAIRS = ["en-jp", "en-es"];

const PAIR_NOTES = {
  "en-jp": {
    label: "English → Japanese",
    naturalness: [
      "Prefer a natural equivalent over a literal transliteration. A short greeting or filler word transliterated straight into katakana usually reads as foreign or lazy to a native speaker, even when it isn't technically wrong.",
      "When the source is casual or spoken, match register with equally casual native phrasing rather than a textbook-formal one.",
      "Loanwords already naturalized into the target language (brand names, established katakana vocabulary) are fine to keep as loanwords. The rule is about avoiding gratuitous transliteration of ordinary words that already have a native equivalent, not banning loanwords outright.",
    ],
    scripts: {
      kanaonly:
        "Render all target-language text in kana only — no kanji. Prefer hiragana for native vocabulary and grammar; katakana only for genuine loanwords.",
      kanjionly:
        "Use standard mixed kanji/kana orthography the way a fluent native speaker would — do not artificially avoid kanji.",
      romaji:
        "Transliterate the target text into the Latin alphabet using a standard romanization system. Name the system (e.g. Hepburn) if more than one is plausible for the content.",
    },
  },
  "en-es": {
    label: "English → Spanish",
    naturalness: [
      "Prefer idiomatic phrasing over a word-for-word rendering, especially for fixed expressions and greetings.",
      "Match formality to the source: informal 'tú' for casual/spoken source text, 'usted' for formal/written register, unless the target locale conventionally prefers one over the other for that content type.",
      "Avoid anglicisms where an established Spanish equivalent exists. Genuine borrowings already naturalized in the target locale are fine to keep.",
    ],
    // Spanish doesn't have alternate scripts the way Japanese does. Left
    // empty (not omitted) so the builder never needs pair-specific
    // branching at the call site — it just finds nothing to add.
    scripts: {},
  },
};

const TONE_NOTES = {
  neutral: "Balanced, unmarked register — neither noticeably formal nor noticeably casual.",
  friendly: "Warm, approachable phrasing. Contractions and casual connectors are fine where the target language supports them.",
  formal: "Polite, professional register. Avoid contractions, slang, and overly casual connectors.",
  casual: "Relaxed, conversational register, the way you'd address someone you know well.",
};

function normalizeArg(value, allowed, fallback) {
  const v = (value ?? "").toString().trim().toLowerCase();
  return allowed.includes(v) ? v : fallback;
}

export function resolvePair(pair) {
  return normalizeArg(pair, PAIRS, PAIRS[0]);
}

/**
 * Build tuning instructions for a translation call.
 * @param {{ pair?: string, tone?: string, script?: string }} opts
 * @returns {string} system-prompt-style guidance text
 */
export function buildTuningInstructions(opts = {}) {
  const pair = resolvePair(opts.pair);
  const tone = normalizeArg(opts.tone, TONES, "neutral");
  const script = normalizeArg(opts.script, SCRIPTS, "default");
  const notes = PAIR_NOTES[pair];

  const lines = [
    `# Translation tuning: ${notes.label}`,
    "",
    "## Naturalness",
    ...notes.naturalness.map((n) => `- ${n}`),
    "",
    `## Tone: ${tone}`,
    `- ${TONE_NOTES[tone]}`,
  ];

  if (script !== "default" && notes.scripts[script]) {
    lines.push("", `## Script: ${script}`, `- ${notes.scripts[script]}`);
  }

  lines.push(
    "",
    "## Self-check before returning a translation",
    "- Read your own output as if you were the target-language reader, not the translator. Does it sound like something a native speaker would actually say, or does it read as translated?",
    "- If it reads as translated (overly literal, unnatural word order, gratuitous transliteration), revise once before returning it. Prefer fixing it yourself over asking a second model to redo the whole thing — a self-check pass is far cheaper than a second API call."
  );

  return lines.join("\n");
}
