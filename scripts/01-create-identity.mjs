// Step 1: Create a fresh Concordium testnet identity via the Test IDP (Personal).
// Flow (per Concordium example wallet): build identity request with web-sdk,
// GET the IDP issuanceStart URL with the request in `state`, follow the
// redirect to the IDP form, submit the form (test IDP: defaults, no real ID),
// follow the redirect back to our redirect_uri which carries #code_uri=<url>,
// then poll that URL until the identity object is ready.
// Saves everything to secrets/testnet-wallet.json (mode 600). NEVER log the seed.
import { generateMnemonic, mnemonicToSeedSync } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english";
import {
  ConcordiumGRPCWebClient,
  ConcordiumHdWallet,
  createIdentityRequestWithKeys,
} from "@concordium/web-sdk";
import fs from "node:fs";
import path from "node:path";

const WALLET_FILE = path.resolve("secrets/testnet-wallet.json");
const WALLET_PROXY = "https://wallet-proxy.testnet.concordium.com";
const REDIRECT_URI = "http://localhost:8931/confirm-identity";
const IP_IDENTITY = 0; // Test IDP (Personal)
const IDENTITY_INDEX = 0;

class Jar {
  constructor() { this.cookies = new Map(); }
  store(res) {
    const setCookie = res.headers.getSetCookie?.() || [];
    for (const c of setCookie) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      if (i > 0) this.cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
  }
  header() {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}
const jar = new Jar();
async function req(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    redirect: "manual",
    headers: { ...(jar.header() ? { cookie: jar.header() } : {}), ...(opts.headers || {}) },
  });
  jar.store(res);
  return res;
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

const mnemonic = generateMnemonic(wordlist, 256);
const seedHex = Buffer.from(mnemonicToSeedSync(mnemonic)).toString("hex");
const wallet = ConcordiumHdWallet.fromHex(seedHex, "Testnet");
console.log("mnemonic generated (24 words, stored in secrets file only)");

// 1. Identity provider info + global cryptographic parameters
const providers = await (await fetch(`${WALLET_PROXY}/v1/ip_info`)).json();
const idp = providers.find((p) => p.ipInfo.ipIdentity === IP_IDENTITY);
if (!idp) throw new Error("Test IDP not found in ip_info");
console.log("IDP:", idp.ipInfo.ipDescription.name, "| issuanceStart:", idp.metadata.issuanceStart);

const grpc = new ConcordiumGRPCWebClient("https://grpc.testnet.concordium.com", 20000);
const globalContext = await grpc.getCryptographicParameters();
console.log("global cryptographic parameters fetched");

// 2. Identity request (keys derived from seed, identity index 0)
const prfKey = wallet.getPrfKey(IP_IDENTITY, IDENTITY_INDEX).toString("hex");
const idCredSec = wallet.getIdCredSec(IP_IDENTITY, IDENTITY_INDEX).toString("hex");
const blindingRandomness = wallet.getSignatureBlindingRandomness(IP_IDENTITY, IDENTITY_INDEX).toString("hex");
const arThreshold = Math.min(Object.keys(idp.arsInfos).length - 1, 255);
const idObjectRequest = createIdentityRequestWithKeys({
  ipInfo: idp.ipInfo,
  globalContext,
  arsInfos: idp.arsInfos,
  arThreshold,
  prfKey,
  idCredSec,
  blindingRandomness,
});
console.log("identity request built");

// 3. Send request to IDP (expect redirect to the issuance form)
const params = new URLSearchParams({
  scope: "identity",
  response_type: "code",
  redirect_uri: REDIRECT_URI,
  state: JSON.stringify({ idObjectRequest }),
});
let res = await req(`${idp.metadata.issuanceStart}?${params.toString()}`);
console.log("IDP initial response:", res.status, "location:", res.headers.get("location"));
if (res.status < 300 || res.status >= 400 || !res.headers.get("location")) {
  throw new Error(`IDP did not redirect as expected (HTTP ${res.status}): ${(await res.text()).slice(0, 500)}`);
}
let formUrl = new URL(res.headers.get("location"), idp.metadata.issuanceStart).toString();

// 4. Fetch the issuance form
res = await req(formUrl);
const formHtml = await res.text();
console.log("form page:", res.status, "url:", res.url, "bytes:", formHtml.length);
fs.writeFileSync("/tmp/idp-form.html", formHtml);

// 5. Parse the (single) HTML form and submit it with its default values
const formMatch = formHtml.match(/<form[^>]*>/i);
if (!formMatch) throw new Error("No <form> found on IDP page — manual browser step needed; see /tmp/idp-form.html");
const actionMatch = formMatch[0].match(/action="([^"]*)"/i);
const methodMatch = formMatch[0].match(/method="([^"]*)"/i);
const submitUrl = new URL(actionMatch ? actionMatch[1] : "", res.url).toString();
const method = (methodMatch ? methodMatch[1] : "post").toUpperCase();
console.log("form:", method, submitUrl);
const fields = {};
for (const m of formHtml.matchAll(/<input[^>]*>/gi)) {
  const tag = m[0];
  const name = tag.match(/name="([^"]*)"/i)?.[1];
  if (!name) continue;
  const type = (tag.match(/type="([^"]*)"/i)?.[1] || "text").toLowerCase();
  if (type === "checkbox" || type === "radio") {
    if (/checked/i.test(tag)) fields[name] = tag.match(/value="([^"]*)"/i)?.[1] ?? "on";
    continue;
  }
  fields[name] = tag.match(/value="([^"]*)"/i)?.[1] ?? "";
}
for (const m of formHtml.matchAll(/<select[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/select>/gi)) {
  const sel = m[2].match(/<option[^>]*selected[^>]*value="([^"]*)"/i) || m[2].match(/<option[^>]*value="([^"]*)"/i);
  if (sel) fields[m[1]] = sel[1];
}
for (const m of formHtml.matchAll(/<textarea[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/textarea>/gi)) {
  fields[m[1]] = m[2];
}
// Fill the fictional test attributes the IDP's own "Randomize" button would
// generate (test IDP requires an idDocNo or nationalIdNo; empty attributes
// make the create step fail with HTTP 500). Dates as YYYYMMDD, as the
// page's formdata handler sends them. Identity expiry: current year + 10.
const now = new Date();
const mm = String(now.getMonth() + 1).padStart(2, "0");
const dd = "14";
Object.assign(fields, {
  firstName: "Soren",
  lastName: "Lindholm",
  sex: "1",
  dob: "19900514",
  countryOfResidence: "DK",
  nationality: "DK",
  idDocType: "1",
  idDocNo: "TEST-DOC-123456",
  idDocIssuer: "DK",
  idDocIssuedAt: "20240114",
  idDocExpiresAt: "20310114",
  nationalIdNo: "TEST-N-123456",
  taxIdNo: "TEST-T-123456",
  expiry: `${now.getFullYear() + 10}-${mm}`,
});
delete fields.fail;
console.log("form fields:", JSON.stringify(fields).slice(0, 2000));

res = await req(submitUrl, {
  method,
  headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams(fields).toString(),
});
console.log("form submit:", res.status, "location:", res.headers.get("location"));
// Follow the redirect chain (IDP creates the identity, then redirects back
// to our redirect_uri carrying #code_uri=<poll-url>).
let codeUri = null;
let next = res.headers.get("location") || "";
for (let hop = 0; hop < 10 && next && !codeUri; hop++) {
  if (next.includes("code_uri=")) {
    codeUri = decodeURIComponent(next.split("code_uri=")[1].split("&")[0]);
    break;
  }
  const url = new URL(next, submitUrl).toString();
  console.log(`redirect hop ${hop}: GET ${url.slice(0, 160)}`);
  res = await req(url);
  console.log(`  -> ${res.status} location: ${res.headers.get("location")}`);
  next = res.headers.get("location") || "";
  if (!next && res.url.includes("code_uri=")) {
    codeUri = decodeURIComponent(res.url.split("code_uri=")[1].split("&")[0]);
  }
}
if (!codeUri) {
  const body = await res.text().catch(() => "");
  fs.writeFileSync("/tmp/idp-after-submit.html", body.slice(0, 200000));
  throw new Error(`IDP flow did not return code_uri. Last location: ${next}. Body saved to /tmp/idp-after-submit.html`);
}
console.log("code_uri:", codeUri);

// 6. Poll the code_uri until the identity is ready
let identityObject = null;
for (let i = 0; i < 60; i++) {
  const r = await (await fetch(codeUri)).json();
  console.log(`poll ${i}: status=${r.status}`);
  if (r.status === "done") { identityObject = r.token.identityObject.value; break; }
  if (r.status === "error") throw new Error(`IDP identity error: ${r.detail}`);
  await sleep(5000);
}
if (!identityObject) throw new Error("Timed out waiting for identity object");

// 7. Save secrets (seed + identity object + provider). No seed is ever printed.
const state = {
  network: "Testnet",
  mnemonic,
  seedHex,
  identityIndex: IDENTITY_INDEX,
  ipIdentity: IP_IDENTITY,
  ipInfo: idp.ipInfo,
  arsInfos: idp.arsInfos,
  identityObject,
  createdAt: new Date().toISOString(),
};
fs.mkdirSync(path.dirname(WALLET_FILE), { recursive: true });
fs.writeFileSync(WALLET_FILE, JSON.stringify(state, null, 2));
fs.chmodSync(WALLET_FILE, 0o600);
console.log("SAVED:", WALLET_FILE, "(mode 600)");
console.log("Identity validTo:", identityObject?.attributeList?.validTo, "maxAccounts:", identityObject?.attributeList?.maxAccounts);
