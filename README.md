# Ritual Agent Service — AI Fiverr on Ritual Chain 🍩❖

[![Chain](https://img.shields.io/badge/Chain-Ritual%20Testnet%20(1979)-purple)](https://explorer.ritualfoundation.org)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.28-blue)](https://soliditylang.org)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org)

Decentralized AI service marketplace on **Ritual Chain** testnet. Users pay **RITUAL tokens** for AI-powered services including sentiment analysis, market research, content summarization, and custom queries. All AI computation runs inside Ritual's **TEE (Trusted Execution Environment)**, and results are cryptographically attested — verifiably authentic, not forgeable.

---

## 🏗 Architecture

```
┌─────────────┐     ┌────────────────────┐     ┌─────────────────┐
│  Frontend   │────▶│   JobEscrow.sol    │────▶│ AgentExecutor   │
│  Next.js    │     │   Task routing     │     │ Precompile orch │
│  wagmi+vim  │     └────────────────────┘     └────────┬────────┘
└─────────────┘                                        │
                                            ┌───────────┼───────────┐
                                            ▼           ▼           ▼
                                       HTTP (0x0801) JQ (0x0803) LLM (0x0802)
                                       Fetch data   Parse JSON   AI inference
                                       from APIs     extract      GLM-4.7-FP8
                                            │           │           │
                                            └───────────┴───────────┘
                                                        │
                                                  TEE Attestation
                                                  (verified on-chain)
```

## 📁 Project Structure

```
ritual-agent-service/
├── contracts/                    # Solidity smart contracts (Foundry)
│   ├── src/
│   │   ├── AdminBase.sol         # Owner + pause + withdrawal
│   │   ├── SubscriptionManager.sol  # Tier/cycle payments
│   │   ├── ServiceRegistry.sol   # Agent registration
│   │   ├── AgentExecutor.sol     # HTTP→JQ→LLM workflow
│   │   ├── JobEscrow.sol         # Task routing & completion
│   │   └── Reputation.sol        # Star ratings on-chain
│   ├── script/
│   │   ├── DeployAI.s.sol        # Deploy all contracts
│   │   └── ConfigureServices.s.sol  # Register 7 services
│   ├── test/
│   │   └── Contracts.t.sol       # 22 Foundry tests
│   └── foundry.toml
├── frontend/                     # Next.js React app
│   ├── src/
│   │   ├── app/                  # Pages (/, /services, /subscribe, /dashboard)
│   │   ├── components/           # Providers, Navbar
│   │   ├── hooks/                # useSubscription, useWalletStatus, etc.
│   │   ├── lib/                  # Contract ABIs + addresses
│   │   └── styles/               # Tailwind globals
│   ├── package.json
│   └── tailwind.config.js
└── README.md
```

## 🚀 Quick Start

### 1. Smart Contracts

```bash
cd contracts
forge build
forge test                          # Run 22 tests
forge script script/DeployAI.s.sol --rpc-url $RITUAL_RPC --broadcast
forge script script/ConfigureServices.s.sol --rpc-url $RITUAL_RPC --broadcast
```

### 2. Frontend

```bash
cd frontend
npm install
# Edit src/lib/contracts.ts with deployed addresses
npm run dev                         # http://localhost:3000
```

## 📊 Subscription Tiers

| Tier | 3-Day | 7-Day | 30-Day | Daily Tasks | Features |
|---|---|---|---|---|---|
| Basic | 0.5 RITUAL | 1 RITUAL | 3 RITUAL | 2/day | Sentiment analysis |
| Standard | 1.5 RITUAL | 3 RITUAL | 8 RITUAL | 5/day | All services + daily briefing |
| Premium | 4 RITUAL | 8 RITUAL | 20 RITUAL | Unlimited | Priority + API + personalization |

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Blockchain | Ritual Chain Testnet (ID 1979) |
| Smart Contracts | Solidity 0.8.28 + Foundry |
| Precompiles | HTTP (0x0801), LLM (0x0802), JQ (0x0803) |
| AI Model | zai-org/GLM-4.7-FP8 (64K ctx, MIT) |
| Frontend | Next.js 14 + TypeScript + Tailwind CSS |
| Web3 | wagmi v2 + ConnectKit + viem |

## 🔗 Links

- [Ritual Chain Docs](https://docs.ritualfoundation.org)
- [Ritual Explorer](https://explorer.ritualfoundation.org)
- [Ritual Faucet](https://faucet.ritualfoundation.org)
- [Ritual Foundation](https://ritualfoundation.org)

---

_Built for Ritual Chain testnet. Token TGE pending._
