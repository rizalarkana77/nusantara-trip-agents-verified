# Nusantara Destination Guide

Eight Indonesian destinations — Bali, Yogyakarta, Labuan Bajo, Mount Bromo,
Raja Ampat, Bandung, Lombok, Lake Toba — with attractions, best seasons and
ideal stays. One of three linked Nusantara Trip Agents sites (see
`../README.md`).

## Run

From the project root (`cognizant-trip-agents/`):

```shell
node _reference/skills/agentify-website/scripts/serve_site.mjs destination-guide --port 8081 --open-as localhost
```

Open http://localhost:8081/. The assistant needs your own LLM key in
**⚙ AI model settings** (BYOK). Your messages, and the page data the
assistant reads, go to the provider you pick. After trying your key, delete
the saved setup in the settings, then close the tab.

## Files

- `index.html`, `styles.css` — the page and the assistant section.
- `js/guide-data.js` — destination data, search rules, partner links.
- `js/app.js` — page state: interest filter, opened destination.
- `site-actions.js` — the `website_*` tools: `get_guide_state`,
  `search_destinations`, `get_destination` (reads), `set_interest_filter`,
  `open_destination` (writes).
- `nusantara_destination_guide.hocon` → `nusantara_destination_guide.network.json` (built, never hand-edited).
- `agent-manifest.json`, `agent-mcp.json`, `links.json`, `.well-known/` — public bundle + discovery.
- `bridge/` — `action-bridge.html` + `agent-manifest.json` (written by the build) and
  `bridge-actions.js` (the three reads shared with the Trip Planner's origin).
- `runtime/` — the skill's browser runtime, copied unchanged.
- `tests/` — Node tests with a scripted model.
- `_headers` — CORS headers for Netlify-style static hosting.

## Network

Network URL: `http://localhost:8081/nusantara_destination_guide` locally.
Other agent sites that call it get the reads its bridge shares
(`get_guide_state`, `search_destinations`, `get_destination`) for the exact
origins in `bridge/bridge-actions.js`; their assistant points to this
site's page for anything else. This site calls no partner itself. Costs live
on the Budget Estimator and itineraries on the Trip Planner — the assistant
names them and gives their links.

Before hosting, replace the planner's localhost origin in
`bridge/bridge-actions.js` `CALLERS` and the partner links in
`js/guide-data.js` and `index.html` with the https ones, then rebuild.
