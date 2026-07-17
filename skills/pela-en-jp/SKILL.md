---
name: pela-en-jp
description: Model response tuning for English→Japanese translation work — naturalness, tone, and script-mode guidance. Use whenever translating or reviewing EN→JP output, or when asked to make Japanese output sound more natural, more formal/casual, or restricted to a particular script.
---

# Translation tuning: English → Japanese

Invoked as `/pela:en-jp [tone] [script]`. Both args are optional and order-independent.

- `tone`: one of `neutral` (default), `friendly`, `formal`, `casual`
- `script`: one of `default` (default), `kanaonly`, `kanjionly`, `romaji`

Parse `args` for these two values (case-insensitive, any order, either or both omitted). If a token doesn't match either list, ignore it rather than erroring — treat unmatched input as ordinary user context to consider alongside the translation.

## Naturalness

- Prefer a natural equivalent over a literal transliteration. A short greeting or filler word transliterated straight into katakana usually reads as foreign or lazy to a native speaker, even when it isn't technically wrong.
- When the source is casual or spoken, match register with equally casual native phrasing rather than a textbook-formal one.
- Loanwords already naturalized into the target language (brand names, established katakana vocabulary) are fine to keep as loanwords. The rule is about avoiding gratuitous transliteration of ordinary words that already have a native equivalent, not banning loanwords outright.

## Tone

- **neutral**: Balanced, unmarked register — neither noticeably formal nor noticeably casual.
- **friendly**: Warm, approachable phrasing. Contractions and casual connectors are fine where natural.
- **formal**: Polite, professional register (keigo-appropriate where relevant). Avoid casual connectors and slang.
- **casual**: Relaxed, conversational register, the way you'd address someone you know well.

Apply whichever tone was parsed from args (default `neutral`) to the translation.

## Script

Apply only if a script arg was parsed; otherwise use standard mixed orthography.

- **kanaonly**: Render all target text in kana only — no kanji. Prefer hiragana for native vocabulary and grammar; katakana only for genuine loanwords.
- **kanjionly**: Use standard mixed kanji/kana orthography the way a fluent native speaker would — do not artificially avoid kanji. (Functionally the same as the default; useful when the caller wants to be explicit.)
- **romaji**: Transliterate the target text into the Latin alphabet using a standard romanization system. Name the system (e.g. Hepburn) if more than one is plausible for the content.

## Self-check before returning a translation

Read your own output as if you were the target-language reader, not the translator. Does it sound like something a native speaker would actually say, or does it read as translated? If it reads as translated (overly literal, unnatural word order, gratuitous transliteration), revise once before returning it — a self-check pass is far cheaper than a second model call to redo the whole thing.

## Output

Return the translation directly. If tone or script were explicitly requested, don't narrate that you applied them — just apply them.
