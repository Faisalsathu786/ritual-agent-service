'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, createConfig, http } from 'wagmi';
import { defineChain } from 'viem';
import { ConnectKitProvider, getDefaultConfig } from 'connectkit';
import { useState } from 'react';

// Ritual Chain definition
export const ritualChain = defineChain({
  id: 1979,
  name: 'Ritual Chain',
  nativeCurrency: { name: 'RITUAL', symbol: 'RITUAL', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc.ritualfoundation.org'] },
  },
  blockExplorers: {
    default: { name: 'Ritual Explorer', url: 'https://explorer.ritualfoundation.org' },
  },
  testnet: true,
});

const config = createConfig(
  getDefaultConfig({
    appName: 'AI Fiverr — Ritual Chain',
    appDescription: 'Decentralized AI service marketplace',
    appUrl: 'https://ritual-agent-service.vercel.app',
    appIcon: 'https://ritualfoundation.org/favicon.ico',
    walletConnectProjectId: 'a0b1c2d3e4f5a0b1c2d3e4f5a0b1c2d3', // placeholder
    chains: [ritualChain],
    transports: {
      [ritualChain.id]: http(),
    },
  })
);

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <ConnectKitProvider
          theme="midnight"
          customTheme={{
            '--ck-font-family': 'Inter, system-ui, sans-serif',
            '--ck-border-radius': '12px',
            '--ck-overlay-background': 'rgba(0,0,0,0.7)',
            '--ck-overlay-backdrop-filter': 'blur(4px)',
          }}
        >
          {children}
        </ConnectKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
