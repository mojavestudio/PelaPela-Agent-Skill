// One-off smoke test (not part of automated suite): real MCP client over
// Streamable HTTP against the locally running Worker, verifying the actual
// wire round trip, not just "the process didn't crash on boot".
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const transport = new StreamableHTTPClientTransport(new URL("http://localhost:8788/mcp"));
const client = new Client({ name: "smoke-test", version: "0.0.0" });
await client.connect(transport);

const result = await client.callTool({
  name: "pela_translate_tuning",
  arguments: { pair: "en-es", tone: "formal" },
});

const text = result.content?.[0]?.text ?? "";
if (!text.includes("Tone: formal") || !text.includes("usted")) {
  console.error("FAIL: unexpected content:\n", text);
  process.exit(1);
}
console.log("PASS: HTTP MCP tool call round-tripped correctly.");
console.log(JSON.stringify(result.structuredContent, null, 2));
await client.close();
process.exit(0);
