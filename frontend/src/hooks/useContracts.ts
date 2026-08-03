'use client';

import { useAccount, useReadContract, useWriteContract, useWatchContractEvent } from 'wagmi';
import { parseEther, formatEther } from 'viem';
import { ADDRESSES, ABIS } from '@/lib/contracts';

// ── Tier / Cycle helpers ──
export const TIERS = { BASIC: 0, STANDARD: 1, PREMIUM: 2 } as const;
export const CYCLES = { THREE_DAY: 0, SEVEN_DAY: 1, THIRTY_DAY: 2 } as const;

export const TIER_LABELS: Record<number, string>  = { 0: 'Basic', 1: 'Standard', 2: 'Premium' };
export const CYCLE_LABELS: Record<number, string> = { 0: '3-Day', 1: '7-Day', 2: '30-Day' };
export const TIER_COLORS: Record<number, string> = {
  0: 'border-gray-600 bg-gray-900/40',
  1: 'border-purple-600 bg-purple-900/20',
  2: 'border-yellow-600 bg-yellow-900/20',
};

export const SERVICE_TYPES = [
  { id: 'sentiment',  label: 'News Sentiment',       icon: '📊', tier: 'Basic' },
  { id: 'summarizer', label: 'Article Summarizer',    icon: '📝', tier: 'Standard' },
  { id: 'market',     label: 'Market Brief',          icon: '📈', tier: 'Standard' },
  { id: 'research',   label: 'Token Research',        icon: '🔬', tier: 'Standard' },
  { id: 'ta',         label: 'TA Scanner',            icon: '📉', tier: 'Standard' },
  { id: 'qa',         label: 'Q&A Agent',             icon: '💬', tier: 'Standard' },
  { id: 'strategy',   label: 'Strategy Evaluator',    icon: '🎯', tier: 'Premium' },
];

// ── useSubscription — reads user's subscription state ──
export function useSubscription() {
  const { address } = useAccount();
  const sub = useReadContract({
    address: ADDRESSES.SubscriptionManager as `0x${string}`,
    abi: ABIS.SubscriptionManager,
    functionName: 'getUserSub',
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 15_000 },
  });
  // Check whitelist status
  const wl = useReadContract({
    address: ADDRESSES.SubscriptionManager as `0x${string}`,
    abi: ABIS.SubscriptionManager,
    functionName: 'isWhitelisted',
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 15_000 },
  });
  // If whitelisted, treat as active premium with unlimited
  const isWl = wl.data as boolean;
  return {
    data: isWl
      ? { user: address, tier: 2, startTime: 0n, endTime: 9999999999n, tasksUsed: 0, dailyLimit: 999999n, active: true, _whitelisted: true }
      : (sub.data as any),
    isWhitelisted: isWl,
    refetch: sub.refetch,
  };
}

// ── usePricing — read all tier/cycle prices ──
export function usePricing() {
  const { address } = useAccount();
  // We'll batch-read via a single contract call pattern
  // For simplicity, read one at a time
  return useReadContract({
    address: ADDRESSES.SubscriptionManager as `0x${string}`,
    abi: ABIS.SubscriptionManager,
    functionName: 'pricing',
    args: [0, 2], // BASIC, THIRTY_DAY as sample
    query: { enabled: !!address },
  });
}

// ── useJob — read a specific job ──
export function useJob(jobId: bigint | undefined) {
  return useReadContract({
    address: ADDRESSES.JobEscrow as `0x${string}`,
    abi: ABIS.JobEscrow,
    functionName: 'getJob',
    args: jobId !== undefined ? [jobId] : undefined,
    query: { enabled: jobId !== undefined, refetchInterval: 10_000 },
  });
}

// ── useJobCount ──
export function useJobCount() {
  return useReadContract({
    address: ADDRESSES.JobEscrow as `0x${string}`,
    abi: ABIS.JobEscrow,
    functionName: 'jobCount',
    query: { refetchInterval: 10_000 },
  });
}

// ── useWalletStatus ──
export function useWalletStatus() {
  const { address } = useAccount();
  return useReadContract({
    address: ADDRESSES.AgentExecutor as `0x${string}`,
    abi: ABIS.AgentExecutor,
    functionName: 'walletStatus',
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 15_000 },
  });
}
