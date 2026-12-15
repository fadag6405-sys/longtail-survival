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
    <section id="methodology" className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6">
      <div className="border-b border-[#232B36] pb-4">
        <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
          <span className="rounded bg-[#1B2430] px-1.5 py-0.5 font-semibold text-[#FACC15]">05B</span>
          <span className="text-[#94A3B8]">METHODOLOGY, SURVIVORSHIP BIAS &amp; API AUDIT</span>
        </div>
        <h2 className="font-display mt-1.5 text-xl font-bold tracking-tight text-[#F8FAFC] sm:text-2xl">
          How survival is measured — and where on-chain indexing introduces bias
        </h2>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Locked Definitions */}
        <div className="rounded-md border border-[#232B36] bg-[#11161D] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#00C896]">
            1. Locked Survival Definitions
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
            <li>
              <strong className="text-[#F8FAFC]">Still Liquid:</strong>{' '}
              <code className="font-mono-num text-[#F8FAFC]">reserve_in_usd &gt;= $1,000</code>
            </li>
            <li>
              <strong className="text-[#F8FAFC]">Still Traded:</strong>{' '}
              <code className="font-mono-num text-[#F8FAFC]">volume_usd.h24 &gt; $0</code>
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
              <strong className="text-[#F8FAFC]">Active Flow (Sensitivity):</strong>{' '}
              <code className="font-mono-num text-[#F8FAFC]">reserve &gt;= $1,000</code> AND{' '}
              <code className="font-mono-num text-[#F8FAFC]">24h volume &gt;= $100</code>.
            </li>
          </ul>
        </div>

        {/* Card 2: Bias & Non-Census Honesty */}
        <div className="rounded-md border border-[#232B36] border-l-2 border-l-[#FACC15] bg-[#11161D] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#FACC15]">
            2. Survivorship Bias &amp; Window Compression
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
            <li>
              <strong className="text-[#F8FAFC]">Not a full census:</strong> Every figure reflects an observed sample of{' '}
              <span className="font-mono-num text-[#F8FAFC]">n={snapshot.totalSampled}</span> CoinGecko-indexed Solana
              pools ({snapshot.pagesPerCohort * 20}/cohort), not all launchpad mints ever deployed.
            </li>
            <li>
              <strong className="text-[#F8FAFC]">Why 30d can exceed 7d:</strong> Abandoned Pump.fun curves prune out of
              active DEX indexes over time while migrated AMMs (PumpSwap, Raydium, Meteora) remain listed.
            </li>
            <li>
              <strong className="text-[#F8FAFC]">Window compression:</strong>{' '}
              <code className="font-mono-num text-[#F8FAFC]">sort=pool_created_at_desc</code> fills 100 recent pools in
              minutes for 0–1d vs hours for 14d/30d.
            </li>
          </ul>
        </div>

        {/* Card 3: CoinGecko Endpoints Audit Table & Disclaimer */}
        <div className="rounded-md border border-[#232B36] bg-[#11161D] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
              3. CoinGecko Endpoint Audit
            </span>
            <span className="rounded border border-[#00C896]/35 bg-[#00C896]/10 px-1.5 py-0.5 font-mono-num text-[9px] font-semibold text-[#00C896]">
              SERVER-ONLY PROXY
            </span>
          </div>

          <div className="mt-3 overflow-hidden rounded border border-[#232B36] bg-[#0A0E14]">
            <table className="w-full border-collapse text-left font-mono-num text-[10px]">
              <thead>
                <tr className="border-b border-[#232B36] text-[#94A3B8]">
                  <th className="px-2 py-1.5 font-medium">Endpoint</th>
                  <th className="px-2 py-1.5 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B36] text-[#CBD5E1]">
                {ENDPOINTS.map((ep) => (
                  <tr key={ep.path}>
                    <td className="px-2 py-1.5 text-[#F8FAFC]">{ep.path}</td>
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
          <p className="mt-2.5 rounded border border-[#FACC15]/30 bg-[#FACC15]/[0.07] px-2.5 py-1.5 text-[11px] font-medium text-[#FACC15]">
            {SCORE_DISCLAIMER}
          </p>
        </div>
      </div>
    </section>
  );
}
