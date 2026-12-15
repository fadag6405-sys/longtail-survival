'use client';

import { SCORE_DISCLAIMER } from '@/lib/survival';
import type { DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
}

const ENDPOINTS = [
  { path: '/onchain/pools/megafilter', purpose: '4 disjoint age cohorts', cache: '180s server' },
  { path: '/networks/solana/pools/{addr}', purpose: 'Pool reserve & 24h tx', cache: '180s server' },
  { path: '/tokens/{mint}/info', purpose: 'Mint/freeze, GT score', cache: '180s server' },
  { path: '/tokens/{mint}/top_holders', purpose: 'Top-10 concentration', cache: '180s server' },
  { path: '/pools/{addr}/ohlcv/hour', purpose: '24h hourly candles', cache: '180s server' },
];

export function MethodologySection({ snapshot }: Props) {
  return (
    <section id="methodology" className="lt-glass-panel rounded-[20px] border border-[#223149] p-5 sm:p-6">
      <div className="border-b border-[#223149] pb-4">
        <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
          <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
            05B
          </span>
          <span className="text-[#94A3B8]">METHODOLOGY, SURVIVORSHIP BIAS &amp; API AUDIT</span>
        </div>
        <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#F4F7FB] sm:text-2xl">
          How survival is measured — and where on-chain indexing introduces bias
        </h2>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Locked Definitions */}
        <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#00C896]">
            1. Locked Survival Definitions
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
            <li>
              <strong className="text-[#F4F7FB]">Still Liquid:</strong>{' '}
              <code className="font-mono-num text-[#F4F7FB]">reserve_in_usd &gt;= $1,000</code>
            </li>
            <li>
              <strong className="text-[#F4F7FB]">Still Traded:</strong>{' '}
              <code className="font-mono-num text-[#F4F7FB]">volume_usd.h24 &gt; $0</code>
            </li>
            <li>
              <strong className="text-[#00C896]">Survived (Primary):</strong> Both Still Liquid AND Still Traded.
            </li>
            <li>
              <strong className="text-[#FFB224]">Zombie Curve:</strong>{' '}
              <code className="font-mono-num text-[#FFB224]">reserve &gt;= $1,000</code> with{' '}
              <code className="font-mono-num text-[#F6465D]">24h volume = $0</code>.
            </li>
            <li>
              <strong className="text-[#F4F7FB]">Active Flow (Sensitivity):</strong>{' '}
              <code className="font-mono-num text-[#F4F7FB]">reserve &gt;= $1,000</code> AND{' '}
              <code className="font-mono-num text-[#F4F7FB]">24h volume &gt;= $100</code>.
            </li>
          </ul>
        </div>

        {/* Card 2: Bias & Non-Census Honesty */}
        <div className="lt-inner-card rounded-[14px] border border-[#223149] border-l-2 border-l-[#FFD21F] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#FFD21F]">
            2. Survivorship Bias &amp; Window Compression
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
            <li>
              <strong className="text-[#F4F7FB]">Not a full census:</strong> Every figure reflects an observed sample of{' '}
              <span className="font-mono-num text-[#F4F7FB]">n={snapshot.totalSampled}</span> CoinGecko-indexed Solana
              pools ({snapshot.pagesPerCohort * 20}/cohort), not all launchpad mints ever deployed.
            </li>
            <li>
              <strong className="text-[#F4F7FB]">Why 30d can exceed 7d:</strong> Abandoned Pump.fun curves prune out of
              active DEX indexes over time while migrated AMMs (PumpSwap, Raydium, Meteora) remain listed.
            </li>
            <li>
              <strong className="text-[#F4F7FB]">Window compression:</strong>{' '}
              <code className="font-mono-num text-[#F4F7FB]">sort=pool_created_at_desc</code> fills 100 recent pools in
              minutes for 0–1d vs hours for 14d/30d.
            </li>
          </ul>
        </div>

        {/* Card 3: CoinGecko Endpoints Audit Table & Disclaimer */}
        <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
              3. CoinGecko Endpoint Audit
            </span>
            <span className="rounded-full border border-[#00C896]/35 bg-[#00C896]/10 px-2 py-0.5 font-mono-num text-[9px] font-semibold text-[#00C896]">
              SERVER-ONLY PROXY
            </span>
          </div>

          <div className="mt-3 overflow-hidden rounded-[10px] border border-[#223149] bg-[#070B12]">
            <table className="w-full border-collapse text-left font-mono-num text-[10px]">
              <thead>
                <tr className="border-b border-[#223149] text-[#94A3B8]">
                  <th className="px-2 py-1.5 font-medium">Endpoint</th>
                  <th className="px-2 py-1.5 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#223149] text-[#CBD5E1]">
                {ENDPOINTS.map((ep) => (
                  <tr key={ep.path}>
                    <td className="px-2 py-1.5 text-[#F4F7FB]">{ep.path}</td>
                    <td className="px-2 py-1.5 text-[#94A3B8]">{ep.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-[#94A3B8]">
            Zod-validated, throttled (max 6 concurrent), 180s server TTL cache, sanitized errors. Zero API keys touch
            client bundles.
          </p>
          <p className="mt-2.5 rounded-[10px] border border-[#FFD21F]/35 bg-[#FFD21F]/[0.07] px-2.5 py-1.5 text-[11px] font-medium text-[#FFD21F]">
            {SCORE_DISCLAIMER}
          </p>
        </div>
      </div>
    </section>
  );
}
