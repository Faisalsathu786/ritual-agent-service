import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import { Navbar } from '@/components/Navbar';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'AI Fiverr — Ritual Chain',
  description: 'Decentralized AI service marketplace on Ritual Chain. Subscribe to AI agents for sentiment analysis, market research, summarization, and more.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ritual-950 text-white font-sans antialiased">
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-ritual-950 to-ritual-950 pointer-events-none" />
        <Providers>
          <Navbar />
          <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12 animate-fade-in">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
