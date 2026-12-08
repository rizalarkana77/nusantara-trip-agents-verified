// Probe: build the v1 agent card from the template and ask the MCP server
// for a sign-ready register payload — print it in full so the submit step
// can be written against the real shape. No transaction is broadcast.
import { createHash } from "node:crypto";
import fs from "node:fs";

const CARD_URL = "https://raw.githubusercontent.com/rizalarkana77/nusantara-trip-agents-verified/main/agent-card.json";
const state = JSON.parse(fs.readFileSync("secrets/testnet-wallet.json", "utf8"));
const template = fs.readFileSync("concordium/agent-card.template.json", "utf8");
const v1 = template.replaceAll("__TOKEN_ID__", "0").replaceAll("__BADGE__", "PENDING").replaceAll("__OWNER__", state.accountAddress);
fs.writeFileSync("agent-card.json", v1);
const sha256 = createHash("sha256").update(v1, "utf8").digest("hex");
console.log("card v1 sha256:", sha256);

async function mcpCall(name, args) {
  const res = await fetch("https://agent-registry-mcp.concordium.com/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: { network: "testnet", ...args } } }),
  });
  const rpc = await res.json();
  if (rpc.error) throw new Error(`MCP ${name}: ${rpc.error.message}`);
  const text = rpc.result?.content?.[0]?.text;
  try { return JSON.parse(text); } catch { return text; }
}

const [info, net] = await Promise.all([mcpCall("contract_info", {}), mcpCall("network_status", {})]);
console.log("=== contract_info ==="); console.log(JSON.stringify(info, null, 2).slice(0, 3000));
console.log("=== network_status ==="); console.log(JSON.stringify(net, null, 2).slice(0, 1500));
const payload = await mcpCall("build_register", { sender: state.accountAddress, agent_uri: CARD_URL, metadata_hash_hex: sha256 });
console.log("=== build_register ==="); console.log(JSON.stringify(payload, null, 2));
