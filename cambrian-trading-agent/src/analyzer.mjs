/**
 * Signal Analyzer — Multi-factor trading signal generation
 * 
 * Uses Cambrian data to produce directional calls:
 * - LONG: bullish confluence across factors
 * - SHORT: bearish confluence
 * - NEUTRAL: mixed or insufficient signals
 * 
 * Factors weighted:
 * 1. Onchain/Pool data (30%) — liquidity depth, volume
 * 2. Market metrics (25%) — price action, momentum
 * 3. Social sentiment (25%) — crowd sentiment, trending
 * 4. Risk assessment (20%) — volatility, drawdown
 */

const DIRECTION = { LONG: 'LONG', SHORT: 'SHORT', NEUTRAL: 'NEUTRAL' };

/**
 * Generate trading signal from multi-factor Cambrian data
 * @returns {Object} Signal with direction, confidence, entry/stop/target
 */
export function analyzeSignal(symbol, { metrics, sentiment, risk }) {
  let score = 0;
  const reasons = [];
  
  // ═════════ Factor 1: Onchain/Pool (30 points) ═══════
  const poolScore = analyzePoolFactor(metrics);
  score += poolScore.points * 0.3;
  if (poolScore.reason) reasons.push(poolScore.reason);
  
  // ═════════ Factor 2: Market Metrics (25 points) ═══════
  const marketScore = analyzeMarketFactor(metrics);
  score += marketScore.points * 0.25;
  if (marketScore.reason) reasons.push(marketScore.reason);
  
  // ═════════ Factor 3: Sentiment (25 points) ═══════
  const sentScore = analyzeSentimentFactor(sentiment);
  score += sentScore.points * 0.25;
  if (sentScore.reason) reasons.push(sentScore.reason);
  
  // ═════════ Factor 4: Risk (20 points) ═══════
  const riskScore = analyzeRiskFactor(risk);
  score += riskScore.points * 0.20;
  if (riskScore.reason) reasons.push(riskScore.reason);
  
  // ── Direction & Confidence ──
  const direction = score > 15 ? DIRECTION.LONG :
                    score < -15 ? DIRECTION.SHORT :
                    DIRECTION.NEUTRAL;
  
  const confidence = Math.min(Math.round(Math.abs(score)), 100);
  const price = metrics.price || 0;
  
  // ── Entry, Stop, Target ──
  const volatility = risk.volatility30d || 0.05;
  const entry = price;
  
  let stop, target;
  if (direction === DIRECTION.NEUTRAL || price <= 0) {
    stop = 0;
    target = 0;
  } else {
    const stopPct = Math.max(0.02, volatility * 2);     // 2x volatility stop
    const targetPct = Math.max(0.04, volatility * 3);   // 3x volatility target
    stop = direction === 'LONG'
      ? +(entry * (1 - stopPct)).toFixed(2)
      : +(entry * (1 + stopPct)).toFixed(2);
    target = direction === 'LONG'
      ? +(entry * (1 + targetPct)).toFixed(2)
      : +(entry * (1 - targetPct)).toFixed(2);
  }
  
  const riskAmount = Math.abs(entry - stop);
  const rewardAmount = Math.abs(target - entry);
  const riskReward = direction !== DIRECTION.NEUTRAL && riskAmount > 0
    ? `1:${(rewardAmount / riskAmount).toFixed(1)}`
    : 'N/A';
  
  return {
    symbol,
    direction,
    confidence,
    score: Math.round(score),
    thesis: reasons.join(' · ') || 'Insufficient signal confluence',
    entry: +(entry.toFixed(2)),
    stop,
    target,
    riskReward,
    sentimentScore: sentiment.score || 50,
    riskLevel: risk.riskLevel || 3,
    volume24h: metrics.volume24h > 0
      ? `$${(metrics.volume24h / 1e6).toFixed(1)}M`
      : 'N/A',
    timestamp: new Date().toISOString(),
  };
}

// ═══════════════════════════════════════════════════════════════
// INDIVIDUAL FACTOR ANALYZERS
// ═══════════════════════════════════════════════════════════════

function analyzePoolFactor(metrics) {
  let points = 0;
  const reason = [];
  
  // High volume = liquidity confidence (bullish signal)
  if (metrics.volume24h > 1e9) {
    points += 25;
    reason.push('High 24h volume (>$1B)');
  } else if (metrics.volume24h > 100e6) {
    points += 10;
  } else if (metrics.volume24h < 10e6 && metrics.volume24h > 0) {
    points -= 10;
    reason.push('Low trading volume');
  }
  
  // Liquidity depth
  if (metrics.liquidity > 100e6) {
    points += 15;
    reason.push('Deep liquidity (>$100M)');
  }
  
  // Market cap to volume ratio
  if (metrics.marketCap > 0 && metrics.volume24h > 0) {
    const ratio = metrics.volume24h / metrics.marketCap;
    if (ratio > 0.3) {
      points += 15;
      reason.push(`Vol/MCap ratio ${(ratio*100).toFixed(0)}% (high activity)`);
    }
  }
  
  return { points, reason: reason.join(', ') || null };
}

function analyzeMarketFactor(metrics) {
  let points = 0;
  const reason = [];
  
  // 24h momentum
  if (metrics.change24h > 5) {
    points += 30;
    reason.push(`${metrics.change24h.toFixed(1)}% 24h gain (strong momentum)`);
  } else if (metrics.change24h > 2) {
    points += 15;
    reason.push(`${metrics.change24h.toFixed(1)}% 24h gain`);
  } else if (metrics.change24h < -5) {
    points -= 30;
    reason.push(`${metrics.change24h.toFixed(1)}% 24h drop (weakness)`);
  } else if (metrics.change24h < -2) {
    points -= 15;
    reason.push(`${metrics.change24h.toFixed(1)}% 24h drop`);
  }
  
  // ATH proximity
  if (metrics.athChange < -80 && metrics.athChange !== 0) {
    points += 10;
    reason.push(`${Math.abs(metrics.athChange).toFixed(0)}% below ATH (deep discount)`);
  } else if (metrics.athChange > -10 && metrics.athChange < 0) {
    points += 5;
    reason.push(`Near ATH (${Math.abs(metrics.athChange).toFixed(0)}% below)`);
  }
  
  return { points, reason: reason.join(', ') || null };
}

function analyzeSentimentFactor(sentiment) {
  let points = 0;
  const reason = [];
  
  // Sentiment score (0-100)
  if (sentiment.score > 70) {
    points += 20;
    reason.push(`Bullish sentiment (${sentiment.score}/100)`);
  } else if (sentiment.score > 55) {
    points += 10;
  } else if (sentiment.score < 30) {
    points -= 20;
    reason.push(`Bearish sentiment (${sentiment.score}/100)`);
  } else if (sentiment.score < 45) {
    points -= 10;
  }
  
  // Social volume
  if (sentiment.tweets24h > 5000) {
    points += 10;
    reason.push(`High social activity (${sentiment.tweets24h} mentions/24h)`);
  }
  
  // Bullish ratio
  if (sentiment.bullishRatio > 0.7) {
    points += 10;
  } else if (sentiment.bullishRatio < 0.3) {
    points -= 10;
  }
  
  // Sentiment change momentum
  if (sentiment.sentimentChange > 10) {
    points += 15;
    reason.push(`Sentiment improving (+${sentiment.sentimentChange})`);
  } else if (sentiment.sentimentChange < -10) {
    points -= 15;
    reason.push(`Sentiment declining (${sentiment.sentimentChange})`);
  }
  
  return { points, reason: reason.join(', ') || null };
}

function analyzeRiskFactor(risk) {
  let points = 0;
  const reason = [];
  
  // Volatility assessment
  if (risk.volatility30d > 0.8) {
    points -= 20;
    reason.push(`High volatility (${(risk.volatility30d*100).toFixed(0)}% 30d)`);
  } else if (risk.volatility30d < 0.3 && risk.volatility30d > 0) {
    points += 10;
    reason.push(`Low volatility (${(risk.volatility30d*100).toFixed(0)}% 30d) = stable`);
  }
  
  // Liquidation risk
  if (risk.liquidationRisk > 7) {
    points -= 15;
    reason.push(`High liquidation risk (${risk.liquidationRisk}/10)`);
  }
  
  // Sharpe ratio — risk-adjusted returns
  if (risk.sharpeRatio > 1.5) {
    points += 15;
    reason.push(`Good risk-adjusted return (Sharpe ${risk.sharpeRatio.toFixed(1)})`);
  } else if (risk.sharpeRatio < 0 && risk.sharpeRatio !== 0) {
    points -= 10;
  }
  
  return { points, reason: reason.join(', ') || null };
}
