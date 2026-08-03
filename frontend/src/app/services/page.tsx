'use client';

import { useAccount } from 'wagmi';
import { SERVICE_TYPES, TIERS, TIER_LABELS, TIER_COLORS } from '@/hooks/useContracts';
import { ConnectKitButton } from 'connectkit';
import { Zap, Shield, Clock, Check } from 'lucide-react';
import Link from 'next/link';

const TIER_DETAILS = [
  {
    tier: TIERS.BASIC,
    name: 'Basic',
    price: { '3-Day': '0.5', '7-Day': '1', '30-Day': '3' },
    tasks: '2/day',
    features: ['Sentiment analysis', 'Standard queue', 'TEE-attested results'],
    color: 'border-gray-600',
    bg: 'bg-gray-900/30',
    btn: 'bg-gray-600 hover:bg-gray-500',
  },
  {
    tier: TIERS.STANDARD,
    name: 'Standard',
    price: { '3-Day': '1.5', '7-Day': '3', '30-Day': '8' },
    tasks: '5/day',
    features: ['All 7 services', 'Daily market briefing', '24h expiry notification', 'Priority queue'],
    color: 'border-purple-500',
    bg: 'bg-purple-900/20',
    btn: 'bg-purple-600 hover:bg-purple-500',
    popular: true,
  },
  {
    tier: TIERS.PREMIUM,
    name: 'Premium',
    price: { '3-Day': '4', '7-Day': '8', '30-Day': '20' },
    tasks: 'Unlimited',
    features: ['All services + priority', 'Dedicated TEE execution', 'API access', 'Personalized analysis', 'Custom request types'],
    color: 'border-yellow-600',
    bg: 'bg-yellow-900/15',
    btn: 'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500',
  },
];

export default function ServicesPage() {
  const { isConnected } = useAccount();

  return (
    <div className="animate-slide-up">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-3">AI Services</h1>
        <p className="text-gray-400 max-w-xl mx-auto">
          Seven AI-powered services running inside Ritual&apos;s TEE. Every result is cryptographically attested.
        </p>
      </div>

      {/* Service grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-16">
        {SERVICE_TYPES.map(s => (
          <div key={s.id}
            className="p-5 rounded-xl border border-white/5 bg-ritual-900/50 hover:border-purple-500/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{s.icon}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full border ${
                s.tier === 'Premium' ? 'border-yellow-600/40 text-yellow-400' : 'border-purple-500/30 text-purple-300'
              }`}>{s.tier}</span>
            </div>
            <h3 className="font-semibold mb-1">{s.label}</h3>
            <p className="text-sm text-gray-500">
              {s.id === 'sentiment'  && 'Analyze crypto news sentiment — Bullish/Bearish/Neutral'}
              {s.id === 'summarizer' && 'Summarize any article in 3 lines'}
              {s.id === 'market'     && 'Daily market overview with key movers'}
              {s.id === 'research'   && 'Deep dive into any token — fundamentals, risks, metrics'}
              {s.id === 'ta'         && 'Technical analysis with support/resistance levels'}
              {s.id === 'qa'         && 'Ask anything — AI answers with web context'}
              {s.id === 'strategy'   && 'Evaluate your trading ideas — conviction level + risk assessment'}
            </p>
          </div>
        ))}
      </div>

      {/* Tier cards */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">Subscription Tiers</h2>
        <p className="text-gray-400">Pick a plan. Pay in RITUAL. Unlock AI agents.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
        {TIER_DETAILS.map(t => (
          <div key={t.name}
            className={`relative rounded-2xl border ${t.color} ${t.bg} p-6 backdrop-blur flex flex-col ${
              t.popular ? 'ring-1 ring-purple-500/50 shadow-lg shadow-purple-500/10' : ''
            }`}>
            {t.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-purple-600 text-xs font-semibold rounded-full">
                Most Popular
              </div>
            )}
            <h3 className="text-lg font-bold mb-3">{t.name}</h3>
            <div className="text-3xl font-bold mb-1">
              {t.price['30-Day']} <span className="text-base text-gray-400">RITUAL</span>
            </div>
            <p className="text-sm text-gray-400 mb-4">/ 30 days</p>

            <div className="text-sm mb-1">
              <span className="text-purple-300 font-semibold">{t.tasks}</span>
              <span className="text-gray-500 ml-1">daily tasks</span>
            </div>

            <ul className="mt-4 space-y-2 flex-1">
              {t.features.map(f => (
                <li key={f} className="flex items-start gap-2 text-sm text-gray-300">
                  <Check size={16} className="text-accent-green mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href={`/subscribe?tier=${t.tier}`}
              className={`mt-6 block text-center py-2.5 rounded-xl text-sm font-semibold text-white transition-all ${t.btn}`}>
              Subscribe {t.name}
            </Link>
          </div>
        ))}
      </div>

      {!isConnected && (
        <div className="text-center pb-8">
          <p className="text-gray-500 text-sm mb-3">Connect your wallet to subscribe</p>
          <ConnectKitButton.Custom>
            {({ show }) => (
              <button onClick={show}
                className="px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-500 transition-all">
                Connect Wallet
              </button>
            )}
          </ConnectKitButton.Custom>
        </div>
      )}
    </div>
  );
}
