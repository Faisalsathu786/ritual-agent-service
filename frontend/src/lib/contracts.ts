// ═══════════════════════════════════════════════════════════════
//  CONTRACT ADDRESSES — update after deployment
// ═══════════════════════════════════════════════════════════════

export const ADDRESSES = {
  SubscriptionManager: '0x65F996458C0F15348b956715aEEfc96444D888a5',
  ServiceRegistry:    '0xdC074e712eEF575EA6768C0915F2e7f69a5CCc1b',
  AgentExecutor:      '0x391D1894E107E6d8895F5Ecc0000C3Dc7C3f8f61',
  JobEscrow:          '0xCF7f29bE6efD0939dF6b8B70CF86930A0F090C2b',
  Reputation:         '0xFA3b9054D040De24B000f840242025CCBC4C448d',
} as const;

export const RITUAL_CHAIN = {
  id: 1979,
  name: 'Ritual Chain',
  rpc: 'https://rpc.ritualfoundation.org',
  explorer: 'https://explorer.ritualfoundation.org',
  faucet: 'https://faucet.ritualfoundation.org',
} as const;

export { ABIS } from './abis';
