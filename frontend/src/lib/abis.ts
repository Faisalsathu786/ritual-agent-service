// ═══════════════════════════════════════════════════════════════
//  CONTRACT ABIS — application-level ABIs for wagmi/viem
// ═══════════════════════════════════════════════════════════════

export const ABIS = {
  SubscriptionManager: [
    // ── Write ──
    {
      name: 'initialize',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [], outputs: [],
    },
    {
      name: 'subscribe',
      type: 'function', stateMutability: 'payable',
      inputs: [
        { name: 'tier', type: 'uint8' },
        { name: 'cycle', type: 'uint8' },
      ], outputs: [],
    },
    {
      name: 'requestService',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [{ name: 'question', type: 'string' }], outputs: [],
    },
    {
      name: 'renewSubscription',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [{ name: 'user', type: 'address' }], outputs: [],
    },
    // ── Read ──
    {
      name: 'pricing',
      type: 'function', stateMutability: 'view',
      inputs: [
        { name: 'tier', type: 'uint8' },
        { name: 'cycle', type: 'uint8' },
      ], outputs: [{ name: '', type: 'uint256' }],
    },
    {
      name: 'getUserSub',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'user', type: 'address' }],
      outputs: [{
        name: '', type: 'tuple',
        components: [
          { name: 'user',       type: 'address' },
          { name: 'tier',       type: 'uint8' },
          { name: 'startTime',  type: 'uint256' },
          { name: 'endTime',    type: 'uint256' },
          { name: 'tasksUsed',  type: 'uint256' },
          { name: 'dailyLimit', type: 'uint256' },
          { name: 'active',     type: 'bool' },
        ]
      }],
    },
    {
      name: 'accumulatedFees',
      type: 'function', stateMutability: 'view',
      inputs: [], outputs: [{ name: '', type: 'uint256' }],
    },
    {
      name: 'isWhitelisted',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'user', type: 'address' }],
      outputs: [{ name: '', type: 'bool' }],
    },
    {
      name: 'setWhitelist',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [
        { name: 'user', type: 'address' },
        { name: 'granted', type: 'bool' },
      ], outputs: [],
    },
  ],

  JobEscrow: [
    {
      name: 'createJob',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [
        { name: 'question',    type: 'string' },
        { name: 'serviceType', type: 'string' },
        { name: 'extraParam',  type: 'string' },
      ], outputs: [{ name: '', type: 'uint256' }],
    },
    {
      name: 'checkAndFill',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [{ name: 'id', type: 'uint256' }], outputs: [],
    },
    {
      name: 'getJob',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'id', type: 'uint256' }],
      outputs: [{
        name: '', type: 'tuple',
        components: [
          { name: 'id',             type: 'uint256' },
          { name: 'user',           type: 'address' },
          { name: 'question',       type: 'string' },
          { name: 'serviceType',    type: 'string' },
          { name: 'serviceUrl',     type: 'string' },
          { name: 'jqFilter',       type: 'string' },
          { name: 'promptTemplate', type: 'string' },
          { name: 'status',         type: 'uint8' },
          { name: 'exeJobId',       type: 'bytes32' },
          { name: 'resultData',     type: 'bytes' },
          { name: 'timestamp',      type: 'uint256' },
        ]
      }],
    },
    {
      name: 'jobCount',
      type: 'function', stateMutability: 'view',
      inputs: [], outputs: [{ name: '', type: 'uint256' }],
    },
    {
      name: 'setService',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [
        { name: 'sType',   type: 'string' },
        { name: 'baseUrl', type: 'string' },
        { name: 'jq',      type: 'string' },
        { name: 'prompt',  type: 'string' },
      ], outputs: [],
    },
    {
      name: 'serviceUrls',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: '', type: 'string' }], outputs: [{ name: '', type: 'string' }],
    },
  ],

  AgentExecutor: [
    {
      name: 'fundWallet',
      type: 'function', stateMutability: 'payable',
      inputs: [{ name: 'lockBlocks', type: 'uint256' }], outputs: [],
    },
    {
      name: 'walletStatus',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'u', type: 'address' }],
      outputs: [
        { name: 'balance',   type: 'uint256' },
        { name: 'lockUntil', type: 'uint256' },
        { name: 'ready',     type: 'bool' },
      ],
    },
    {
      name: 'submitTask',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [
        { name: 'url',            type: 'string' },
        { name: 'jqFilter',       type: 'string' },
        { name: 'promptTemplate', type: 'string' },
      ], outputs: [{ name: 'jobId', type: 'bytes32' }],
    },
    {
      name: 'isComplete',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'id', type: 'bytes32' }], outputs: [{ name: '', type: 'bool' }],
    },
    {
      name: 'getResult',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'id', type: 'bytes32' }], outputs: [{ name: '', type: 'bytes' }],
    },
    {
      name: 'minWalletBalance',
      type: 'function', stateMutability: 'view',
      inputs: [], outputs: [{ name: '', type: 'uint256' }],
    },
  ],

  Reputation: [
    {
      name: 'rateAgent',
      type: 'function', stateMutability: 'nonpayable',
      inputs: [
        { name: 'agent',  type: 'address' },
        { name: 'rating', type: 'uint8' },
      ], outputs: [],
    },
    {
      name: 'getAverageScore',
      type: 'function', stateMutability: 'view',
      inputs: [{ name: 'agent', type: 'address' }],
      outputs: [{ name: '', type: 'uint256' }],
    },
  ],
};
