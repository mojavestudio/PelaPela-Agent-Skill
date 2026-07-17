#!/usr/bin/env node
// PelaPela MCP server: exposes translation-tuning instructions as an MCP
// prompt (user-invoked) and a tool (for hosts that pull context via tools),
// so any MCP-compatible host — including ChatGPT via its MCP connector
// support — gets the same tuning methodology the pela:<pair> Claude Code
// skills use. Single source of truth: ../core/buildTuning.mjs.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { PAIRS, TONES, SCRIPTS, buildTuningInstructions } from "../core/buildTuning.mjs";

const server = new McpServer({ name: "pelapela", version: "0.1.0" });

const argsSchema = {
  pair: z.enum(PAIRS).describe(`Language pair. One of: ${PAIRS.join(", ")}.`),
  tone: z
    .enum(TONES)
    .optional()
    .describe(`Tone. One of: ${TONES.join(", ")}. Defaults to neutral.`),
  script: z
    .enum(SCRIPTS)
    .optional()
    .describe(`Script mode, where the pair supports one. One of: ${SCRIPTS.join(", ")}. Defaults to the pair's standard orthography.`),
};

server.registerPrompt(
  "pela_translate_tuning",
  {
    title: "Pela translation tuning",
    description: "Model response tuning for translation work: naturalness, tone, and script guidance for a given language pair.",
    argsSchema,
  },
  ({ pair, tone, script }) => ({
    messages: [
      { role: "user", content: { type: "text", text: buildTuningInstructions({ pair, tone, script }) } },
    ],
  })
);

server.registerTool(
  "pela_translate_tuning",
  {
    title: "Pela translation tuning",
    description: "Return translation tuning instructions (naturalness, tone, script) for a given language pair.",
    inputSchema: argsSchema,
    outputSchema: {
      pair: z.string(),
      tone: z.string(),
      script: z.string(),
      instructions: z.string(),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  ({ pair, tone, script }) => {
    const instructions = buildTuningInstructions({ pair, tone, script });
    const structuredContent = {
      pair: pair ?? PAIRS[0],
      tone: tone ?? "neutral",
      script: script ?? "default",
      instructions,
    };
    return { content: [{ type: "text", text: instructions }], structuredContent };
  }
);

await server.connect(new StdioServerTransport());
