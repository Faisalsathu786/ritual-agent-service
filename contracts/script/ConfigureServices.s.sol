// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/JobEscrow.sol";

/**
 * @title ConfigureServices
 * @notice Register default AI service types with their API URLs, JQ filters, and LLM prompts
 * @dev Run AFTER DeployAI: forge script script/ConfigureServices.s.sol --rpc-url $RITUAL_RPC --broadcast
 */
contract ConfigureServices is Script {
    // Escrow address from DeployAI output
    address constant ESCROW = address(0); // <-- paste deployed JobEscrow address here

    function run() external {
        require(ESCROW != address(0), "Set ESCROW address first");
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);

        JobEscrow e = JobEscrow(payable(ESCROW));

        // ── Sentiment Analysis ──
        e.setService(
            "sentiment",
            "https://newsapi.org/v2/everything?q=",
            ".articles[0:5] | .[] | .title + \": \" + .description",
            "Analyze these crypto headlines. Return exactly: BULLISH/BEARISH/NEUTRAL followed by a 2-line summary explaining why."
        );

        // ── Article Summarizer ──
        e.setService(
            "summarizer",
            "", // URL passed directly by user
            ".", // pass-through (or use JQ to extract body)
            "Summarize the following article in exactly 3 lines. Focus on key facts and impact."
        );

        // ── Market Brief ──
        e.setService(
            "market",
            "https://api.coingecko.com/api/v3/simple/price?ids=",
            ".", // simple API response
            "You are a crypto market analyst. Based on this price data, provide a brief market assessment: key mover, trend direction, notable support/resistance. 3-4 lines max."
        );

        // ── Token Research ──
        e.setService(
            "research",
            "https://api.coingecko.com/api/v3/coins/",
            ".description.en + \" | Market cap: \" + (.market_data.market_cap.usd | tostring) + \" | 24h vol: \" + (.market_data.total_volume.usd | tostring)",
            "Provide a concise token research summary: project overview, key differentiators, recent developments, risk factors. 5-6 lines."
        );

        // ── TA Scanner ──
        e.setService(
            "ta",
            "https://api.coingecko.com/api/v3/coins/",
            ".market_data | \"Price: $\" + (.current_price.usd | tostring) + \" | High: $\" + (.high_24h.usd | tostring) + \" | Low: $\" + (.low_24h.usd | tostring) + \" | Change: \" + (.price_change_percentage_24h | tostring) + \"%\"",
            "Given this price data, provide a technical analysis: identify trend direction, key support/resistance levels, RSI if you can infer it, and one actionable observation. 4 lines max."
        );

        // ── Q&A Agent ──
        e.setService(
            "qa",
            "", // URL passed by user or empty for pure LLM
            ".", // pass-through
            "Answer the following question accurately and concisely. Provide reasoning where relevant. 3-5 lines max."
        );

        // ── Strategy Evaluator ──
        e.setService(
            "strategy",
            "", // context provided in question
            ".", // pass-through
            "Evaluate this trading idea. Assess: (1) market conditions fit, (2) risk/reward profile, (3) key invalidation point, (4) conviction level (High/Medium/Low). Be specific and data-driven. 5 lines max."
        );

        vm.stopBroadcast();

        console.log("=== Services Configured ===");
        console.log("sentiment, summarizer, market, research, ta, qa, strategy");
        console.log("Escrow:", ESCROW);
    }
}
