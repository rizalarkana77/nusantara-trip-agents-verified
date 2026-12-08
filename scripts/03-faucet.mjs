// Step 3: Claim testnet CCD from the faucet for the owner account, then
// verify the balance via gRPC. Also fund the client account (faucet is
// once per account, so the client gets its own drop).
import { AccountAddress, ConcordiumGRPCWebClient } from "@concordium/web-sdk";
import fs from "node:fs";

const WALLET_FILE = "secrets/testnet-wallet.json";
const state = JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"));
const grpc = new ConcordiumGRPCWebClient("https://grpc.testnet.concordium.com", 20000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function faucet(address, label) {
  const res = await fetch(`https://wallet-proxy.testnet.concordium.com/v0/testnetGTUDrop/${address}`, { method: "PUT" });
  const text = await res.text();
  console.log(`[${label}] faucet HTTP ${res.status}: ${text.slice(0, 300)}`);
  if (!res.ok) throw new Error(`faucet failed for ${label}: HTTP ${res.status} ${text.slice(0, 200)}`);
  return text;
}

async function balance(address) {
  const info = await grpc.getAccountInfo(AccountAddress.fromBase58(address));
  return BigInt(info.accountAmount.microCcdAmount);
}

for (const [label, key] of [["owner", "accountAddress"], ["client", "clientAccountAddress"]]) {
  const address = state[key];
  const before = await balance(address);
  console.log(`[${label}] ${address} balance before: ${before} microCCD`);
  if (before === 0n) {
    await faucet(address, label);
    let after = 0n;
    for (let i = 0; i < 24; i++) {
      await sleep(5000);
      after = await balance(address);
      if (after > 0n) break;
    }
    console.log(`[${label}] balance after faucet: ${after} microCCD (${Number(after) / 1e6} CCD)`);
    state[label === "owner" ? "faucetTxChecked" : "clientFaucetTxChecked"] = true;
    state[label === "owner" ? "ownerBalanceMicroCcd" : "clientBalanceMicroCcd"] = after.toString();
    if (after === 0n) throw new Error(`faucet drop did not arrive for ${label}`);
  } else {
    console.log(`[${label}] already funded, skipping faucet`);
    state[label === "owner" ? "ownerBalanceMicroCcd" : "clientBalanceMicroCcd"] = before.toString();
  }
}
fs.writeFileSync(WALLET_FILE, JSON.stringify(state, null, 2));
console.log("SAVED balances to", WALLET_FILE);
