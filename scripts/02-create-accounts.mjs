// Step 2: Deploy two credentials from the test identity -> two accounts.
// credNumber 0 = owner/sponsor, credNumber 1 = client/buyer.
// Uses createCredentialPayloadNoSeed + signCredentialTransaction, exactly as
// in Concordium's example wallet. Saves addresses + deployment tx hashes.
import {
  AccountAddress,
  AttributesKeys,
  ConcordiumGRPCWebClient,
  ConcordiumHdWallet,
  TransactionExpiry,
  createCredentialPayloadNoSeed,
  getAccountAddress,
  serializeCredentialDeploymentPayload,
  signCredentialTransaction,
} from "@concordium/web-sdk";
import fs from "node:fs";

const WALLET_FILE = "secrets/testnet-wallet.json";
const state = JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"));
const grpc = new ConcordiumGRPCWebClient("https://grpc.testnet.concordium.com", 20000);

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function credentialKeys(credNumber) {
  const wallet = ConcordiumHdWallet.fromHex(state.seedHex, "Testnet");
  const ip = state.ipIdentity, idIdx = state.identityIndex;
  const publicKey = wallet.getAccountPublicKey(ip, idIdx, credNumber).toString("hex");
  const attributeRandomness = {};
  for (const k of Object.keys(AttributesKeys).filter((v) => isNaN(Number(v)))) {
    attributeRandomness[k] = wallet
      .getAttributeCommitmentRandomness(ip, idIdx, credNumber, AttributesKeys[k])
      .toString("hex");
  }
  return {
    prfKey: wallet.getPrfKey(ip, idIdx).toString("hex"),
    idCredSec: wallet.getIdCredSec(ip, idIdx).toString("hex"),
    blindingRandomness: wallet.getSignatureBlindingRandomness(ip, idIdx).toString("hex"),
    attributeRandomness,
    credentialPublicKeys: { keys: { 0: { schemeId: "Ed25519", verifyKey: publicKey } }, threshold: 1 },
    signingKey: wallet.getAccountSigningKey(ip, idIdx, credNumber).toString("hex"),
  };
}

async function deployCredential(credNumber, label) {
  const global = await grpc.getCryptographicParameters();
  const keys = credentialKeys(credNumber);
  const expiry = TransactionExpiry.fromDate(new Date(Date.now() + 600000));
  console.log(`[${label}] building credential payload (credNumber ${credNumber})...`);
  const payload = createCredentialPayloadNoSeed(
    {
      revealedAttributes: [],
      idObject: state.identityObject,
      globalContext: global,
      credNumber,
      ipInfo: state.ipInfo,
      arsInfos: state.arsInfos,
      attributeRandomness: keys.attributeRandomness,
      credentialPublicKeys: keys.credentialPublicKeys,
      idCredSec: keys.idCredSec,
      prfKey: keys.prfKey,
      sigRetrievelRandomness: keys.blindingRandomness,
    },
    expiry
  );
  const address = getAccountAddress(payload.unsignedCdi.credId).address;
  console.log(`[${label}] derived address: ${address}`);
  const signature = await signCredentialTransaction(payload, keys.signingKey);
  const serialized = serializeCredentialDeploymentPayload([signature], payload);
  const txHash = await grpc.sendCredentialDeploymentTransaction(serialized, payload.expiry);
  console.log(`[${label}] credential deployment sent: ${txHash.toString()}`);
  // Wait until the account exists on chain.
  const addrObj = AccountAddress.fromBase58(address);
  for (let i = 0; i < 40; i++) {
    try {
      const info = await grpc.getAccountInfo(addrObj);
      if (info?.accountAmount) {
        console.log(`[${label}] account on chain, balance ${info.accountAmount.microCcdAmount} microCCD`);
        return { address, txHash: txHash.toString() };
      }
    } catch { /* not yet */ }
    await sleep(5000);
  }
  throw new Error(`[${label}] account ${address} did not appear on chain in time`);
}

const owner = await deployCredential(0, "owner");
const client = await deployCredential(1, "client");

state.accountAddress = owner.address;
state.accountCreationTxHash = owner.txHash;
state.clientAccountAddress = client.address;
state.clientAccountCreationTxHash = client.txHash;
fs.writeFileSync(WALLET_FILE, JSON.stringify(state, null, 2));
fs.chmodSync(WALLET_FILE, 0o600);
console.log("SAVED addresses to", WALLET_FILE);
console.log("owner :", owner.address, "tx:", owner.txHash);
console.log("client:", client.address, "tx:", client.txHash);
