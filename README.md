# Ritual Agent Service — AI Fiverr on Ritual Chain

Decentralized AI service marketplace on Ritual Chain testnet. Users pay RITUAL tokens for AI-powered services (sentiment analysis, market research, summarization, custom queries). AI computation runs inside Ritual's TEE with cryptographic attestation.

## Contracts

| Contract | Purpose |
|---|---|
| SubscriptionManager.sol | Tier/cycle selection, payment, renewal, expiry |
| ServiceRegistry.sol | Agent registration & service capabilities |
| JobEscrow.sol | Task routing, verification, payment release |
| AgentExecutor.sol | AI tasks via Ritual precompiles (HTTP + LLM) |
| Reputation.sol | Agent performance & user ratings |
| AdminBase.sol | Owner-only access, pause, withdrawal |

## Subscription Tiers

| Tier | 3-Day | 7-Day | 30-Day | Daily Tasks |
|---|---|---|---|---|
| Basic | 0.5 RITUAL | 1 RITUAL | 3 RITUAL | 2/day |
| Standard | 1.5 RITUAL | 3 RITUAL | 8 RITUAL | 5/day |
| Premium | 4 RITUAL | 8 RITUAL | 20 RITUAL | Unlimited |

Platform fee: 20% | Agent payout: 80%

## Build

```bash
cd contracts
forge build
forge script script/DeployAI.s.sol --rpc-url $RITUAL_RPC --private-key $PK --broadcast
```

Ritual Chain: ID 1979 | RPC https://rpc.ritualfoundation.org | Explorer https://explorer.ritualfoundation.org
