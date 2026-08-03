// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// ═══════════════════════════════════════════════════════════════════════
//  RITUAL SYSTEM CONTRACT INTERFACES
//  Addresses verified against docs.ritualfoundation.org testnet
// ═══════════════════════════════════════════════════════════════════════

/// @notice RitualWallet — fee escrow. MUST fund BEFORE submitting async calls.
interface IRitualWallet {
    function deposit(uint256 lockDuration) external payable;
    function depositFor(address user, uint256 lockDuration) external payable;
    function withdraw(uint256 amount) external;
    function balanceOf(address account) external view returns (uint256);
    function lockUntil(address account) external view returns (uint256);
}

/// @notice Scheduler — deferred execution at future blocks
interface IScheduler {
    function schedule(
        address target,
        bytes calldata data,
        uint256 blockDelay
    ) external returns (uint256 jobId);
}

/// @notice TEEServiceRegistry — registered TEE executors
interface ITEEServiceRegistry {
    function getExecutor() external view returns (address);
    function isExecutor(address) external view returns (bool);
}

/// @notice AsyncJobTracker — async job lifecycle
interface IAsyncJobTracker {
    function hasPendingJob(address sender) external view returns (bool);
}

// ═══════════════════════════════════════════════════════════════════════
//  AGENT EXECUTOR
//  Executes AI workflows: HTTP → JQ → LLM (one async precompile per tx)
// ═══════════════════════════════════════════════════════════════════════

contract AgentExecutor {
    // ── Precompile addresses ──────────────────────
    address constant HTTP_PC = address(0x0801);
    address constant LLM_PC  = address(0x0802);
    address constant JQ_PC   = address(0x0803);

    // ── System contract addresses (verify on testnet) ──
    IRitualWallet      constant RITUAL_WALLET  = IRitualWallet(0x532F0dF0896F353d8C3DD8cc134e8129DA2a3948);
    IScheduler         constant SCHEDULER      = IScheduler(0x56e776BAE2DD60664b69Bd5F865F1180ffB7D58B);
    ITEEServiceRegistry constant TEE_REGISTRY  = ITEEServiceRegistry(0x9644e8562cE0Fe12b4deeC4163c064A8862Bf47F);
    IAsyncJobTracker   constant JOB_TRACKER    = IAsyncJobTracker(0xC069FFCa0389f44eCA2C626e55491b0ab045AEF5);
    address constant ASYNC_DELIVERY           = 0x5A16214fF555848411544b005f7Ac063742f39F6;

    // ── Constants ────────────────────────────────
    uint8 constant HTTP_GET  = 1;
    uint8 constant HTTP_POST = 2;
    uint8 constant JQ_STRING = 2;
    uint256 constant DEFAULT_TTL = 30;       // blocks
    uint256 constant LLM_CTX_LIMIT = 60000;  // keep prompt under 64K context

    // ── State ────────────────────────────────────
    address public owner;
    uint256 public minWalletBalance = 0.01 ether; // min RITUAL in RitualWallet

    enum Phase { NONE, FETCHING, PARSING, ANALYZING, COMPLETE, FAILED }

    struct Job {
        address user;
        string  url;
        string  jqFilter;
        string  promptTemplate;
        bytes   httpBody;
        bytes   jqResult;
        bytes   llmResult;
        Phase   phase;
        uint40  createdAt;
        bytes   errorData;
    }

    uint256 public jobCounter;
    mapping(bytes32 => Job) public jobs;
    mapping(address => bytes32) public userActiveJob; // sender lock

    // ── Events ────────────────────────────────────
    event JobCreated(bytes32 indexed id, address indexed user);
    event Fetched(bytes32 indexed id, uint256 bodyLen);
    event Parsed(bytes32 indexed id, uint256 resultLen);
    event Analyzed(bytes32 indexed id, string preview);
    event JobDone(bytes32 indexed id);
    event JobFail(bytes32 indexed id, string reason);
    event WalletFunded(address indexed user, uint256 amount);

    modifier onlyOwner() { require(msg.sender == owner, "!owner"); _; }

    constructor() { owner = msg.sender; }

    // ═══════════════════════════════════════════════
    //  WALLET — must fund RitualWallet before tasks
    // ═══════════════════════════════════════════════

    /// @notice Deposit RITUAL into your RitualWallet for precompile fees
    function fundWallet(uint256 lockBlocks) external payable {
        require(msg.value > 0, "Zero value");
        RITUAL_WALLET.deposit{value: msg.value}(lockBlocks);
        emit WalletFunded(msg.sender, msg.value);
    }

    function walletStatus(address u) external view returns (
        uint256 balance, uint256 lockUntil, bool ready
    ) {
        balance = RITUAL_WALLET.balanceOf(u);
        lockUntil = RITUAL_WALLET.lockUntil(u);
        ready = balance >= minWalletBalance;
    }

    // ═══════════════════════════════════════════════
    //  SUBMIT TASK (entry point for JobEscrow)
    // ═══════════════════════════════════════════════

    function submitTask(
        string calldata url,
        string calldata jqFilter,
        string calldata promptTemplate
    ) external returns (bytes32 jobId) {
        // Sender lock — one pending job per EOA
        require(userActiveJob[msg.sender] == bytes32(0), "Sender busy");
        require(RITUAL_WALLET.balanceOf(msg.sender) >= minWalletBalance,
                "RitualWallet low — call fundWallet()");

        unchecked { jobCounter++; }
        jobId = keccak256(abi.encodePacked(msg.sender, url, block.timestamp, jobCounter));

        jobs[jobId] = Job({
            user: msg.sender,
            url: url,
            jqFilter: jqFilter,
            promptTemplate: promptTemplate,
            httpBody: "",
            jqResult: "",
            llmResult: "",
            phase: Phase.FETCHING,
            createdAt: uint40(block.timestamp),
            errorData: ""
        });
        userActiveJob[msg.sender] = jobId;

        // Schedule HTTP fetch via Scheduler
        SCHEDULER.schedule(
            address(this),
            abi.encodeWithSelector(this._fetchHTTP.selector, jobId),
            2
        );
        emit JobCreated(jobId, msg.sender);
    }

    // ═══════════════════════════════════════════════
    //  PHASE 1 — HTTP fetch via precompile 0x0801
    // ═══════════════════════════════════════════════

    function _fetchHTTP(bytes32 jobId) external {
        Job storage j = jobs[jobId];
        require(j.phase == Phase.FETCHING, "Bad phase");

        address exec = TEE_REGISTRY.getExecutor();
        require(exec != address(0), "No TEE executor");

        // ── 13-field HTTP precompile ABI ──
        bytes memory input = abi.encode(
            exec,               // 0: TEE executor
            new bytes[](0),     // 1: encryptedSecrets
            DEFAULT_TTL,        // 2: ttl (blocks)
            new bytes[](0),     // 3: secretSignatures
            bytes(""),          // 4: userPublicKey (empty=plaintext)
            j.url,              // 5: target URL
            HTTP_GET,           // 6: method (1=GET)
            new string[](0),    // 7: headerKeys
            new string[](0),    // 8: headerValues
            bytes(""),          // 9: body
            uint256(0),         // 10: dkmsKeyIndex
            uint8(0),           // 11: dkmsKeyFormat
            false               // 12: piiEnabled
        );

        (bool ok, bytes memory raw) = HTTP_PC.staticcall(input);

        if (!ok) {
            j.phase = Phase.FAILED;
            j.errorData = bytes("HTTP call reverted");
            userActiveJob[j.user] = bytes32(0);
            emit JobFail(jobId, "HTTP call reverted");
            return;
        }

        // Decode: (uint16 status, string[] hk, string[] hv, bytes body, string err)
        (uint16 sc, , , bytes memory body, string memory errMsg) =
            abi.decode(raw, (uint16, string[], string[], bytes, string));

        if (sc != 200 || bytes(errMsg).length > 0) {
            j.phase = Phase.FAILED;
            j.errorData = bytes(string(abi.encodePacked(
                "HTTP ", _uint2str(sc), ": ", errMsg
            )));
            userActiveJob[j.user] = bytes32(0);
            emit JobFail(jobId, string(j.errorData));
            return;
        }

        j.httpBody = body;
        j.phase = Phase.PARSING;
        emit Fetched(jobId, body.length);

        // Schedule JQ+LLM
        SCHEDULER.schedule(
            address(this),
            abi.encodeWithSelector(this._parseAndAnalyze.selector, jobId),
            2
        );
    }

    // ═══════════════════════════════════════════════
    //  PHASE 2 — JQ parse + LLM inference
    // ═══════════════════════════════════════════════

    function _parseAndAnalyze(bytes32 jobId) external {
        Job storage j = jobs[jobId];
        require(j.phase == Phase.PARSING, "Bad phase");

        // ── JQ precompile (0x0803) ──
        (bool jqOk, bytes memory jqRaw) = JQ_PC.staticcall(
            abi.encode(j.jqFilter, string(j.httpBody), JQ_STRING)
        );

        if (!jqOk || jqRaw.length == 0) {
            j.phase = Phase.FAILED;
            j.errorData = bytes("JQ returned empty");
            userActiveJob[j.user] = bytes32(0);
            emit JobFail(jobId, "JQ empty");
            return;
        }

        j.jqResult = jqRaw;
        j.phase = Phase.ANALYZING;
        emit Parsed(jobId, jqRaw.length);

        // ── LLM precompile (0x0802)  30-field ABI ──
        address exec = TEE_REGISTRY.getExecutor();

        // Build messages JSON (keep under 64K context)
        string memory prompt = j.promptTemplate;
        bytes memory jqStr = jqRaw;
        uint256 totalLen = bytes(prompt).length + jqStr.length;
        if (totalLen > LLM_CTX_LIMIT) {
            // Truncate JQ result to fit
            uint256 keep = LLM_CTX_LIMIT - bytes(prompt).length - 200;
            bytes memory truncated = new bytes(keep);
            for (uint256 i = 0; i < keep && i < jqStr.length; i++) {
                truncated[i] = jqStr[i];
            }
            prompt = string(abi.encodePacked(prompt, "\n", truncated));
        } else {
            prompt = string(abi.encodePacked(prompt, "\n", string(jqStr)));
        }

        string memory messages = string(abi.encodePacked(
            '[{"role":"user","content":"', prompt, '"}]'
        ));

        bytes memory llmInput = abi.encode(
            exec,                    // 0: executor
            new bytes[](0),          // 1: encryptedSecrets
            uint256(60),             // 2: ttl
            new bytes[](0),          // 3: secretSignatures
            bytes(""),               // 4: userPublicKey
            messages,                // 5: messagesJson
            "zai-org/GLM-4.7-FP8",   // 6: model (64K ctx, MIT license)
            int256(0),               // 7: frequencyPenalty
            "",                      // 8: logitBias
            false,                   // 9: logprobs
            int256(256),             // 10: maxTokens
            "",                      // 11: metadata
            "",                      // 12: modalities
            uint256(1),              // 13: n
            false,                   // 14: parallelToolCalls
            int256(0),               // 15: presencePenalty
            "",                      // 16: reasoningEffort
            bytes(""),               // 17: responseFormat
            int256(-1),              // 18: seed
            "",                      // 19: serviceTier
            "",                      // 20: stop
            false,                   // 21: stream
            int256(700),             // 22: temperature (0.7)
            bytes(""),               // 23: toolChoice
            bytes(""),               // 24: tools
            int256(-1),              // 25: topLogprobs
            int256(1000),            // 26: topP
            "",                      // 27: user
            false,                   // 28: piiEnabled
            "gcs", "convos/", ""     // 29: convoHistory
        );

        (bool llmOk, bytes memory llmRaw) = LLM_PC.staticcall(llmInput);

        if (!llmOk) {
            j.phase = Phase.FAILED;
            j.errorData = bytes("LLM reverted");
            userActiveJob[j.user] = bytes32(0);
            emit JobFail(jobId, "LLM reverted");
            return;
        }

        // Decode: (bool hasError, bytes completion, bytes meta, string err, tuple history)
        (bool hasErr, bytes memory completion, , string memory llmErr, ) =
            abi.decode(llmRaw, (bool, bytes, bytes, string, (string, string, string)));

        if (hasErr || bytes(llmErr).length > 0) {
            j.phase = Phase.FAILED;
            j.errorData = bytes(hasErr ? llmErr : "LLM empty response");
            userActiveJob[j.user] = bytes32(0);
            emit JobFail(jobId, string(j.errorData));
            return;
        }

        j.llmResult = completion;
        j.phase = Phase.COMPLETE;
        userActiveJob[j.user] = bytes32(0);

        emit Analyzed(jobId, _preview(completion));
        emit JobDone(jobId);
    }

    // ═══════════════════════════════════════════════
    //  QUERIES
    // ═══════════════════════════════════════════════

    function getJob(bytes32 id) external view returns (Job memory) { return jobs[id]; }
    function getResult(bytes32 id) external view returns (bytes memory) {
        require(jobs[id].phase == Phase.COMPLETE, "Not done"); return jobs[id].llmResult;
    }
    function isComplete(bytes32 id) external view returns (bool) {
        return jobs[id].phase == Phase.COMPLETE;
    }
    function getActiveJob(address user) external view returns (bytes32) {
        return userActiveJob[user];
    }

    // ═══════════════════════════════════════════════
    //  ADMIN
    // ═══════════════════════════════════════════════

    function setMinBalance(uint256 v) external onlyOwner { minWalletBalance = v; }
    function forceCancel(bytes32 id) external onlyOwner {
        require(jobs[id].phase != Phase.COMPLETE, "Already done");
        userActiveJob[jobs[id].user] = bytes32(0);
        jobs[id].phase = Phase.FAILED;
        emit JobFail(id, "Admin cancel");
    }

    // ═══════════════════════════════════════════════
    //  INTERNAL HELPERS
    // ═══════════════════════════════════════════════

    function _uint2str(uint256 v) internal pure returns (string memory) {
        if (v == 0) return "0";
        uint256 d = v; uint256 l;
        while (d != 0) { l++; d /= 10; }
        bytes memory b = new bytes(l);
        while (v != 0) { b[--l] = bytes1(uint8(48 + (v % 10))); v /= 10; }
        return string(b);
    }

    function _preview(bytes memory b) internal pure returns (string memory) {
        uint256 len = b.length > 160 ? 160 : b.length;
        bytes memory p = new bytes(len);
        for (uint256 i = 0; i < len; i++) p[i] = b[i];
        return string(p);
    }
}
