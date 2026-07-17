// One-off smoke test, not part of the npm test suite: actually speaks MCP to
// the server over stdio and calls the tool, verifying the real request/
// response round trip rather than just "the process didn't crash on boot".
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "node",
  args: ["mcp/index.js"],
});
const client = new Client({ name: "smoke-test", version: "0.0.0" });
await client.connect(transport);

const result = await client.callTool({
  name: "pela_translate_tuning",
  arguments: { pair: "en-jp", tone: "friendly", script: "kanaonly" },
});

const text = result.content?.[0]?.text ?? "";
if (!text.includes("Tone: friendly") || !text.includes("Script: kanaonly")) {
  console.error("FAIL: tool response missing expected content:\n", text);
  process.exit(1);
}
console.log("PASS: MCP tool call round-tripped correctly.");
console.log("structuredContent:", JSON.stringify(result.structuredContent, null, 2));
await client.close();
process.exit(0);
