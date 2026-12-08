# EVIDENCE — Nusantara Trip Agents, Verified by Concordium (testnet)

Hackathon: Encode Club — Concordium Trusted Agents. Submission deadline
9 Dec 2026 23:59 UTC / 10 Dec 2026 06:59 WIB.
Network: Concordium **testnet** (`ccd:4221332d34e1694168c2a0c0b3fd0f27`,
gRPC `grpc.testnet.concordium.com:20000`). All work free, testnet only, no KYC.
Evidence generated: 8 Dec 2026 ~00:35–00:45 UTC (07:35–07:45 WIB).
Seed/mnemonic are stored ONLY in `secrets/testnet-wallet.json` (mode 600,
gitignored) and are never printed here.

## Identity (Test IDP, no real verification)

- Identity provider: **Test IDP (Personal)**, `ipIdentity` 0, via
  `https://id-service.testnet.concordium.com` (identity request built with
  `@concordium/web-sdk`, form submitted programmatically with the IDP's own
  fictional test attributes — no browser step needed).
- Identity `validTo`: **203612**, `maxAccounts`: 200, identity index 0.

## Accounts (new, ours — not the cipherhouse reference accounts)

| Role | Address | Creation tx (credential deployment) |
| --- | --- | --- |
| Owner / sponsor (cred 0) | `3JzVw78Fz7rkCeKFqChqjW3CXmUjQb4TYMRNY2dyjiigUa2CNy` | `99d2b4ae6976794b2259d6a0c6c66c21cdb96cc3316080967e83aceddc549506` |
| Client / buyer (cred 1) | `31eLR4sdkEh1i15gtmuUNgxhqXWig3WoyBh446r23duucaLNfs` | `fd82d5ef3baa42373e2066c3fb18fdf1ddf78c53a073a41daf976795002a6dd7` |

- Faucet: `PUT https://wallet-proxy.testnet.concordium.com/v0/testnetGTUDrop/<address>`
  → **20,000 CCD each**. Owner submission `9b705623…98c59c`, client `2946d9b3…6509ae`.
- Balances verified via gRPC at ~00:45 UTC: owner **19,928.76909 CCD**
  (20,000 − gas for register/setAgentURI/audit + 0.2 CCD received),
  client **19,999.8 CCD** (20,000 − 2 × 0.1 CCD payments).

## Agent registration (CIS-8004 `<12802,0>`)

- **Token ID: 1993** — status **Active**, owner = owner account above.
- **Badge (token address, Base58Check): `JyP9XgRiwncYzZroZv4o1`**
- Register tx: `1ccc2ed436d25cb7449ae7fe055442533b386621a29205b6e98b5721335847a2`
  — https://ccdexplorer.io/testnet/transaction/1ccc2ed436d25cb7449ae7fe055442533b386621a29205b6e98b5721335847a2
- Agent Card URL (to be hosted by parent push):
  `https://raw.githubusercontent.com/rizalarkana77/nusantara-trip-agents-verified/main/agent-card.json`
- **Agent Card SHA-256 (FINAL, do not change the file):**
  `2703a0506c38980d0aed57e0a21011a6d58937cf29a12979b975b0efe768fa0c`
- `setAgentURI` tx (pins the final hash on-chain):
  `d317b4f29d83d81f7aa11aace7576d2aeb3114c60b3710b5531fedbee89b08bd`
  — https://ccdexplorer.io/testnet/transaction/d317b4f29d83d81f7aa11aace7576d2aeb3114c60b3710b5531fedbee89b08bd
- On-chain `metadata_hash_hex` (via MCP `verify_agent_card`) already equals the
  final SHA-256 above; `agent_uri` on-chain equals the card URL above.

## Badge verification — NEEDS THE REPO PUSH (parent step)

`badge-check` right now returns `badge_valid: false` **only because the card
URL 404s** (repo `rizalarkana77/nusantara-trip-agents-verified` not pushed yet).
On-chain checks already pass: `on_chain_agent_found: true`,
`status_active: true`, `has_agent_uri: true`. Failing checks are
`card_fetched: false`, `hash_matches_on_chain: false`, `badge_present: false`.

Parent: push `agent-card.json` **byte-for-byte as it is now** to
`rizalarkana77/nusantara-trip-agents-verified/main/agent-card.json`
(SHA-256 must stay `2703a050…fa0c` — do not reformat), then re-run:

```shell
node concordium/verify-badge.mjs
# or: curl https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XgRiwncYzZroZv4o1
```

Expected after push: `badge_valid: true`, and MCP `verify_agent_card`
`match: true`.
Live badge-check URL: https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XgRiwncYzZroZv4o1

## x402 sponsored payment (Protocol 10, testnet, real)

Client pays **0.1 CCD** (100,000 microCCD) to the owner; owner/sponsor
co-signs and pays 100% of the gas. Client balance delta is exactly 100,000
microCCD in both payments (0 gas paid by client); sponsor gas per payment:
7,475,328 microCCD (~0.0075 CCD).

Canonical payment (linked to the audit chain below):

- Tx: `d225503ab1d2905ba4bf120cbd2fbb0c078dad8fec16e378229fa28a79c3d9ed`
  — https://ccdexplorer.io/testnet/transaction/d225503ab1d2905ba4bf120cbd2fbb0c078dad8fec16e378229fa28a79c3d9ed
- Type: `transferWithMemo`, memo `nta-audit:v1:35025e368d24cea179e0d4be160839cc`
- Audit entry 1 hash: `35025e368d24cea179e0d4be160839cc83fa067d1dd8fbd955d6bf8845073deb`

First payment (same amounts, also settled; its wait-call hit a client-side
type bug that was fixed before the rerun — the tx itself is valid):

- Tx: `ce1e67e9178b9dd9f37965bcefa98881caccc46bd49ff0b06a0cb6d6b0bab75a`
  — https://ccdexplorer.io/testnet/transaction/ce1e67e9178b9dd9f37965bcefa98881caccc46bd49ff0b06a0cb6d6b0bab75a
- Memo `nta-audit:v1:4f4707541151a2b2c1202383e05a74da`

## On-chain audit anchor (RegisterData, hash-chained)

- Audit entry 2 hash: `d50cb57fc2e4ad44a4243d5153ce945c8bf1eff2a2ac72e64859e3cc5c759603`
  (prevHash = entry 1 hash above; chain verified `ok: true`, 2 entries)
- Tx: `f61c2c1320ceeeca38a61d0a490e8653b14eb56ab51ecc1efee5f3502eb73014`
  — https://ccdexplorer.io/testnet/transaction/f61c2c1320ceeeca38a61d0a490e8653b14eb56ab51ecc1efee5f3502eb73014
- Type: `registerData`, memo `nta-audit:v1:d50cb57fc2e4ad44a4243d5153ce945c`
  (references payment tx `d225503a…` in its audit detail).

## Scripts (reproducible, in this repo)

- `scripts/01-create-identity.mjs` — mnemonic + Test IDP identity (programmatic)
- `scripts/02-create-accounts.mjs` — credential deployments cred 0 + cred 1
- `scripts/03-faucet.mjs` — faucet claims + balance verification
- `scripts/04-register.mjs` — `build_register` → sign/submit → final card → `build_set_agent_uri`
- `scripts/05-x402-audit.mjs` — sponsored x402 payment + `RegisterData` audit anchor
- `concordium/audit.mjs` — hash-chained audit log (`nta-audit:v1:`)
- `concordium/verify-badge.mjs` — live badge verification (run after repo push)

## Notes / discrepancies

- The scaffold README describes the premium plan as 1 CCD; this run used
  **0.1 CCD** per the task instruction (client → owner, sponsored).
- The `verify_agent_card` `match: false` and `badge_valid: false` results above
  are pre-push only (card URL 404). Nothing on-chain is missing: the
  registered `agent_uri` + `metadata_hash_hex` already match the final card.
