# Nusantara Budget Estimator

What an Indonesian trip costs: daily accommodation, food, local transport
and activities for eight destinations and three travel styles (backpacker,
midrange, comfort), plus return flights from Jakarta — all in IDR. Figures
are planning estimates from this site's tables, not quotes. One of three
linked Nusantara Trip Agents sites (see `../README.md`).

## Run

From the project root (`cognizant-trip-agents/`):

```shell
node _reference/skills/agentify-website/scripts/serve_site.mjs budget-estimator --host ::1 --port 8083
```

Open http://[::1]:8083/. The assistant needs your own LLM key in
**⚙ AI model settings** (BYOK). Your messages, and the page data the
assistant reads, go to the provider you pick. After trying your key, delete
the saved setup in the settings, then close the tab.

## Files

- `index.html`, `styles.css` — the page and the assistant section.
- `js/cost-data.js` — cost tables, estimation rules, partner links.
- `js/app.js` — page state: the estimate form and last estimate.
- `site-actions.js` — the `website_*` tools: `get_estimator_state`,
  `estimate_trip` (reads), `set_estimate_form` (write).
- `nusantara_budget_estimator.hocon` → `nusantara_budget_estimator.network.json` (built, never hand-edited).
- `agent-manifest.json`, `agent-mcp.json`, `links.json`, `.well-known/` — public bundle + discovery.
- `bridge/` — `action-bridge.html` + `agent-manifest.json` (written by the build) and
  `bridge-actions.js` (the two reads shared with the Trip Planner's origin).
- `runtime/` — the skill's browser runtime, copied unchanged.
- `tests/` — Node tests with a scripted model.
- `_headers` — CORS headers for Netlify-style static hosting.

## Network

Network URL: `http://[::1]:8083/nusantara_budget_estimator` locally. Other
agent sites that call it get the reads its bridge shares
(`get_estimator_state`, `estimate_trip`) for the exact origins in
`bridge/bridge-actions.js`; their assistant points to this site's page for
anything else. This site calls no partner itself. Destination facts live on
the Destination Guide and itineraries on the Trip Planner — the assistant
names them and gives their links.

Before hosting, replace the planner's localhost origin in
`bridge/bridge-actions.js` `CALLERS` and the partner links in
`js/cost-data.js` and `index.html` with the https ones, then rebuild.
