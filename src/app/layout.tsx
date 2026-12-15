import '@fontsource-variable/inter-tight';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LongTail Survival — Do Solana Launches Live Past Day 7?',
  description:
    'Empirical Solana DEX pool survival analytics across 0–1d, 7d, 14d, and 30d cohorts. Powered by CoinGecko Onchain Megafilter, Token Info, Top Holders, and OHLCV.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0A0E14] text-[#F8FAFC] selection:bg-[#00C896]/25 selection:text-[#F8FAFC]">
        {children}
      </body>
    </html>
  );
}
