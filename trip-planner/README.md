# Nusantara Trip Planner

Plan an Indonesian itinerary: destinations, days, travelers, trip style and
budget, checked against pacing rules and saved with a code. One of three
linked Nusantara Trip Agents sites (see `../README.md`).

## Run

From the project root (`cognizant-trip-agents/`):

```shell
node _reference/skills/agentify-website/scripts/serve_site.mjs trip-planner --port 8080 --open-as 127.0.0.1
```

Open http://127.0.0.1:8080/. The assistant needs your own LLM key in
**⚙ AI model settings** (BYOK). Your messages, and the page data the
assistant reads, go to the provider you pick. After trying your key, delete
the saved setup in the settings, then close the tab.

## Files

- `index.html`, `styles.css` — the page and the assistant section.
- `js/planner-data.js` — destination choices, trip styles, pacing rules, partner links.
- `js/app.js` — page state: itinerary form, version, saved itineraries.
- `site-actions.js` — the `website_*` tools: `get_planner_state`, `check_itinerary`,
  `fill_itinerary_form` (write), `clear_itinerary_form` (write), `save_itinerary` (irreversible, confirmed).
- `nusantara_trip_planner.hocon` → `nusantara_trip_planner.network.json` (built, never hand-edited).
- `agent-manifest.json`, `agent-mcp.json`, `links.json`, `.well-known/` — public bundle + discovery.
- `bridge/` — `action-bridge.html` + `agent-manifest.json` (written by the build) and
  `bridge-actions.js` (the `get_planner_state` read shared with other agent sites).
- `runtime/` — the skill's browser runtime, copied unchanged.
- `tests/` — Node tests with a scripted model.
- `_headers` — CORS headers for Netlify-style static hosting.

## Network

Network URL: `http://127.0.0.1:8080/nusantara_trip_planner` locally. Other
agent sites that call it get the `get_planner_state` read its bridge shares;
their assistant points to this site's page for anything else. A calling
site's visitor also gets a consent card for each partner this network asks.

## Linked sites

This planner calls two partner networks, each after the visitor agrees on a
consent card:

- **Nusantara Destination Guide** — `http://localhost:8081/nusantara_destination_guide`.
  Asked for destination facts (fits, attractions, seasons, ideal stays). Its bridge
  shares its reads with this site's origin.
- **Nusantara Budget Estimator** — `http://[::1]:8083/nusantara_budget_estimator`.
  Asked for trip cost estimates. Its bridge shares its reads with this site's origin.

Serve the partners from the project root:

```shell
node _reference/skills/agentify-website/scripts/serve_site.mjs destination-guide --port 8081 --open-as localhost
node _reference/skills/agentify-website/scripts/serve_site.mjs budget-estimator --host ::1 --port 8083
```

Different host names keep the runtime's key cookie from reaching the other
sites. The consent card shows the partner's label, host and the first 140
characters of the request; **Always allow** skips the card for every partner
on that host until the page is reloaded. A request contains only trip facts
(interests, days, travelers, style) — the assistant is told never to put
names, emails, phone numbers or booking codes in it, though the runtime does
not filter it, so check it on the card. The partner's network runs in this
browser on the visitor's key, with only the reads its bridge shares, and a
call costs more than the card's token estimate. Neither partner shares a
write, so nothing is booked from this chat.

Before hosting, replace the localhost partner URLs with the https ones in
the HOCON `tools` + `link_labels`, the manifest `allowed_peers`, the partner
links in `js/planner-data.js` and `index.html`, then rebuild and re-run
`check_partner.mjs`.
