// Hash-chained audit log for Nusantara Trip Agents (Verified by Concordium).
// Each record: {seq, ts, action, actorBadge, requestDigest, prevHash, hash}
// hash = SHA-256(canonical JSON without the hash field). On-chain anchor memo:
//   nta-audit:v1:<hash>  (submitted as a Concordium RegisterData tx — see
//   scripts/anchor-audit.mjs; the memo is also carried in the x402 payment).
import { createHash } from "node:crypto";

export function canonical(obj) {
  if (obj === null || typeof obj !== "object") return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(canonical).join(",")}]`;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(obj[k])}`)
    .join(",")}}`;
}

export function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function createAuditEntry({ prevHash = "GENESIS", seq = 1, action, actorBadge, requestDigest, detail = {} }) {
  const entry = {
    seq,
    ts: new Date().toISOString(),
    action,
    actorBadge,
    requestDigest,
    detail,
    prevHash,
  };
  entry.hash = sha256Hex(canonical(entry));
  entry.onChainMemo = `nta-audit:v1:${entry.hash.slice(0, 32)}`;
  return entry;
}

export function verifyChain(entries) {
  let prev = "GENESIS";
  for (const e of entries) {
    if (e.prevHash !== prev) return { ok: false, at: e.seq, reason: "prevHash mismatch" };
    const { hash, onChainMemo, ...rest } = e;
    if (sha256Hex(canonical(rest)) !== hash) return { ok: false, at: e.seq, reason: "hash mismatch" };
    prev = hash;
  }
  return { ok: true, head: prev, count: entries.length };
}
