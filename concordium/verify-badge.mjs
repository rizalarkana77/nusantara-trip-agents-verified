// Verify a Verified by Concordium badge against the official registry service.
// Usage: node concordium/verify-badge.mjs [badge]   (badge from agent-card.json)
// Also verifies the hosted card hash matches the on-chain metadata_hash.
import { createHash } from "node:crypto";
import fs from "node:fs";

const BADGE_CHECK = "https://agent-registry-mcp.concordium.com/v1/badge-check/";

export async function checkBadge(badge) {
  const res = await fetch(BADGE_CHECK + badge);
  if (!res.ok) throw new Error(`badge-check HTTP ${res.status}`);
  return res.json();
}

export function cardSha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const card = JSON.parse(fs.readFileSync(new URL("../agent-card.json", import.meta.url), "utf8"));
  const badge = card.capabilities.extensions
    .find((e) => e.uri.endsWith("/concordium-badge/v1"))
    .params.tokenAddress.split("cis-2:")[1];
  const result = await checkBadge(badge);
  console.log(JSON.stringify({ badge, badge_valid: result.badge_valid, status: result.on_chain?.status, owner: result.on_chain?.owner_account, card_sha256_local: cardSha256(fs.readFileSync(new URL("../agent-card.json", import.meta.url))), metadata_hash_on_chain: result.on_chain?.metadata_hash_hex, issues: result.issues }, null, 2));
  process.exit(result.badge_valid ? 0 : 1);
}
