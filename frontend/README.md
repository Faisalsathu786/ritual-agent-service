# AI Fiverr — Frontend

Next.js frontend for the Ritual Chain AI marketplace.

## Stack

- **Framework:** Next.js 14 (App Router)
- **Wallet:** wagmi v2 + ConnectKit
- **Chain:** Ritual Chain Testnet (ID 1979)
- **Styling:** Tailwind CSS
- **Icons:** Lucide React

## Pages

| Route | Description |
|---|---|
| `/` | Landing page with stats and CTA |
| `/services` | All 7 AI services + subscription tier cards |
| `/subscribe` | Tier/cycle selection + pay-in-RITUAL flow |
| `/dashboard` | Service request form + activity feed |

## Setup

```bash
cd frontend
npm install
cp .env.example .env.local
# Fill in contract addresses from deployment output
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

Edit `src/lib/contracts.ts` to set deployed contract addresses after running `DeployAI.s.sol`.

The Ritual Chain (ID 1979) is pre-configured in `src/components/Providers.tsx`.

## Deploy (Vercel)

```bash
vercel --prod
```

Set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` in Vercel environment variables.

## Build

```bash
npm run build   # production build → .next/
npm start       # serve production build
```
