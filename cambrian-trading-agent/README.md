# 🤖 Cambrian AI Trading Agent

**AI-powered trading agent using Cambrian Network's financial intelligence API.**

Cambrian provides 75+ endpoints of DeFi data, risk metrics, social sentiment, and onchain analytics. This agent consumes that data, generates multi-factor trading signals, and can execute via D0 (Donut Perps / HyperLiquid).

---

## 🏗 Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   CAMBRIAN AI TRADING AGENT              │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────┐    ┌──────────┐    ┌──────────────────┐   │
│  │ Cambrian │───▶│ Analyzer │───▶│    Executor      │   │
│  │   API    │    │ (4-factor│    │  (D0 Perps/HL)   │   │
│  │          │    │  signal) │    │                  │   │
│  └──────────┘    └──────────┘    └──────────────────┘   │
│       │               │                   │              │
│  ┌────┴────┐    ┌─────┴─────┐    ┌───────┴──────┐      │
│  │ DeFi    │    │ Onchain   │    │ Donut Perps  │      │
│  │ Data    │    │ (30%)     │    │ (primary)    │      │
│  │ Risk    │    │ Market    │    │ HyperLiquid  │      │
│  │ API     │    │ (25%)     │    │ (fallback)   │      │
│  │Sentiment│    │ Sentiment │    │ Jupiter Spot │      │
│  │  API    │    │ (25%)     │    │ (spot only)  │      │
│  └─────────┘    │ Risk(20%) │    └──────────────┘      │
│                  └──────────┘                           │
│                                                          │
│  Signal: LONG/SHORT/NEUTRAL + Entry/Stop/Target + R:R    │
└──────────────────────────────────────────────────────────┘
```

## 📊 Signal Generation (4-Factor Model)

| Factor | Weight | Data Source | What It Measures |
|---|---|---|---|
| **Onchain/Pool** | 30% | Cambrian DeFi API | Volume, liquidity depth, vol/mcap ratio |
| **Market Metrics** | 25% | Cambrian Token API | 24h momentum, ATH proximity, price action |
| **Social Sentiment** | 25% | Cambrian Sentiment API | Crowd sentiment, social volume, bullish ratio, momentum |
| **Risk Assessment** | 20% | Cambrian Risk API | Volatility, liquidation risk, Sharpe ratio, drawdown |

**Direction:** Score > +15 → LONG | Score < -15 → SHORT | Between → NEUTRAL
**Confidence:** |Score| normalized to 0-100%
**Entry/Stop/Target:** Calculated from volatility (2x stop, 3x target)

## 🔌 Cambrian API Endpoints Used

| API | Endpoint | Purpose |
|---|---|---|
| DeFi Data | `GET /v1/token/:id` | Price, volume, market cap, liquidity |
| DeFi Data | `GET /v1/pools?token=` | Pool & liquidity information |
| DeFi Data | `GET /v1/sentiment?asset=` | Social sentiment (0-100), tweet count, topics |
| Risk API | `GET /v1/risk?asset=` | Volatility, VaR, liquidation risk, Sharpe ratio |

## 🚀 Quick Start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
# Edit .env — add your Cambrian API key (free at cambrian.org)

# 3. Scan mode (analysis only, no trades)
npm run scan

# 4. Trade mode (execute signals — requires confirm)
npm run trade

# 5. Single asset scan
node src/agent.mjs --asset BTC

# 6. Custom watchlist
WATCHLIST=BTC,ETH,SOL,BNB npm run scan
```

## 📁 Project Structure

```
cambrian-trading-agent/
├── src/
│   ├── agent.mjs        # Main agent loop — scan, analyze, execute
│   ├── cambrian.mjs     # Cambrian API integration (4 data sources)
│   ├── analyzer.mjs     # Multi-factor signal generator (4-factor model)
│   ├── executor.mjs     # D0 trade execution (Perps/HL/Spot)
│   └── server.mjs       # Optional REST API server
├── config/
│   └── watchlist.json   # Configurable asset watchlist
├── .env.example         # Environment configuration
├── package.json
└── README.md
```

## ⚙️ Configuration

| Env Variable | Default | Description |
|---|---|---|
| `CAMBRIAN_API_KEY` | — | Free API key from cambrian.org |
| `MAX_POSITION_USD` | 100 | Max position size per trade |
| `MAX_POSITIONS` | 3 | Max concurrent open positions |
| `MIN_CONFIDENCE` | 70 | Minimum signal confidence to trade |
| `WATCHLIST` | BTC,ETH,SOL | Assets to scan |

## 🎯 Phase 2 (NEXT)

- [ ] Cambrian API key integration (get free key → real data)
- [ ] Schedule via cron (scan every 15 min, auto-trade on signal)
- [ ] Add LLM-based thesis generation (deep reasoning on signals)
- [ ] Position monitoring + auto TP/SL adjustment
- [ ] P&L tracking dashboard
- [ ] Telegram alerts for signals

## 🔗 Links

- Cambrian: https://cambrian.org
- Cambrian Docs: https://docs.cambrian.org
- API (Free): https://console.cambrian.org
- Twitter: https://x.com/CambrianNetwork

---

_Built for Cambrian Network's public API launch (Aug 5, 2026). a16z + Polychain + Franklin Templeton backed._
