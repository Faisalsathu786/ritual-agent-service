#!/usr/bin/env node
/**
 * Cambrian AI Trading Agent
 * 
 * Flow: Cambrian API (data) → Analyzer (LLM+rules) → Executor (D0)
 * 
 * Usage:
 *   node src/agent.mjs --mode scan    (scan only, no trades)
 *   node src/agent.mjs --mode trade   (scan + execute signals)
 *   node src/agent.mjs --asset BTC    (single asset scan)
 *   node src/agent.mjs --serve        (start API server)
 */

import 'dotenv/config';
import chalk from 'chalk';
import { fetchAssetMetrics, fetchSentiment, fetchRiskScore } from './cambrian.mjs';
import { analyzeSignal } from './analyzer.mjs';
import { executeSignal } from './executor.mjs';

const WATCHLIST = (process.env.WATCHLIST || 'BTC,ETH,SOL').split(',').map(s => s.trim());
const MODE = process.argv.includes('--trade') ? 'trade' : 'scan';
const MIN_CONFIDENCE = parseInt(process.env.MIN_CONFIDENCE || '70');

async function scanAsset(symbol) {
  console.log(chalk.cyan(`\n🔍 Scanning ${symbol}...`));
  
  try {
    // 1. Fetch multi-dimensional data from Cambrian
    const [metrics, sentiment, risk] = await Promise.all([
      fetchAssetMetrics(symbol),
      fetchSentiment(symbol),
      fetchRiskScore(symbol)
    ]);

    // 2. Analyze & generate signal
    const signal = analyzeSignal(symbol, { metrics, sentiment, risk });
    
    // 3. Display results
    displaySignal(symbol, signal);
    
    // 4. Execute if in trade mode and confidence is high
    if (MODE === 'trade' && signal.confidence >= MIN_CONFIDENCE && signal.direction !== 'NEUTRAL') {
      await executeSignal(signal);
    }
    
    return signal;
  } catch (err) {
    console.error(chalk.red(`  ✗ ${symbol}: ${err.message}`));
    return null;
  }
}

function displaySignal(symbol, signal) {
  const color = signal.direction === 'LONG' ? chalk.green : 
                signal.direction === 'SHORT' ? chalk.red : chalk.yellow;
  const icon = signal.direction === 'LONG' ? '🟢' : 
               signal.direction === 'SHORT' ? '🔴' : '🟡';
  
  console.log(`  ${icon} ${color(signal.direction)} | Confidence: ${signal.confidence}%`);
  console.log(`    Thesis: ${signal.thesis}`);
  if (signal.entry > 0) {
    console.log(`    Entry: $${signal.entry} | Target: $${signal.target} | Stop: $${signal.stop}`);
    console.log(`    Risk/Reward: ${signal.riskReward} | Score: ${signal.score}/100`);
  } else {
    console.log(`    Price: N/A | Score: ${signal.score}/100`);
  }
  
  // Data sources
  console.log(chalk.gray(`    Sources: sentiment=${signal.sentimentScore}/100, risk=${signal.riskLevel}/5, vol24h=${signal.volume24h}`));
}

async function main() {
  const startTime = Date.now();
  console.log(chalk.bold('\n🤖 Cambrian AI Trading Agent'));
  console.log(chalk.gray(`   Mode: ${MODE.toUpperCase()} | Watchlist: ${WATCHLIST.join(', ')} | Min Confidence: ${MIN_CONFIDENCE}%`));
  console.log(chalk.gray(`   Time: ${new Date().toISOString()}\n`));

  const results = [];
  for (const symbol of WATCHLIST) {
    const signal = await scanAsset(symbol);
    if (signal) results.push(signal);
  }

  // Summary
  const signals = results.filter(r => r.direction !== 'NEUTRAL');
  console.log(chalk.bold(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`));
  console.log(chalk.bold(`  Scan Complete — ${results.length} assets, ${signals.length} signals`));
  console.log(chalk.bold(`  Duration: ${((Date.now() - startTime) / 1000).toFixed(1)}s`));
  
  if (signals.length > 0) {
    console.log(chalk.bold(`\n  Actionable Signals:`));
    signals.sort((a, b) => b.confidence - a.confidence);
    for (const s of signals) {
      const dir = s.direction === 'LONG' ? 'LONG 📈' : 'SHORT 📉';
      console.log(chalk.bold(`    ${s.symbol}: ${dir} @ ${s.confidence}% confidence | ${s.thesis}`));
    }
  } else {
    console.log(chalk.gray(`  No actionable signals. Market neutral.`));
  }
  console.log(chalk.bold(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`));
}

main().catch(err => {
  console.error(chalk.red('Agent error:', err.message));
  process.exit(1);
});
