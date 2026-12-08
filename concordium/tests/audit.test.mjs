import test from "node:test";
import assert from "node:assert/strict";
import { createAuditEntry, verifyChain, sha256Hex, canonical } from "../audit.mjs";

test("audit chain links and verifies", () => {
  const e1 = createAuditEntry({ action: "premium-plan.served", actorBadge: "TEST", requestDigest: sha256Hex("req1") });
  const e2 = createAuditEntry({ prevHash: e1.hash, seq: 2, action: "premium-plan.served", actorBadge: "TEST", requestDigest: sha256Hex("req2") });
  assert.equal(e2.prevHash, e1.hash);
  assert.equal(e1.onChainMemo.startsWith("nta-audit:v1:"), true);
  assert.deepEqual(verifyChain([e1, e2]), { ok: true, head: e2.hash, count: 2 });
});

test("tampered entry fails verification", () => {
  const e1 = createAuditEntry({ action: "x", actorBadge: "T", requestDigest: "d" });
  const bad = { ...e1, action: "y" };
  assert.equal(verifyChain([bad]).ok, false);
});

test("canonical JSON is key-order independent", () => {
  assert.equal(canonical({ b: 1, a: { d: 4, c: 3 } }), canonical({ a: { c: 3, d: 4 }, b: 1 }));
});
