# Nusantara Trip Agents — Verified by Concordium

**Concordium Trusted Agents Hackathon (Encode Club)** — submission deadline
9 Dec 2026 23:59 UTC (10 Dec 06:59 WIB). Free, online, testnet only.

An Indonesian trip-planning agent that already runs (built for the Cognizant
Open Agentic Web Challenge: Trip Planner + Destination Guide + Budget
Estimator, delegating across sites with visitor consent) — now made
accountable on Concordium testnet:

1. **Verifiable identity (CIS-8004 / ERC-8004 + Verified by Concordium badge)**
   — the agent is registered in the Agent Registry on Concordium testnet
   (`<12802,0>`); its Agent Card is hosted at `agent-card.json` and its
   SHA-256 is pinned on-chain. Verify live:
   `https://agent-registry-mcp.concordium.com/v1/badge-check/<badge>`
   (see `EVIDENCE.md` for the badge, token id and tx hashes).
2. **x402 payments, gas sponsored** — the premium itinerary endpoint answers
   HTTP 402 (0.1 testnet CCD, Protocol 10 sponsored transaction: the calling
   agent pays 0 CCD gas). Real settlement: `scripts/x402-pay.mjs`.
3. **Accountability / audit trail** — every paid plan is written to a
   hash-chained audit log (`concordium/audit.mjs`, memo `nta-audit:v1:<hash>`)
   and anchored on Concordium testnet as a `RegisterData` transaction
   (EU AI Act Art. 12 record-keeping shape: who, what, when, payment ref).

## Layout

| Path | What it is |
| --- | --- |
| `trip-planner/`, `destination-guide/`, `budget-estimator/` | The existing Nusantara Trip Agents (static sites, BYOK) |
| `agent-card.json` | Registered Agent Card (ERC-8004 + A2A, badge extension) |
| `concordium/server.mjs` | Demo server: card, live badge check, 402 premium plan, audit log |
| `concordium/verify-badge.mjs` | `node concordium/verify-badge.mjs` — live badge verification |
| `concordium/audit.mjs` | Hash-chained audit log |
| `scripts/` | On-chain scripts (identity/account, faucet, register, pin, x402 pay, anchor) |
| `EVIDENCE.md` | All testnet proof: addresses, token id, badge, tx hashes, CCDExplorer links |
| `SUBMISSION.md` | Encode submission fields (draft until the project page is filled) |
| `VIDEO-SCRIPT.md` | Demo video script (≤3 min) |

## Run locally

```shell
npm install
node concordium/server.mjs          # demo console on http://127.0.0.1:4022
# trip planner (from the Cognizant build; see trip-planner/README.md):
node ../cognizant-trip-agents/_reference/skills/agentify-website/scripts/serve_site.mjs trip-planner --port 8080 --open-as 127.0.0.1
node --test concordium/tests/audit.test.mjs
node concordium/verify-badge.mjs    # live badge check (needs agent-card.json)
```

## Concordium components used

- Agent Registry (CIS-8004) + Verified by Concordium badge
- x402 on Concordium (`@x402/concordium` pattern via Protocol 10 sponsored
  `TransferWithMemo`) — see `scripts/x402-pay.mjs`
- Sponsored transactions (facilitator/owner pays gas)
- On-chain data registration (`RegisterData`) for the audit-log anchor
- Agent Registry MCP server (`agent-registry-mcp.concordium.com`) for badge
  verification — no new contract deployment; the official registry is used.

## Path to production

1. Mainnet: re-register the same Agent Card on mainnet registry `<10082,0>`
   with a real verified Concordium ID (testnet used the free Test IDP).
2. Price the premium plan in a PLT stablecoin (e.g. EURR) instead of CCD.
3. Move the sponsor key to a managed wallet with a spending cap; move the
   audit log to shared storage.
4. Host the three trip sites + demo server on Netlify (headers already in
   each site) and point the Agent Card URL at the hosted card before pinning.

## Keys

Testnet keys live only in `secrets/` (gitignored, mode 600). Never commit
them. No real money, no mainnet keys in this repo.
