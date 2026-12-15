'use client';

import { SCORE_DISCLAIMER } from '@/lib/survival';
import type { DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
}

export function MethodologySection({ snapshot }: Props) {
  return (
    <section id="methodology" className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6">
      <div className="border-b border-[#232B36] pb-4">
        <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
          <span className="rounded bg-[#1B2330] px-1.5 py-0.5 font-semibold text-[#FACC15]">05B</span>
          <span className="text-[#7E8B9E]">METHODOLOGY, SURVIVORSHIP BIAS &amp; ATTRIBUTION</span>
        </div>
        <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#F3F6FA] sm:text-2xl">
          How survival is measured — and where on-chain indexing introduces bias
        </h2>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Locked Definitions */}
        <div className="rounded-md border border-[#232B36] bg-[#11161D] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#00C896]">
            1. Locked Survival Definitions
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#C4CDD8]">
            <li>
              <strong className="text-[#F3F6FA]">Still Liquid:</strong>{' '}
              <code className="font-mono-num text-[#F3F6FA]">reserve_in_usd &gt;= $1,000</code>
            </li>
            <li>
              <strong className="text-[#F3F6FA]">Still Traded:</strong>{' '}
              <code className="font-mono-num text-[#F3F6FA]">volume_usd.h24 &gt; $0</code>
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
              <strong className="text-[#F3F6FA]">Active Flow (Sensitivity):</strong>{' '}
              <code className="font-mono-num text-[#F3F6FA]">reserve &gt;= $1,000</code> AND{' '}
              <code className="font-mono-num text-[#F3F6FA]">24h volume &gt;= $100</code>.
            </li>
          </ul>
        </div>

        {/* Card 2: Bias & Non-Census Honesty */}
        <div className="rounded-md border border-[#232B36] border-l-2 border-l-[#FACC15] bg-[#11161D] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#FACC15]">
            2. Survivorship Bias &amp; Window Compression
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#C4CDD8]">
            <li>
              <strong className="text-[#F3F6FA]">Not a full census:</strong> Every figure reflects an observed sample of{' '}
              <span className="font-mono-num text-[#F3F6FA]">n={snapshot.totalSampled}</span> CoinGecko-indexed Solana
              pools ({snapshot.pagesPerCohort * 20}/cohort), not all launchpad mints ever deployed.
            </li>
            <li>
              <strong className="text-[#F3F6FA]">Why 30d can exceed 7d:</strong> Abandoned Pump.fun curves prune out of
              active DEX indexes over time while migrated AMMs (PumpSwap, Raydium, Meteora) remain listed.
            </li>
            <li>
              <strong className="text-[#F3F6FA]">Window compression:</strong>{' '}
              <code className="font-mono-num text-[#F3F6FA]">sort=pool_created_at_desc</code> fills 100 recent pools in
              minutes for 0–1d vs hours for 14d/30d.
            </li>
          </ul>
        </div>

        {/* Card 3: CoinGecko Endpoints & Disclaimer */}
        <div className="rounded-md border border-[#232B36] bg-[#11161D] p-4">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#C4CDD8]">
            3. CoinGecko Onchain Endpoints &amp; Disclaimer
          </div>
          <ul className="mt-3 space-y-1.5 font-mono-num text-[11px] text-[#C4CDD8]">
            <li>• GET /onchain/pools/megafilter (4 disjoint age windows)</li>
            <li>• GET /onchain/networks/solana/pools/&#123;addr&#125;</li>
            <li>• GET /onchain/networks/solana/tokens/&#123;mint&#125;/info</li>
            <li>• GET /onchain/networks/solana/tokens/&#123;mint&#125;/top_holders</li>
            <li>• GET /onchain/networks/solana/pools/&#123;addr&#125;/ohlcv/hour</li>
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-[#7E8B9E]">
            All requests run server-side through Next.js API routes with 6-request concurrency throttling and 180s
            caching. Zero API keys touch client bundles.
          </p>
          <p className="mt-2.5 rounded border border-[#FACC15]/30 bg-[#FACC15]/[0.07] px-2.5 py-1.5 text-[11px] font-medium text-[#FACC15]">
            {SCORE_DISCLAIMER}
          </p>
        </div>
      </div>
    </section>
  );
}
