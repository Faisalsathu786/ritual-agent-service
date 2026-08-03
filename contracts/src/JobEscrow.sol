// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AdminBase.sol";

// AgentExecutor interface — matches new submitTask / Phase API
interface IAgentExecutor {
    function submitTask(string calldata url, string calldata jqFilter, string calldata promptTemplate)
        external returns (bytes32 jobId);
    function isComplete(bytes32 jobId) external view returns (bool);
    function getResult(bytes32 jobId) external view returns (bytes memory);
    function getJob(bytes32 jobId) external view returns (AgentExecutorJob memory);
    function getActiveJob(address user) external view returns (bytes32);
    function fundWallet(uint256 lockBlocks) external payable;
    function walletStatus(address u) external view returns (uint256, uint256, bool);
}

// Minimal mirror of AgentExecutor.Job for the view function
struct AgentExecutorJob {
    address user;
    string  url;
    string  jqFilter;
    string  promptTemplate;
    bytes   httpBody;
    bytes   jqResult;
    bytes   llmResult;
    uint8   phase;
    uint40  createdAt;
    bytes   errorData;
}

/**
 * @title JobEscrow
 * @notice Route user tasks to AI agents, track lifecycle, verify completion
 * @dev Updated for AgentExecutor v2 — uses submitTask + proper Phase tracking
 */
contract JobEscrow is AdminBase {
    enum Status { PENDING, PROCESSING, COMPLETE, FAILED }

    struct Job {
        uint256  id;
        address  user;
        string   question;
        string   serviceType;
        string   serviceUrl;
        string   jqFilter;
        string   promptTemplate;
        Status   status;
        bytes32  exeJobId;       // AgentExecutor job identifier
        bytes    resultData;
        uint256  timestamp;
    }

    uint256 public jobCount;
    mapping(uint256 => Job) public jobs;

    IAgentExecutor public executor;

    // ── URL/JQ/Prompt routing per service type ────
    // These map human-readable question → agent workflow params
    string public newsApiBase   = "https://newsapi.org/v2/everything?q=";
    string public coingeckoApi  = "https://api.coingecko.com/api/v3/";

    mapping(string => string) public serviceUrls;     // type → base URL
    mapping(string => string) public serviceJq;       // type → JQ filter
    mapping(string => string) public servicePrompts;  // type → LLM prompt template

    event JobCreated(uint256 indexed id, address indexed user, bytes32 exeId);
    event JobFilled(uint256 indexed id, bytes result);
    event JobFail(uint256 indexed id, string reason);
    event ExecutorUpdated(address oldE, address newE);
    event ServiceDefined(string indexed sType, string url);

    constructor(address _executor) { executor = IAgentExecutor(_executor); }

    // ── Admin: service type configuration ─────────
    function setService(
        string calldata sType,
        string calldata baseUrl,
        string calldata jq,
        string calldata prompt
    ) external onlyOwner {
        serviceUrls[sType]    = baseUrl;
        serviceJq[sType]      = jq;
        servicePrompts[sType] = prompt;
        emit ServiceDefined(sType, baseUrl);
    }

    function setExecutor(address e) external onlyOwner {
        emit ExecutorUpdated(address(executor), e);
        executor = IAgentExecutor(e);
    }

    // ── Core: create a service job ────────────────

    function createJob(
        string calldata question,
        string calldata serviceType,
        string calldata extraParam     // extra query param (symbol, URL, etc.)
    ) external whenNotPaused returns (uint256) {
        require(bytes(serviceUrls[serviceType]).length > 0, "Unknown service");

        // Build full URL: baseUrl + question (URL-encoded off-chain) + extraParam
        string memory url = string(abi.encodePacked(
            serviceUrls[serviceType],
            question,
            extraParam
        ));

        // Submit to AgentExecutor
        bytes32 exeId = executor.submitTask(
            url,
            serviceJq[serviceType],
            servicePrompts[serviceType]
        );

        unchecked { jobCount++; }
        uint256 id = jobCount;

        jobs[id] = Job({
            id:          id,
            user:        msg.sender,
            question:    question,
            serviceType: serviceType,
            serviceUrl:  url,
            jqFilter:    serviceJq[serviceType],
            promptTemplate: servicePrompts[serviceType],
            status:      Status.PROCESSING,
            exeJobId:    exeId,
            resultData:  "",
            timestamp:   block.timestamp
        });

        emit JobCreated(id, msg.sender, exeId);
        return id;
    }

    // ── Complete a job (poll-based, called by user) ─

    function checkAndFill(uint256 id) external {
        Job storage j = jobs[id];
        require(j.status == Status.PROCESSING, "Not processing");

        if (executor.isComplete(j.exeJobId)) {
            j.resultData = executor.getResult(j.exeJobId);
            j.status = Status.COMPLETE;
            emit JobFilled(id, j.resultData);
        } else {
            // Check if it failed
            AgentExecutorJob memory ej = executor.getJob(j.exeJobId);
            if (uint8(ej.phase) == uint8(5)) { // Phase.FAILED = 5
                j.status = Status.FAILED;
                emit JobFail(id, string(ej.errorData));
            }
        }
    }

    // ── Queries ───────────────────────────────────

    function getJob(uint256 id) external view returns (Job memory) { return jobs[id]; }

    function getRecentJobs(uint256 limit) external view returns (Job[] memory) {
        uint256 start = jobCount > limit ? jobCount - limit + 1 : 1;
        uint256 len  = jobCount - start + 1;
        Job[] memory out = new Job[](len);
        for (uint256 i = 0; i < len; i++) {
            out[i] = jobs[start + i];
        }
        return out;
    }

    function getActiveExeJob(address user) external view returns (bytes32) {
        return executor.getActiveJob(user);
    }

    function checkWallet(address u) external view returns (uint256 bal, uint256 lockUntil, bool ready) {
        return executor.walletStatus(u);
    }
}
