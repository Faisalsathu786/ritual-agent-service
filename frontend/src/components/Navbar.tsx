'use client';

import Link from 'next/link';
import { useAccount } from 'wagmi';
import { ConnectKitButton } from 'connectkit';
import { Menu, X, Zap } from 'lucide-react';
import { useState } from 'react';

const NAV = [
  { href: '/',          label: 'Home' },
  { href: '/services',  label: 'Services' },
  { href: '/subscribe',  label: 'Subscribe' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Navbar() {
  const { isConnected, address } = useAccount();
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 w-full z-50 bg-ritual-950/80 backdrop-blur-md border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <span className="text-purple-400 text-2xl">❖</span>
          <span className="hidden sm:inline bg-gradient-to-r from-purple-300 to-indigo-300 bg-clip-text text-transparent">
            AI Fiverr
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {NAV.map(n => (
            <Link key={n.href} href={n.href}
              className="px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
              {n.label}
            </Link>
          ))}
          <div className="ml-4">
            <ConnectKitButton.Custom>
              {({ show, isConnected, truncatedAddress }) => (
                <button onClick={show}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    isConnected
                      ? 'bg-white/5 text-gray-300 border border-white/10 hover:border-purple-500/50'
                      : 'bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-600/20'
                  }`}>
                  {isConnected ? (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
                      {truncatedAddress}
                    </span>
                  ) : 'Connect Wallet'}
                </button>
              )}
            </ConnectKitButton.Custom>
          </div>
        </div>

        {/* Mobile toggle */}
        <button onClick={() => setOpen(!open)} className="md:hidden p-2 text-gray-400">
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-white/5 bg-ritual-900/95 backdrop-blur px-4 py-3 space-y-1">
          {NAV.map(n => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5">
              {n.label}
            </Link>
          ))}
          <div className="pt-2">
            <ConnectKitButton.Custom>
              {({ show, isConnected, truncatedAddress }) => (
                <button onClick={show} className="w-full px-4 py-2 rounded-xl text-sm font-medium bg-purple-600 text-white">
                  {isConnected ? truncatedAddress : 'Connect Wallet'}
                </button>
              )}
            </ConnectKitButton.Custom>
          </div>
        </div>
      )}
    </nav>
  );
}
