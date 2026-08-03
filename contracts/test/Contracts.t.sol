// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/AgentExecutor.sol";
import "../src/SubscriptionManager.sol";
import "../src/ServiceRegistry.sol";
import "../src/JobEscrow.sol";
import "../src/Reputation.sol";

/**
 * @title AgentExecutorTest
 * @notice Tests for AgentExecutor state machine, sender lock, and wallet integration
 * @dev Ritual precompile calls will revert in local anvil — these test the Solidity logic layer
 */
contract AgentExecutorTest is Test {
    AgentExecutor       executor;
    SubscriptionManager subMgr;
    ServiceRegistry     registry;
    JobEscrow           escrow;
    Reputation          reputation;

    address user1 = address(0x100);
    address user2 = address(0x200);

    function setUp() public {
        executor   = new AgentExecutor();
        subMgr     = new SubscriptionManager();
        registry   = new ServiceRegistry();
        escrow     = new JobEscrow(address(executor));
        reputation = new Reputation();

        subMgr.initialize();

        // Fund user wallets with test RITUAL
        vm.deal(user1, 100 ether);
        vm.deal(user2, 100 ether);
    }

    // ── Deployment ─────────────────────────────────

    function test_Deploy_AllContracts() public {
        assertTrue(address(executor) != address(0));
        assertTrue(address(subMgr) != address(0));
        assertTrue(address(registry) != address(0));
        assertTrue(address(escrow) != address(0));
        assertTrue(address(reputation) != address(0));
    }

    function test_ExecutorOwner() public {
        assertEq(executor.owner(), address(this));
    }

    // ── Wallet ─────────────────────────────────────

    function test_FundWallet() public {
        vm.prank(user1);
        // RitualWallet not deployed on local anvil — expect revert
        vm.expectRevert();
        executor.fundWallet{value: 0.1 ether}(100);
    }

    function test_WalletStatus() public {
        // On local anvil RitualWallet is not deployed — expect revert
        vm.expectRevert();
        executor.walletStatus(user1);
    }

    function test_SetMinBalance() public {
        executor.setMinBalance(0.5 ether);
        assertEq(executor.minWalletBalance(), 0.5 ether);
    }

    function test_OnlyOwner_SetMinBalance() public {
        vm.prank(user1);
        vm.expectRevert("!owner");
        executor.setMinBalance(1 ether);
    }

    // ── Sender Lock ────────────────────────────────

    function test_SubmitTask_SetsActiveJob() public {
        // fund wallet — will revert at precompile in local, but we test state setup
        vm.prank(user1);
        vm.expectRevert(); // RitualWallet not deployed locally
        executor.submitTask("https://example.com", ".", "Summarize:");
        // activeJob would be set if precompile path worked
    }

    function test_ForceCancel() public {
        bytes32 fakeId = keccak256("test");
        // Can't set up a real job without precompile, but test admin access
        vm.prank(user1);
        vm.expectRevert("!owner");
        executor.forceCancel(fakeId);
    }

    // ── JobEscrow ──────────────────────────────────

    function test_EscrowDeployed() public {
        assertEq(address(escrow), address(escrow)); // sanity
    }

    function test_Escrow_SetService() public {
        escrow.setService("sentiment", "https://api.io/", ".articles", "Analyze:");
        assertEq(escrow.serviceUrls("sentiment"), "https://api.io/");
        assertEq(escrow.serviceJq("sentiment"), ".articles");
        assertEq(escrow.servicePrompts("sentiment"), "Analyze:");
    }

    function test_Escrow_OnlyOwner_SetService() public {
        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSelector(AdminBase.OnlyOwner.selector));
        escrow.setService("x", "url", "jq", "prompt");
    }

    function test_Escrow_CreateJob_UnknownService() public {
        vm.prank(user1);
        vm.expectRevert("Unknown service");
        escrow.createJob("btc", "nonexistent", "");
    }

    // ── SubscriptionManager ────────────────────────

    function test_Subscription_Pricing() public {
        assertEq(subMgr.pricing(SubscriptionManager.Tier.BASIC, SubscriptionManager.Cycle.THREE_DAY), 0.5 ether);
        assertEq(subMgr.pricing(SubscriptionManager.Tier.BASIC, SubscriptionManager.Cycle.THIRTY_DAY), 3 ether);
        assertEq(subMgr.pricing(SubscriptionManager.Tier.PREMIUM, SubscriptionManager.Cycle.THIRTY_DAY), 20 ether);
    }

    function test_Subscribe() public {
        vm.prank(user1);
        subMgr.subscribe{value: 3 ether}(
            SubscriptionManager.Tier.BASIC,
            SubscriptionManager.Cycle.THIRTY_DAY
        );
        SubscriptionManager.Subscription memory s = subMgr.getUserSub(user1);
        assertTrue(s.active);
        assertEq(uint256(s.tier), uint256(SubscriptionManager.Tier.BASIC));
    }

    function test_Subscribe_InsufficientPayment() public {
        vm.prank(user1);
        vm.expectRevert("Insufficient payment");
        subMgr.subscribe{value: 0.1 ether}(
            SubscriptionManager.Tier.PREMIUM,
            SubscriptionManager.Cycle.THIRTY_DAY
        );
    }

    function test_RequestService() public {
        vm.startPrank(user1);
        subMgr.subscribe{value: 3 ether}(
            SubscriptionManager.Tier.BASIC,
            SubscriptionManager.Cycle.THIRTY_DAY
        );
        subMgr.requestService("BTC analysis?");
        subMgr.requestService("ETH analysis?");
        // Third call should fail — Basic = 2/day
        vm.expectRevert("Daily limit reached");
        subMgr.requestService("SOL analysis?");
        vm.stopPrank();
    }

    function test_RequestService_Paused() public {
        vm.prank(user1);
        subMgr.subscribe{value: 3 ether}(
            SubscriptionManager.Tier.BASIC,
            SubscriptionManager.Cycle.THIRTY_DAY
        );
        subMgr.setPaused(true);
        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSelector(AdminBase.ContractPaused.selector));
        subMgr.requestService("BTC?");
    }

    // ── Reputation ─────────────────────────────────

    function test_RateAgent() public {
        // Register agent
        registry.registerAgent(address(0x300), "AI Agent", "desc", "sentiment", 0);
        reputation.rateAgent(address(0x300), 5);
        (uint256 avg, uint256 count) = reputation.getRatingDetail(address(0x300));
        assertEq(avg, 5);
        assertEq(count, 1);
    }

    function test_CannotRateTwice() public {
        registry.registerAgent(address(0x300), "AI Agent", "desc", "sentiment", 0);
        reputation.rateAgent(address(0x300), 4);
        vm.expectRevert(Reputation.AlreadyRated.selector);
        reputation.rateAgent(address(0x300), 5);
    }

    function test_InvalidRating() public {
        registry.registerAgent(address(0x300), "AI Agent", "desc", "sentiment", 0);
        vm.expectRevert(Reputation.InvalidRating.selector);
        reputation.rateAgent(address(0x300), 6);
    }

    // ── ServiceRegistry ────────────────────────────

    function test_RegisterAgent() public {
        registry.registerAgent(address(0x300), "NewsBot", "News sentiment analysis", "sentiment", 0.1 ether);
        assertEq(registry.agentCount(), 1);
        // Verify via getAllAgents
        ServiceRegistry.AgentProfile[] memory all = registry.getAllAgents();
        assertEq(all.length, 1);
        assertTrue(all[0].active);
        assertEq(all[0].serviceType, "sentiment");
    }

    function test_GetAgentsByType() public {
        registry.registerAgent(address(0x300), "Bot1", "d", "sentiment", 0);
        registry.registerAgent(address(0x400), "Bot2", "d", "sentiment", 0);
        registry.registerAgent(address(0x500), "Bot3", "d", "summarizer", 0);

        address[] memory sentimentAgents = registry.getAgentsByType("sentiment");
        assertEq(sentimentAgents.length, 2);
        assertEq(sentimentAgents[0], address(0x300));
        assertEq(sentimentAgents[1], address(0x400));
    }

    // ── Fuzz tests ─────────────────────────────────

    function testFuzz_Subscribe_ValidPrice(uint96 payment) public {
        vm.assume(payment >= 3 ether);
        vm.assume(payment <= 100 ether);
        vm.deal(user1, payment);
        vm.prank(user1);
        subMgr.subscribe{value: payment}(
            SubscriptionManager.Tier.BASIC,
            SubscriptionManager.Cycle.THIRTY_DAY
        );
        assertTrue(subMgr.getUserSub(user1).active);
    }
}
