# Demo video script — Nusantara Trip Agents, Verified by Concordium (≤3 min)

Narration (English, ~2:30). Screen: trip planner + demo server + CCDExplorer.

| Time | Say | Show |
| --- | --- | --- |
| 0:00–0:20 | "Planning a trip in Indonesia usually means trusting an agent you know nothing about. Nusantara Trip Agents plans the trip — and now proves who stands behind it." | Trip Planner home, Verified by Concordium banner |
| 0:20–0:50 | "Pick Labuan Bajo, five days, two people. The planner asks the Destination Guide and the Budget Estimator — only after you approve each one — and builds the itinerary." | Plan form → consent cards → itinerary + IDR 25.8M estimate |
| 0:50–1:20 | "The agent is registered in Concordium's Agent Registry on testnet. Here is its badge — live-verified, owner and card hash matching on-chain." | `GET /api/badge` → badge_valid true; Agent Card JSON |
| 1:20–2:00 | "The premium plan costs 0.1 testnet CCD. The server answers 402; the agent signs, the sponsor pays the gas, and the payment settles on testnet." | `GET /api/plan/premium` → 402 → paid 200 → CCDExplorer tx |
| 2:00–2:30 | "Every paid plan lands in a hash-chained audit log, anchored on-chain — so the owner can't rewrite history. That's accountable travel planning, ready for mainnet." | `/api/audit` → RegisterData tx on CCDExplorer |

Record with screen capture + voiceover; export ≤3 min MP4, upload unlisted to YouTube and link it in the Encode submission.
