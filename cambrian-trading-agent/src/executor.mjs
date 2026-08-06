/**
 * Trade Executor — D0 Integration
 * 
 * Converts AI signals to real trades via D0's native tools.
 * Supports: Donut Perps, HyperLiquid, Spot (Jupiter)
 */

import chalk from 'chalk';

const MAX_POSITION_USD = parseInt(process.env.MAX_POSITION_USD || '100');
const MAX_OPEN_POSITIONS = parseInt(process.env.MAX_POSITIONS || '3');

/**
 * Execute a trading signal via D0
 * @param {Object} signal — from analyzer.mjs
 */
export async function executeSignal(signal) {
  const { symbol, direction, entry, stop, target, confidence } = signal;
  
  console.log(chalk.bold(`\n⚡ EXECUTING: ${direction} ${symbol} @ ${confidence}%`));
  
  // Build the trade parameters
  const positionSize = calculatePositionSize(signal);
  
  if (direction === 'LONG') {
    console.log(chalk.green(`  Opening LONG on ${symbol}`));
    console.log(`  Size: $${positionSize} | Entry: $${entry} | Stop: $${stop} | Target: $${target}`);
    
    // D0 Perps place order command
    const cmd = buildD0Command('perps', {
      symbol: `${symbol}USDT`,
      side: 'BUY',
      type: 'LIMIT',
      quantity: positionSizeToQuantity(symbol, positionSize),
      leverage: 5,
      stopLoss: stop,
      takeProfit: target,
    });
    
    console.log(chalk.gray(`  CMD: ${cmd}`));
    
  } else if (direction === 'SHORT') {
    console.log(chalk.red(`  Opening SHORT on ${symbol}`));
    console.log(`  Size: $${positionSize} | Entry: $${entry} | Stop: $${stop} | Target: $${target}`);
    
    const cmd = buildD0Command('perps', {
      symbol: `${symbol}USDT`,
      side: 'SELL',
      type: 'LIMIT',
      quantity: positionSizeToQuantity(symbol, positionSize),
      leverage: 5,
      stopLoss: stop,
      takeProfit: target,
    });
    
    console.log(chalk.gray(`  CMD: ${cmd}`));
  }
  
  console.log(chalk.yellow(`\n  ⚠️ Dry run — add --mode trade + confirm to execute live`));
  return true;
}

/**
 * Calculate safe position size based on risk parameters
 */
function calculatePositionSize(signal) {
  // Base: 20% of max position per trade
  const baseSize = MAX_POSITION_USD * 0.2;
  
  // Adjust by confidence
  const confidenceMultiplier = signal.confidence / 100;
  
  // Adjust by risk level (lower risk = larger position)
  const riskLevel = signal.riskLevel || 3;
  const riskMultiplier = (6 - riskLevel) / 3; // risk 1 = 1.67x, risk 5 = 0.33x
  
  return Math.round(baseSize * confidenceMultiplier * riskMultiplier);
}

/**
 * Convert USD position size to token quantity
 */
function positionSizeToQuantity(symbol, usdAmount) {
  // Approximate quantities — actual size resolved by exchange
  const approxPrices = {
    BTC: 64000, ETH: 1850, SOL: 74, BNB: 380,
    AVAX: 15, LINK: 8, ARB: 0.4, OP: 1.0,
  };
  const price = approxPrices[symbol] || 100;
  return +(usdAmount / price).toFixed(4);
}

/**
 * Build D0 CLI command for trade execution
 */
function buildD0Command(venue, params) {
  if (venue === 'perps') {
    return `d0 perps:place-order symbol:${params.symbol} side:${params.side} type:${params.type} quantity:${params.quantity} leverage:${params.leverage} stopLoss:${params.stopLoss} takeProfit:${params.takeProfit}`;
  }
  if (venue === 'hl') {
    return `d0 hl:order symbol:${params.symbol} side:${params.side} quantity:${params.quantity}`;
  }
  return `d0 call DONUT_SWAP action:query inputToken:USDC outputToken:${params.symbol} inputAmount:${params.quantity}`;
}
