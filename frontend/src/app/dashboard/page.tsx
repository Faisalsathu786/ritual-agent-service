'use client';

import { useState, useEffect } from 'react';
import { useAccount, useWriteContract, useReadContract } from 'wagmi';
import { useSearchParams } from 'next/navigation';
import { ConnectKitButton } from 'connectkit';
import { formatEther } from 'viem';
import { ADDRESSES, ABIS } from '@/lib/contracts';
import { useSubscription, useWalletStatus, useJobCount, SERVICE_TYPES,
         TIER_LABELS, CYCLE_LABELS } from '@/hooks/useContracts';
import { Check, Clock, Zap, AlertTriangle, Loader2, RefreshCw, ExternalLink, Star } from 'lucide-react';
import Link from 'next/link';

function StatusBadge({ status }: { status: number }) {
  const labels = ['PENDING', 'PROCESSING', 'COMPLETE', 'FAILED'];
  const colors = [
    'text-gray-400 bg-gray-800',
    'text-blue-400 bg-blue-900/30',
    'text-green-400 bg-green-900/30',
    'text-red-400 bg-red-900/30',
  ];
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${colors[status] || colors[0]}`}>
      {labels[status] || 'PENDING'}
    </span>
  );
}

export default function DashboardPage() {
  const { address, isConnected } = useAccount();

  const subHook = useSubscription();
  const subData = subHook.data as any;
  const isWhitelisted = subHook.isWhitelisted;
  const wallet = useWalletStatus();
  const walletData = wallet.data as any;
  const jobCountQuery = useJobCount();
  const totalJobs = jobCountQuery.data as bigint | undefined;

  const [selectedService, setSelectedService] = useState('sentiment');
  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [polling, setPolling] = useState<NodeJS.Timeout>();

  const { writeContractAsync } = useWriteContract();

  const active = subData?.active;
  const tier = subData?.tier !== undefined ? Number(subData.tier) : null;
  const tasksUsed = subData?.tasksUsed ? Number(subData.tasksUsed) : 0;
  const dailyLimit = subData?.dailyLimit ? Number(subData.dailyLimit) : 0;
  const endDate = subData?.endTime ? new Date(Number(subData.endTime) * 1000) : null;

  // ── Submit a service request ──
  const handleSubmit = async () => {
    if (!question.trim()) return;
    setSubmitting(true);
    try {
      const service = SERVICE_TYPES.find(s => s.id === selectedService);
      // Build extra param based on service type
      let extra = '';
      if (selectedService === 'sentiment') extra = '&sortBy=publishedAt&pageSize=10&language=en';
      if (selectedService === 'market') extra = 'bitcoin%2Cethereum%2Csolana&vs_currencies=usd&include_24hr_change=true';
      if (selectedService === 'research' || selectedService === 'ta') {
        extra = `${question.trim().toLowerCase()}?localization=false&tickers=false&community_data=false&developer_data=false`;
      }

      await writeContractAsync({
        address: ADDRESSES.JobEscrow as `0x${string}`,
        abi: ABIS.JobEscrow,
        functionName: 'createJob',
        args: [question.trim(), service?.id || 'qa', extra],
      });
      setQuestion('');
      // Refresh
      sub.refetch();
    } catch (e) {
      console.error(e);
    }
    setSubmitting(false);
  };

  if (!isConnected) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <h1 className="text-2xl font-bold mb-4">Connect to Dashboard</h1>
        <p className="text-gray-400 mb-6">Link your wallet to access your AI service dashboard.</p>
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

  if (!active && !isWhitelisted) {
    return (
      <div className="max-w-xl mx-auto text-center py-20">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-2xl font-bold mb-3">No Active Subscription</h1>
        <p className="text-gray-400 mb-6">
          Subscribe to unlock AI agents on Ritual Chain. Plans start at 0.5 RITUAL for 3 days.
        </p>
        <Link href="/subscribe"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-500 transition-all">
          Subscribe Now <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-gray-400 text-sm">
            {isWhitelisted ? '⭐ Admin — unlimited access' : (TIER_LABELS[tier ?? 0] + ' tier · ' + (endDate?.toLocaleDateString() || ''))}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {isWhitelisted && (
            <span className="text-xs px-3 py-1 rounded-full bg-yellow-600/20 text-yellow-400 border border-yellow-600/30 font-semibold">
              ⭐ ADMIN
            </span>
          )}
          <div className="text-sm">
            <span className="text-gray-500">Tasks today: </span>
            <span className="text-purple-300">{isWhitelisted ? '∞' : (tasksUsed + '/' + (dailyLimit === 0 ? '∞' : dailyLimit))}</span>
          </div>
          <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full ${
            walletData?.[2] ? 'bg-accent-green/10 text-accent-green' : 'bg-yellow-600/10 text-yellow-400'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {walletData?.[2] ? 'Wallet funded' : 'Fund wallet'}
          </div>
        </div>
      </div>

      {/* Service request card */}
      <div className="p-6 rounded-2xl border border-white/5 bg-ritual-900/50 backdrop-blur mb-8">
        <h2 className="font-semibold mb-4">Request AI Service</h2>

        <div className="mb-4">
          <label className="text-sm text-gray-400 mb-2 block">Service Type</label>
          <select value={selectedService} onChange={e => setSelectedService(e.target.value)}
            className="w-full p-3 rounded-xl border border-white/10 bg-ritual-800 text-white text-sm focus:border-purple-500 outline-none">
            {SERVICE_TYPES.map(s => (
              <option key={s.id} value={s.id} disabled={s.tier === 'Premium' && tier !== 2}>
                {s.icon} {s.label} {s.tier === 'Premium' && tier !== 2 ? '(Premium only)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="text-sm text-gray-400 mb-2 block">
            {selectedService === 'sentiment' && 'What asset/topic? (e.g. "Bitcoin", "Ethereum ETF")'}
            {selectedService === 'summarizer' && 'Article URL to summarize'}
            {selectedService === 'market' && 'What market? (e.g. "crypto overview", "DeFi")'}
            {selectedService === 'research' && 'Token symbol or name (e.g. "SOL", "Arbitrum")'}
            {selectedService === 'ta' && 'Token for TA (e.g. "BTC", "ETH")'}
            {selectedService === 'qa' && 'Your question'}
            {selectedService === 'strategy' && 'Describe your trade idea'}
          </label>
          <textarea value={question} onChange={e => setQuestion(e.target.value)}
            rows={2}
            placeholder="Type your request..."
            className="w-full p-3 rounded-xl border border-white/10 bg-ritual-800 text-white text-sm focus:border-purple-500 outline-none resize-none" />
        </div>

        <button onClick={handleSubmit} disabled={submitting || !question.trim()}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-500 disabled:opacity-40 transition-all">
          {submitting ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
          {submitting ? 'Processing...' : 'Submit Request'}
        </button>

        <p className="text-xs text-gray-600 mt-2">
          Results arrive in 2-4 blocks (~1-2 seconds) via Ritual&apos;s TEE execution
        </p>
      </div>

      {/* Recent activity */}
      <div className="p-6 rounded-2xl border border-white/5 bg-ritual-900/50 backdrop-blur">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Activity</h2>
          <button onClick={() => { sub.refetch(); wallet.refetch(); }}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        <div className="text-center text-gray-500 text-sm py-8">
          <Clock size={24} className="mx-auto mb-2 text-gray-600" />
          Submit your first request above. Results will appear here with TEE attestation verification.
        </div>
      </div>
    </div>
  );
}

function ArrowRight({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>;
}
