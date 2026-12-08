# SUBMISSION — Concordium Trusted Agents Hackathon (Encode Club)

Status: **READY TO SUBMIT — repo public + badge verified live (`badge_valid:
true`, token #1993, badge `JyP9XgRiwncYzZroZv4o1`). Remaining: record demo
video (script in `VIDEO-SCRIPT.md`) + create project & submit on the Encode
portal (needs Encode login in the user browser — parent to do).**
Deadline: **9 Dec 2026 23:59 UTC / 10 Dec 06:59 WIB**.

## Project

- **Name:** Nusantara Trip Agents — Verified by Concordium
- **Repo (to create):** https://github.com/rizalarkana77/nusantara-trip-agents-verified
- **Demo video:** ≤3 min, script in `VIDEO-SCRIPT.md` (record after on-chain
  proof is final; upload unlisted to YouTube, paste link here)
- **CCDExplorer link:** see `EVIDENCE.md` (agent registration tx / badge)

## What we built

Nusantara Trip Agents — an Indonesian trip-planning agent that already runs
(Trip Planner + Destination Guide + Budget Estimator, cross-site delegation
with visitor consent, BYOK) — made accountable on Concordium testnet:

1. **Agent Registry (CIS-8004) + Verified by Concordium badge** — agent NFT
   registered on testnet `<12802,0>`; Agent Card hosted at
   `agent-card.json`, SHA-256 pinned on-chain via `setAgentURI`.
2. **x402 payments, gas sponsored** — premium itinerary endpoint answers
   HTTP 402 (0.1 testnet CCD); Protocol 10 sponsored `TransferWithMemo`
   settles it; the calling agent pays 0 CCD gas.
3. **Audit trail** — every paid plan enters a hash-chained log
   (`nta-audit:v1:<hash>`) anchored on-chain as a `RegisterData` tx.

## Concordium components

Agent Registry (CIS-8004) · Verified by Concordium badge · x402 on Concordium ·
sponsored transactions · on-chain data registration (`RegisterData`) ·
Agent Registry MCP server (badge verification).

## Eligibility note

Checkpoint 1 (22 Nov, create project + team + idea) passed before this build
started. The official Encode page does **not** state that new projects are
blocked after Checkpoint 1 — it only lists it as a key date and says final
submissions close 9 Dec 23:59 UTC. This project was created on the Encode
portal on 8 Dec; if the portal refuses a new project, that will be reported
here verbatim and the build stops at the portal step (all on-chain work is
still real and reusable).

## Path to production

Mainnet re-registration (`<10082,0>`, real verified ID) → price premium plan
in a PLT stablecoin → managed sponsor wallet with spending cap → host the
three sites + demo server (Netlify) and re-pin the hosted card URL.
