// ═══════════════════════════════════════════════════════════════
//  CONTRACT ADDRESSES — update after deployment
// ═══════════════════════════════════════════════════════════════

export const ADDRESSES = {
  SubscriptionManager: '0x0000000000000000000000000000000000000000',
  ServiceRegistry:    '0x0000000000000000000000000000000000000000',
  AgentExecutor:      '0x0000000000000000000000000000000000000000',
  JobEscrow:          '0x0000000000000000000000000000000000000000',
  Reputation:         '0x0000000000000000000000000000000000000000',
} as const;

export const RITUAL_CHAIN = {
  id: 1979,
  name: 'Ritual Chain',
  rpc: 'https://rpc.ritualfoundation.org',
  explorer: 'https://explorer.ritualfoundation.org',
  faucet: 'https://faucet.ritualfoundation.org',
} as const;

export { ABIS } from './abis';
