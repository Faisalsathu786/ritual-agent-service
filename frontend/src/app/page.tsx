import { Providers } from '@/components/Providers';
import { redirect } from 'next/navigation';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center animate-slide-up">
      {/* Logo */}
      <div className="mb-8">
        <div className="w-24 h-24 mx-auto rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-4xl shadow-lg shadow-purple-500/25">
          ❖
        </div>
      </div>

      <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
        AI <span className="text-purple-400">Fiverr</span> on{' '}
        <span className="bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">
          Ritual Chain
        </span>
      </h1>

      <p className="text-lg text-gray-400 max-w-2xl mb-10 leading-relaxed">
        The first decentralized AI service marketplace. Subscribe with RITUAL tokens,
        access TEE-attested AI agents for sentiment analysis, market research, and more.
        Every result is cryptographically verified — no forgeable outputs.
      </p>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Chain ID', value: '1979' },
          { label: 'Block Time', value: '350ms' },
          { label: 'Services', value: '7' },
          { label: 'TEE-Attested', value: '✓' },
        ].map(s => (
          <div key={s.label} className="bg-ritual-900/60 backdrop-blur rounded-xl p-4 border border-white/5">
            <div className="text-2xl font-bold text-purple-300">{s.value}</div>
            <div className="text-xs text-gray-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <a
        href="/subscribe"
        className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-lg hover:from-purple-500 hover:to-indigo-500 transition-all shadow-lg shadow-purple-600/30 hover:shadow-purple-500/40"
      >
        Get Started
        <span className="text-xl">→</span>
      </a>

      <p className="mt-4 text-sm text-gray-600">
        Testnet RITUAL tokens available via{' '}
        <a href="https://faucet.ritualfoundation.org" target="_blank" rel="noopener"
           className="text-purple-400 hover:underline">
          Ritual Faucet
        </a>
      </p>
    </div>
  );
}
