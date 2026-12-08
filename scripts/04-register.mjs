// Step 4: Register the agent (CIS-8004 <12802,0>) via MCP build_register,
// sign + submit the contract update from the owner account, then pin the
// FINAL agent card (with real token_id + badge) via build_set_agent_uri.
// NOTE: badge-check / verify_agent_card fetch the hosted card, so they can
// only turn green AFTER the parent pushes agent-card.json to the repo.
// This script records the on-chain facts and attempts verification anyway.
import { createHash } from "node:crypto";
import fs from "node:fs";
import {
  AccountAddress,
  CcdAmount,
  ConcordiumGRPCWebClient,
  ConcordiumHdWallet,
  Energy,
  Parameter,
  ReceiveName,
  Transaction,
  TransactionExpiry,
  buildBasicAccountSigner,
} from "@concordium/web-sdk";

const CARD_URL = "https://raw.githubusercontent.com/rizalarkana77/nusantara-trip-agents-verified/main/agent-card.json";
const MCP_URL = "https://agent-registry-mcp.concordium.com/mcp";
const state = JSON.parse(fs.readFileSync("secrets/testnet-wallet.json", "utf8"));
const grpc = new ConcordiumGRPCWebClient("https://grpc.testnet.concordium.com", 20000);
const owner = state.accountAddress;
const hdWallet = ConcordiumHdWallet.fromHex(state.seedHex, "Testnet");
const ownerKey = hdWallet.getAccountSigningKey(0, 0, 0).toString("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function mcpCall(name, args = {}) {
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/call", params: { name, arguments: { network: "testnet", ...args } } }),
  });
  const rpc = await res.json();
  if (rpc.error) throw new Error(`MCP ${name}: ${rpc.error.message}`);
  const text = rpc.result?.content?.[0]?.text;
  if (rpc.result?.isError) throw new Error(`MCP tool error (${name}): ${text}`);
  try { return JSON.parse(text); } catch { return text; }
}

async function submitContractUpdate({ contract, receiveName, parameterHex, energy }) {
  const nonce = (await grpc.getNextAccountNonce(AccountAddress.fromBase58(owner))).nonce;
  const tx = Transaction.updateContract(
    {
      amount: CcdAmount.fromMicroCcd(0n),
      address: { index: BigInt(contract.index), subindex: BigInt(contract.subindex) },
      receiveName: ReceiveName.fromString(receiveName),
      message: Parameter.fromJSON(parameterHex),
    },
    Energy.create(BigInt(energy))
  )
    .addMetadata({ sender: AccountAddress.fromBase58(owner), nonce, expiry: TransactionExpiry.futureMinutes(10) })
    .build();
  const finalized = await Transaction.signAndFinalize(tx, buildBasicAccountSigner(ownerKey));
  const hash = await grpc.sendTransaction(finalized);
  const hashHex = hash.toString();
  console.log(`  tx sent: ${hashHex}`);
  const status = await grpc.waitForTransactionFinalization(hash);
  console.log(`  finalized: ${status.summary?.type} / ${status.summary?.transactionType}`);
  return { hashHex, status };
}

function sha256Hex(text) { return createHash("sha256").update(text, "utf8").digest("hex"); }

// ---- 1. Register with the v1 card hash (card v1 written by the probe) ----
const v1 = fs.readFileSync("agent-card.json", "utf8");
const v1Sha = sha256Hex(v1);
console.log("card v1 sha256:", v1Sha);
let registerTx;
if (!state.registerTxHash) {
  const payload = await mcpCall("build_register", { sender: owner, agent_uri: CARD_URL, metadata_hash_hex: v1Sha });
  console.log("build_register:", payload.receive_name, "energy:", payload.suggested_energy);
  registerTx = await submitContractUpdate({
    contract: payload.contract_address,
    receiveName: payload.receive_name,
    parameterHex: payload.parameter_hex,
    energy: payload.suggested_energy,
  });
  state.registerTxHash = registerTx.hashHex;
  state.registerCardSha256 = v1Sha;
  fs.writeFileSync("secrets/testnet-wallet.json", JSON.stringify(state, null, 2));
} else {
  console.log("register already done:", state.registerTxHash);
}

// ---- 2. Discover the minted token_id + badge (token address) ----
const agents = await mcpCall("list_agents", { owner, limit: 10 });
console.log("list_agents(owner):", JSON.stringify(agents).slice(0, 2000));
const mine = Array.isArray(agents?.agents) ? agents.agents : Array.isArray(agents) ? agents : [];
if (!mine.length) throw new Error("No agents found for owner after register");
const newest = mine.reduce((a, b) => (Number(b.token_id ?? b.tokenId ?? 0) > Number(a.token_id ?? a.tokenId ?? 0) ? b : a));
const tokenId = Number(newest.token_id ?? newest.tokenId);
console.log("newest agent record:", JSON.stringify(newest));
const agentInfo = await mcpCall("agent_of", { token_id: tokenId });
console.log("agent_of:", JSON.stringify(agentInfo).slice(0, 2000));
const tokenAddress = agentInfo?.token_address || newest.token_address || newest.tokenAddress;
if (!tokenId || !tokenAddress) throw new Error("Could not determine token_id/token_address from MCP");
state.agentTokenId = tokenId;
state.agentTokenAddress = tokenAddress;
console.log(`TOKEN #${tokenId} badge ${tokenAddress}`);

// ---- 3. Final card (real token_id + badge), pinned via setAgentURI ----
const template = fs.readFileSync("concordium/agent-card.template.json", "utf8");
const finalCard = template
  .replaceAll("__TOKEN_ID__", String(tokenId))
  .replaceAll("__BADGE__", tokenAddress)
  .replaceAll("__OWNER__", owner);
fs.writeFileSync("agent-card.json", finalCard);
const finalSha = sha256Hex(finalCard);
console.log("FINAL card sha256:", finalSha);
console.log("FINAL card URL:", CARD_URL);

if (!state.setAgentUriTxHash) {
  const payload = await mcpCall("build_set_agent_uri", { token_id: tokenId, agent_uri: CARD_URL, metadata_hash_hex: finalSha, sender: owner });
  console.log("build_set_agent_uri:", payload.receive_name, "energy:", payload.suggested_energy);
  const setUriTx = await submitContractUpdate({
    contract: payload.contract_address,
    receiveName: payload.receive_name,
    parameterHex: payload.parameter_hex,
    energy: payload.suggested_energy,
  });
  state.setAgentUriTxHash = setUriTx.hashHex;
  state.agentCardSha256 = finalSha;
  state.agentCardUrl = CARD_URL;
  fs.writeFileSync("secrets/testnet-wallet.json", JSON.stringify(state, null, 2));
} else {
  console.log("setAgentURI already done:", state.setAgentUriTxHash);
  state.agentCardSha256 = finalSha;
  state.agentCardUrl = CARD_URL;
  fs.writeFileSync("secrets/testnet-wallet.json", JSON.stringify(state, null, 2));
}

// ---- 4. Verification attempts (card fetch needs the repo push; record raw) ----
await sleep(3000);
try {
  const badge = await (await fetch(`https://agent-registry-mcp.concordium.com/v1/badge-check/${tokenAddress}`)).json();
  console.log("badge-check now:", JSON.stringify({ badge_valid: badge.badge_valid, checks: badge.checks, issues: badge.issues }));
  state.badgeCheckBeforePush = badge;
} catch (e) { console.log("badge-check error:", e.message); }
try {
  const verify = await mcpCall("verify_agent_card", { token_id: tokenId, fetch: true });
  console.log("verify_agent_card now:", JSON.stringify(verify).slice(0, 1000));
  state.verifyAgentCardBeforePush = verify;
} catch (e) { console.log("verify_agent_card error:", e.message); }
fs.writeFileSync("secrets/testnet-wallet.json", JSON.stringify(state, null, 2));
console.log("DONE. token_id:", tokenId, "badge:", tokenAddress, "finalSha:", finalSha);
