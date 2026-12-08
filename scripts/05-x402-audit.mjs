// Step 5: Real sponsored x402 payment on testnet + on-chain audit anchor.
// Client (cred 1) pays 0.1 CCD to the owner (cred 0) via a Protocol 10
// sponsored TransferWithMemo; the owner/sponsor co-signs and pays 100% of
// the gas, so the client's balance drops by exactly the payment amount.
// The payment carries a hash-chained audit memo (nta-audit:v1:<hash32>);
// a second audit entry (chained, referencing the payment tx) is anchored
// with a RegisterData transaction from the owner.
import { createHash } from "node:crypto";
import fs from "node:fs";
import {
  AccountAddress,
  CcdAmount,
  ConcordiumGRPCWebClient,
  ConcordiumHdWallet,
  DataBlob,
  Transaction,
  TransactionExpiry,
  buildBasicAccountSigner,
} from "@concordium/web-sdk";
import { createAuditEntry, sha256Hex, verifyChain } from "../concordium/audit.mjs";

const PAYMENT_MICRO_CCD = 100000n; // 0.1 CCD
const state = JSON.parse(fs.readFileSync("secrets/testnet-wallet.json", "utf8"));
const grpc = new ConcordiumGRPCWebClient("https://grpc.testnet.concordium.com", 20000);
const hdWallet = ConcordiumHdWallet.fromHex(state.seedHex, "Testnet");
const ownerAddr = state.accountAddress;
const clientAddr = state.clientAccountAddress;
const ownerKey = hdWallet.getAccountSigningKey(0, 0, 0).toString("hex");
const clientKey = hdWallet.getAccountSigningKey(0, 0, 1).toString("hex");

// Concordium memos display as UTF-8 text on explorers when CBOR-encoded as
// a text string (major type 3).
function memoBlob(text) {
  const utf8 = Buffer.from(text, "utf8");
  if (utf8.length > 250) throw new Error(`Memo too long (${utf8.length} bytes)`);
  const prefix = utf8.length < 24 ? Buffer.from([0x60 | utf8.length]) : Buffer.from([0x78, utf8.length]);
  return new DataBlob(Buffer.concat([prefix, utf8]));
}

async function balance(address) {
  return BigInt((await grpc.getAccountInfo(AccountAddress.fromBase58(address))).accountAmount.microCcdAmount);
}

const requestDigest = sha256Hex("GET /v1/premium-itinerary?destination=Bali&days=3");
const entry1 = createAuditEntry({
  seq: 1,
  action: "x402.premium_itinerary",
  actorBadge: state.agentTokenAddress,
  requestDigest,
  detail: { agentTokenId: state.agentTokenId, amountMicroCcd: PAYMENT_MICRO_CCD.toString(), payTo: ownerAddr, sponsor: ownerAddr },
});
console.log("audit entry 1:", entry1.hash, "memo:", entry1.onChainMemo);

const clientBefore = await balance(clientAddr);
console.log("client balance before:", clientBefore.toString());

// Client builds + signs the sponsored TransferWithMemo.
const clientNonce = (await grpc.getNextAccountNonce(AccountAddress.fromBase58(clientAddr))).nonce;
const signable = Transaction.transfer({
  amount: CcdAmount.fromMicroCcd(PAYMENT_MICRO_CCD),
  toAddress: AccountAddress.fromBase58(ownerAddr),
  memo: memoBlob(entry1.onChainMemo),
})
  .addMetadata({ sender: AccountAddress.fromBase58(clientAddr), nonce: clientNonce, expiry: TransactionExpiry.futureMinutes(10) })
  .addSponsor(AccountAddress.fromBase58(ownerAddr))
  .build();
const clientSigned = await Transaction.sign(signable, buildBasicAccountSigner(clientKey));
// Sponsor co-signs (pays gas) and broadcasts.
const sponsorSigned = await Transaction.sponsor(clientSigned, buildBasicAccountSigner(ownerKey));
const finalized = Transaction.finalize(sponsorSigned);
const payHashObj = await grpc.sendTransaction(finalized);
const payHash = payHashObj.toString();
console.log("sponsored payment sent:", payHash);
const payStatus = await grpc.waitForTransactionFinalization(payHashObj);
console.log("payment finalized:", payStatus.summary?.type, payStatus.summary?.transactionType,
  "| cost:", payStatus.summary?.cost?.microCcdAmount?.toString?.(),
  "| sponsor cost:", payStatus.summary?.sponsor?.cost?.microCcdAmount?.toString?.());
const clientAfter = await balance(clientAddr);
const clientDelta = clientBefore - clientAfter;
console.log(`client balance after: ${clientAfter} (delta ${clientDelta} microCCD — exact payment = ${PAYMENT_MICRO_CCD} means 0 gas paid by client)`);
if (clientDelta !== PAYMENT_MICRO_CCD) throw new Error(`Unexpected client delta ${clientDelta}, expected ${PAYMENT_MICRO_CCD}`);

// Second chained audit entry, anchored via RegisterData from the owner.
const entry2 = createAuditEntry({
  seq: 2,
  action: "x402.settle_anchored",
  actorBadge: state.agentTokenAddress,
  requestDigest,
  prevHash: entry1.hash,
  detail: { agentTokenId: state.agentTokenId, paymentTxHash: payHash },
});
console.log("audit entry 2:", entry2.hash, "memo:", entry2.onChainMemo);
console.log("chain valid:", JSON.stringify(verifyChain([entry1, entry2])));

const ownerNonce = (await grpc.getNextAccountNonce(AccountAddress.fromBase58(ownerAddr))).nonce;
const auditTx = Transaction.registerData({ data: memoBlob(entry2.onChainMemo) })
  .addMetadata({ sender: AccountAddress.fromBase58(ownerAddr), nonce: ownerNonce, expiry: TransactionExpiry.futureMinutes(10) })
  .build();
const auditFinalized = await Transaction.signAndFinalize(auditTx, buildBasicAccountSigner(ownerKey));
const auditHashObj = await grpc.sendTransaction(auditFinalized);
const auditHash = auditHashObj.toString();
console.log("audit RegisterData sent:", auditHash);
const auditStatus = await grpc.waitForTransactionFinalization(auditHashObj);
console.log("audit finalized:", auditStatus.summary?.type, auditStatus.summary?.transactionType);

state.x402PaymentTxHash = payHash;
state.x402PaymentMemo = entry1.onChainMemo;
state.x402ClientDeltaMicroCcd = clientDelta.toString();
state.x402AmountMicroCcd = PAYMENT_MICRO_CCD.toString();
state.auditEntry1Hash = entry1.hash;
state.auditEntry2Hash = entry2.hash;
state.auditRegisterDataTxHash = auditHash;
state.auditRegisterDataMemo = entry2.onChainMemo;
fs.writeFileSync("secrets/testnet-wallet.json", JSON.stringify(state, null, 2));
console.log("SAVED x402 + audit tx hashes to secrets/testnet-wallet.json");
console.log("payment:", `https://ccdexplorer.io/testnet/transaction/${payHash}`);
console.log("audit:  ", `https://ccdexplorer.io/testnet/transaction/${auditHash}`);
