// Nusantara Trip Agents — Verified by Concordium demo server (Node stdlib only).
// - GET /                     demo console (badge status + premium plan flow)
// - GET /.well-known/agent-card.json   the registered Agent Card (exact bytes)
// - GET /api/badge            live badge-check from the official registry service
// - GET /api/plan/premium     HTTP 402 x402-style challenge (0.1 CCD testnet, sponsored
//                             fees) unless a PAYMENT-SIGNATURE header is present; with
//                             a signature the request is logged to the hash-chained
//                             audit log. Real settlement runs in scripts/x402-pay.mjs
//                             (Protocol 10 sponsored TransferWithMemo on testnet).
// - GET /api/audit            the audit log + chain verification
// Env: PORT (default 4022). Testnet only. No real money.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAuditEntry, verifyChain, sha256Hex } from "./audit.mjs";
import { checkBadge } from "./verify-badge.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 4022);

const cardPath = path.join(ROOT, "agent-card.json");
const cardBytes = fs.existsSync(cardPath) ? fs.readFileSync(cardPath) : null;
const card = cardBytes ? JSON.parse(cardBytes.toString("utf8")) : null;
const badge = card?.capabilities?.extensions
  ?.find((e) => e.uri.endsWith("/concordium-badge/v1"))
  ?.params?.tokenAddress?.split("cis-2:")[1] ?? null;
const owner = card?.capabilities?.extensions
  ?.find((e) => e.uri.endsWith("/concordium-badge/v1"))
  ?.params?.owner?.account?.split(":").pop() ?? null;

const auditLog = [];
function logAudit(action, requestDigest, detail = {}) {
  const prev = auditLog.length ? auditLog[auditLog.length - 1].hash : "GENESIS";
  const entry = createAuditEntry({ prevHash: prev, seq: auditLog.length + 1, action, actorBadge: badge, requestDigest, detail });
  auditLog.push(entry);
  return entry;
}

const PRICE_MICRO_CCD = 100_000; // 0.1 CCD

function paymentRequirements() {
  return {
    scheme: "exact",
    network: "ccd:4221332d34e1694168c2a0c0b3fd0f27",
    amount: String(PRICE_MICRO_CCD),
    asset: "CCD",
    payTo: owner,
    sponsor: owner,
    sponsoredFees: true,
    description: "Premium itinerary (verified plan + budget + audit anchor) — 0.1 testnet CCD, gas sponsored",
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const send = (status, obj, headers = {}) => {
    res.writeHead(status, { "content-type": "application/json", ...headers });
    res.end(JSON.stringify(obj, null, 2));
  };

  if (url.pathname === "/.well-known/agent-card.json" || url.pathname === "/agent-card.json") {
    if (!cardBytes) return send(404, { error: "agent-card.json not yet registered" });
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(cardBytes);
  }
  if (url.pathname === "/api/badge") {
    if (!badge) return send(404, { error: "no badge yet" });
    try {
      return send(200, await checkBadge(badge));
    } catch (e) {
      return send(502, { error: String(e) });
    }
  }
  if (url.pathname === "/api/audit") {
    return send(200, { entries: auditLog, verification: verifyChain(auditLog) });
  }
  if (url.pathname === "/api/plan/premium") {
    const sig = req.headers["payment-signature"];
    if (!sig) {
      const challenge = { accepts: [paymentRequirements()] };
      return send(402, { error: "payment_required", challenge }, { "payment-required": Buffer.from(JSON.stringify(challenge)).toString("base64") });
    }
    // A real client settles via scripts/x402-pay.mjs and passes the tx hash here.
    const txHash = url.searchParams.get("tx") || null;
    const digest = sha256Hex(`${req.method} ${url.pathname} ${sig.slice(0, 32)}`);
    const entry = logAudit("premium-plan.served", digest, { paymentSignaturePrefix: sig.slice(0, 16), txHash });
    return send(200, {
      plan: { destination: "Labuan Bajo", days: 5, travelers: 2, style: "midrange", totalIdr: 25800000 },
      payment: { txHash, explorer: txHash ? `https://ccdexplorer.io/testnet/transaction/${txHash}` : null },
      audit: entry,
      badge,
    });
  }
  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(`<!doctype html><title>Nusantara Trip Agents — Verified by Concordium</title>
<h1>Nusantara Trip Agents — Verified by Concordium</h1>
<p>Badge: <code>${badge ?? "not registered yet"}</code> — <a href="/api/badge">live badge check</a></p>
<p>Agent Card: <a href="/.well-known/agent-card.json">/.well-known/agent-card.json</a> (SHA-256 ${cardBytes ? sha256Hex(cardBytes) : "—"})</p>
<p>Premium plan: <a href="/api/plan/premium">GET /api/plan/premium</a> — answers HTTP 402 (0.1 testnet CCD, gas sponsored) until paid.</p>
<p>Audit log: <a href="/api/audit">/api/audit</a> — hash-chained, anchored on Concordium testnet as <code>nta-audit:v1:&lt;hash&gt;</code> RegisterData txs.</p>
<p>Trip planner demo: open <code>trip-planner/index.html</code> (static, BYOK).</p>`);
  }
  return send(404, { error: "not found" });
});

server.listen(PORT, "127.0.0.1", () => console.log(`Verified demo server on http://127.0.0.1:${PORT} (badge ${badge ?? "pending"})`));
