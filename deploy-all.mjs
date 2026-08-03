#!/usr/bin/env node
// deploy-all.mjs — Deploy all AI Fiverr contracts to Ritual Chain testnet
// Usage: node deploy-all.mjs <PRIVATE_KEY>
// The key is used ONLY for signing — never stored or logged.

import { createRequire } from 'module';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ethers } = require('./frontend/node_modules/ethers');
const CONTRACTS_DIR = join(__dirname, 'contracts');

const RPC = 'https://rpc.ritualfoundation.org';
const CHAIN_ID = 1979;

const deployed = {};

function loadBytecode(name, path) {
  const p = join(CONTRACTS_DIR, 'out', path);
  const raw = JSON.parse(readFileSync(p, 'utf8'));
  return '0x' + raw.bytecode.object;
}

async function main() {
  const pk = process.argv[2];
  if (!pk || pk.startsWith('-')) {
    console.error('Usage: node deploy-all.mjs <PRIVATE_KEY>');
    console.error('  PRIVATE_KEY — testnet wallet key (0x...)');
    process.exit(1);
  }

  console.log('🔑 Connecting to Ritual Chain testnet...');
  console.log(`   RPC: ${RPC}`);
  console.log(`   Chain ID: ${CHAIN_ID}\n`);

  const provider = new ethers.JsonRpcProvider(RPC, CHAIN_ID);
  const wallet = new ethers.Wallet(pk.startsWith('0x') ? pk : '0x' + pk, provider);
  const addr = await wallet.getAddress();
  const bal = await provider.getBalance(addr);

  console.log(`👛 Deployer: ${addr}`);
  console.log(`💰 Balance: ${ethers.formatEther(bal)} RITUAL\n`);

  if (bal < ethers.parseEther('0.001')) {
    console.error('❌ Not enough RITUAL for gas.');
    console.error('   Get tokens: https://faucet.ritualfoundation.org');
    console.error(`   Send to: ${addr}`);
    process.exit(1);
  }

  const contracts = [
    {
      name: 'SubscriptionManager',
      bytecode: loadBytecode('SubscriptionManager', 'SubscriptionManager.sol/SubscriptionManager.json'),
      args: [],
      postDeploy: async (contract) => {
        console.log('   → Calling initialize()...');
        const tx = await contract.initialize();
        await tx.wait();
        console.log('   ✓ Initialized');
      }
    },
    {
      name: 'ServiceRegistry',
      bytecode: loadBytecode('ServiceRegistry', 'ServiceRegistry.sol/ServiceRegistry.json'),
      args: [],
    },
    {
      name: 'AgentExecutor',
      bytecode: loadBytecode('AgentExecutor', 'AgentExecutor.sol/AgentExecutor.json'),
      args: [],
    },
    {
      name: 'JobEscrow',
      bytecode: loadBytecode('JobEscrow', 'JobEscrow.sol/JobEscrow.json'),
      abi: ['constructor(address)'],
      args: [], // filled after AgentExecutor deploy
    },
    {
      name: 'Reputation',
      bytecode: loadBytecode('Reputation', 'Reputation.sol/Reputation.json'),
      args: [],
    },
  ];

  for (const c of contracts) {
    console.log(`🚀 Deploying ${c.name}...`);

    // Resolve args (JobEscrow needs AgentExecutor address)
    const resolvedArgs = c.args.map(a => (typeof a === 'string' && a.startsWith('$')) ? deployed[a.slice(1)] : a);

    const factory = new ethers.ContractFactory(c.abi || [], c.bytecode, wallet);
    const contract = await factory.deploy(...resolvedArgs);
    await contract.waitForDeployment();

    const contractAddr = await contract.getAddress();
    deployed[c.name] = contractAddr;
    console.log(`   ✓ ${c.name}: ${contractAddr}`);

    // Store reference for JobEscrow's arg
    if (c.name === 'AgentExecutor') {
      contracts.find(x => x.name === 'JobEscrow').args = [contractAddr];
    }

    if (c.postDeploy) {
      await c.postDeploy(contract);
    }
  }

  console.log('\n═══════════════════════════════════════════');
  console.log('  DEPLOYMENT COMPLETE');
  console.log('═══════════════════════════════════════════');
  for (const [name, addr] of Object.entries(deployed)) {
    console.log(`  ${name.padEnd(22)} ${addr}`);
  }
  console.log('═══════════════════════════════════════════\n');

  // Print the frontend config block
  console.log('📋 Copy into frontend/src/lib/contracts.ts:');
  console.log('```');
  console.log('export const ADDRESSES = {');
  for (const [name, addr] of Object.entries(deployed)) {
    console.log(`  ${name}: '${addr}',`);
  }
  console.log('};');
  console.log('```\n');

  console.log('✅ All done!');
}

main().catch(e => {
  console.error('❌ Deploy failed:', e.shortMessage || e.message);
  process.exit(1);
});
