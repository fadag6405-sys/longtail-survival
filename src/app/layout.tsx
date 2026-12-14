import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LongTail Survival — Solana DEX Pool Survival Analytics',
  description:
    'Live cohort survival funnel, bonding-curve zombie detection, token drill-down, and methodology across Solana DEX pools powered by CoinGecko Onchain API.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0b0d10] text-[#ece8df] selection:bg-[#e86a42]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
