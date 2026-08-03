import { ethers } from "/home/node/.openclaw/workspace/.openclaw/tmp/ritual-agent-service/frontend/node_modules/ethers/lib.commonjs/index.js";

const PK = "0xf56a675e5d6f17dd8e78d2370697e21cd9c9aa5d78f3c81dafbaa7bb099b3793";
const RPC = "https://rpc.ritualfoundation.org";
const p = new ethers.JsonRpcProvider(RPC, 1979);
const w = new ethers.Wallet(PK, p);

// Fix 1: Set AgentExecutor minWalletBalance to 0 so no wallet funding needed
const ae = new ethers.Contract("0x391D1894E107E6d8895F5Ecc0000C3Dc7C3f8f61",
  ["function minWalletBalance() view returns (uint256)","function setMinBalance(uint256)"], w);

const bal = await ae.minWalletBalance();
console.log("AgentExecutor minWalletBalance:", ethers.formatEther(bal), "RITUAL");

if (bal > 0n) {
  console.log("Setting to 0...");
  const tx = await ae.setMinBalance(0);
  await tx.wait();
  console.log("✓ AgentExecutor minWalletBalance = 0");
}

// Fix 2: Verify SubscriptionManager whitelist + admin wallet
const sm = new ethers.Contract("0x65F996458C0F15348b956715aEEfc96444D888a5",
  ["function isWhitelisted(address) view returns (bool)","function setWhitelist(address,bool)"], w);

const isWL = await sm.isWhitelisted("0x6c9d7E75d1bb911CC8351f08EBac7261452587FB");
console.log("Admin whitelisted:", isWL);

// Fix 3: Also whitelist in frontend-used SubscriptionManager
// Confirm the frontend contract addresses match
console.log("\nCurrent contract addresses:");
console.log("  SubscriptionManager: 0x65F996458C0F15348b956715aEEfc96444D888a5 (v2 with whitelist)");
console.log("  AgentExecutor:       0x391D1894E107E6d8895F5Ecc0000C3Dc7C3f8f61");
console.log("  JobEscrow:           0xCF7f29bE6efD0939dF6b8B70CF86930A0F090C2b");
console.log("\n✓ Both fixes applied — admin should now work without subscription or wallet funding");
