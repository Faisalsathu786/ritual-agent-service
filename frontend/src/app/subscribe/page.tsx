'use client';

import { Suspense } from 'react';
import { useState } from 'react';
import { useAccount, useWriteContract, useReadContract } from 'wagmi';
import { useSearchParams } from 'next/navigation';
import { ConnectKitButton } from 'connectkit';
import { parseEther, formatEther } from 'viem';
import { ADDRESSES, ABIS } from '@/lib/contracts';
import { useSubscription, TIER_LABELS, CYCLE_LABELS } from '@/hooks/useContracts';
import { Check, AlertTriangle, Loader2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const PRICES: Record<number, Record<number, string>> = {
  0: { 0: '0.5', 1: '1',   2: '3'  },
  1: { 0: '1.5', 1: '3',   2: '8'  },
  2: { 0: '4',   1: '8',   2: '20' },
};

export default function SubscribePage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-gray-500">Loading...</div>}>
      <SubscribeInner />
    </Suspense>
  );
}

function SubscribeInner() {
  const { address, isConnected } = useAccount();
  const params = useSearchParams();
  const initialTier = Number(params.get('tier') || 0);

  const [tier, setTier] = useState(initialTier);
  const [cycle, setCycle] = useState(2); // default 30-day
  const [txHash, setTxHash] = useState<string>();

  const sub = useSubscription();
  const subData = sub.data as any;

  const { writeContractAsync, isPending, isSuccess, error, data: hash } = useWriteContract();

  const price = PRICES[tier]?.[cycle] || '3';

  const handleSubscribe = async () => {
    if (!address) return;
    try {
      const result = await writeContractAsync({
        address: ADDRESSES.SubscriptionManager as `0x${string}`,
        abi: ABIS.SubscriptionManager,
        functionName: 'subscribe',
        args: [tier, cycle],
        value: parseEther(price),
      });
      setTxHash(result);
    } catch (e) {
      console.error(e);
    }
  };

  const active = subData?.active;
  const isExpired = active && BigInt(subData?.endTime || 0) < BigInt(Math.floor(Date.now() / 1000));
  const currentTier = subData?.tier;
  const endDate = subData?.endTime ? new Date(Number(subData.endTime) * 1000) : null;

  if (!isConnected) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <h1 className="text-2xl font-bold mb-4">Connect to Subscribe</h1>
        <p className="text-gray-400 mb-6">Link your wallet to subscribe to AI services on Ritual Chain.</p>
        <ConnectKitButton.Custom>
          {({ show }) => (
            <button onClick={show}
              className="px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-500 transition-all">
              Connect Wallet
            </button>
          )}
        </ConnectKitButton.Custom>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-slide-up">
      <h1 className="text-2xl font-bold mb-2 text-center">Subscribe</h1>
      <p className="text-gray-400 text-center mb-10">Pick your plan and unlock AI agents on Ritual Chain</p>

      {/* Existing subscription */}
      {active && !isExpired && (
        <div className="mb-8 p-4 rounded-xl border border-accent-green/30 bg-accent-green/5">
          <div className="flex items-center gap-2 mb-1">
            <Check size={18} className="text-accent-green" />
            <span className="font-semibold text-accent-green">
              Active: {TIER_LABELS[Number(currentTier)]}
            </span>
          </div>
          <p className="text-sm text-gray-400">
            Expires {endDate?.toLocaleDateString()} at {endDate?.toLocaleTimeString()}
          </p>
          <p className="text-xs text-gray-500 mt-2">
            You can still subscribe to upgrade. New subscription will replace the current one.
          </p>
        </div>
      )}

      {/* Tier selector */}
      <div className="mb-6">
        <label className="text-sm text-gray-400 mb-2 block">Tier</label>
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map(t => (
            <button key={t} onClick={() => setTier(t)}
              className={`p-4 rounded-xl border text-left transition-all ${
                tier === t
                  ? 'border-purple-500 bg-purple-900/30'
                  : 'border-white/5 bg-ritual-900/40 hover:border-white/10'
              }`}>
              <div className="font-semibold">{TIER_LABELS[t]}</div>
              <div className="text-xs text-gray-500 mt-1">
                {t === 0 ? '2/day' : t === 1 ? '5/day' : '∞/day'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cycle selector */}
      <div className="mb-8">
        <label className="text-sm text-gray-400 mb-2 block">Cycle</label>
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map(c => (
            <button key={c} onClick={() => setCycle(c)}
              className={`p-3 rounded-xl border text-center transition-all ${
                cycle === c
                  ? 'border-purple-500 bg-purple-900/30'
                  : 'border-white/5 bg-ritual-900/40 hover:border-white/10'
              }`}>
              <div className="font-semibold">{CYCLE_LABELS[c]}</div>
              <div className={`text-sm mt-0.5 ${cycle === c ? 'text-purple-300' : 'text-gray-500'}`}>
                {PRICES[tier]?.[c]} RITUAL
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="p-6 rounded-2xl border border-white/5 bg-ritual-900/50 mb-6">
        <h3 className="font-semibold mb-3">Order Summary</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Tier</span>
            <span>{TIER_LABELS[tier]}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Cycle</span>
            <span>{CYCLE_LABELS[cycle]}</span>
          </div>
          <div className="flex justify-between border-t border-white/5 pt-2 mt-2">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-purple-300 text-lg">{price} RITUAL</span>
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>Platform fee (20%)</span>
            <span>{(Number(price) * 0.2).toFixed(2)} RITUAL</span>
          </div>
        </div>
      </div>

      {/* Subscribe button */}
      {!isSuccess ? (
        <button onClick={handleSubscribe} disabled={isPending}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-lg hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 transition-all shadow-lg shadow-purple-600/20">
          {isPending ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={20} className="animate-spin" />
              Confirming...
            </span>
          ) : (
            `Subscribe — ${price} RITUAL`
          )}
        </button>
      ) : (
        <div className="text-center">
          <div className="p-4 rounded-xl border border-accent-green/30 bg-accent-green/5 mb-4">
            <Check size={20} className="text-accent-green mx-auto mb-1" />
            <p className="font-semibold text-accent-green">Subscription Active!</p>
            {txHash && (
              <a
                href={`https://explorer.ritualfoundation.org/tx/${txHash}`}
                target="_blank" rel="noopener"
                className="text-xs text-purple-400 hover:underline mt-1 inline-block">
                View on Explorer →
              </a>
            )}
          </div>
          <Link href="/dashboard"
            className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300">
            Go to Dashboard <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 rounded-xl border border-red-500/30 bg-red-900/20 text-sm text-red-400 flex items-start gap-2">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{(error as any)?.shortMessage || (error as any)?.message || 'Transaction failed'}</span>
        </div>
      )}
    </div>
  );
}
