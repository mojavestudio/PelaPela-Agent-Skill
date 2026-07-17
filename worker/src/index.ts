// PelaPela MCP server — Cloudflare Workers (Streamable HTTP transport).
// Same tool as mcp/index.js (stdio, for local/npx use); this is the hosted
// variant needed for remote MCP clients like ChatGPT, which require a public
// HTTPS /mcp endpoint. Both call the same core/buildTuning.mjs — single
// source of truth, no duplicated tuning logic between transports.
import { McpAgent } from "agents/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PAIRS, TONES, SCRIPTS, buildTuningInstructions } from "../../core/buildTuning.mjs";

interface Env {
  PelaTuningMCP: DurableObjectNamespace<PelaTuningMCP>;
}

const argsSchema = {
  pair: z.enum(PAIRS as [string, ...string[]]).describe(`Language pair. One of: ${PAIRS.join(", ")}.`),
  tone: z
    .enum(TONES as [string, ...string[]])
    .optional()
    .describe(`Tone. One of: ${TONES.join(", ")}. Defaults to neutral.`),
  script: z
    .enum(SCRIPTS as [string, ...string[]])
    .optional()
    .describe(`Script mode, where the pair supports one. One of: ${SCRIPTS.join(", ")}. Defaults to the pair's standard orthography.`),
};

export class PelaTuningMCP extends McpAgent<Env, {}, {}> {
  server = new McpServer({ name: "pelapela", version: "0.1.0" });

  async init() {
    this.server.registerTool(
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
      async ({ pair, tone, script }: { pair?: string; tone?: string; script?: string }) => {
        const instructions = buildTuningInstructions({ pair, tone, script });
        const structuredContent = {
          pair: pair ?? PAIRS[0],
          tone: tone ?? "neutral",
          script: script ?? "default",
          instructions,
        };
        return { content: [{ type: "text" as const, text: instructions }], structuredContent };
      }
    );

    this.server.registerPrompt(
      "pela_translate_tuning",
      {
        title: "Pela translation tuning",
        description: "Model response tuning for translation work: naturalness, tone, and script guidance for a given language pair.",
        argsSchema,
      },
      ({ pair, tone, script }: { pair?: string; tone?: string; script?: string }) => ({
        messages: [
          { role: "user" as const, content: { type: "text" as const, text: buildTuningInstructions({ pair, tone, script }) } },
        ],
      })
    );
  }
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return PelaTuningMCP.serve("/mcp", { binding: "PelaTuningMCP" }).fetch(request, env, ctx);
  },
};
