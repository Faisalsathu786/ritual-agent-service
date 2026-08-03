// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/SubscriptionManager.sol";
import "../src/ServiceRegistry.sol";
import "../src/AgentExecutor.sol";
import "../src/JobEscrow.sol";
import "../src/Reputation.sol";

/**
 * @title DeployAI
 * @notice Deploy all AI Fiverr contracts to Ritual Chain testnet
 * @dev Run: forge script script/DeployAI.s.sol --rpc-url $RITUAL_RPC --broadcast -vvvv
 */
contract DeployAI is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);

        // 1. SubscriptionManager — tier pricing engine
        SubscriptionManager sub = new SubscriptionManager();
        sub.initialize();

        // 2. ServiceRegistry — agent registration
        ServiceRegistry registry = new ServiceRegistry();

        // 3. AgentExecutor — precompile orchestration (HTTP → JQ → LLM)
        AgentExecutor executor = new AgentExecutor();

        // 4. JobEscrow — task routing (takes executor)
        JobEscrow escrow = new JobEscrow(address(executor));

        // 5. Reputation — on-chain ratings
        Reputation rep = new Reputation();

        vm.stopBroadcast();

        // Log addresses
        console.log("=== AI Fiverr Deployed on Ritual Chain ===");
        console.log("SubscriptionManager:", address(sub));
        console.log("ServiceRegistry:   ", address(registry));
        console.log("AgentExecutor:     ", address(executor));
        console.log("JobEscrow:         ", address(escrow));
        console.log("Reputation:        ", address(rep));
        console.log("==========================================");
    }
}
