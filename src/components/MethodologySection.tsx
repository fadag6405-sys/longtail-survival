'use client';

import type { CohortSummary, DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
}

export function MethodologySection({ snapshot }: Props) {
  const c0: CohortSummary | undefined = snapshot.cohorts.find((c) => c.id === '0-1d');
  const c7: CohortSummary | undefined = snapshot.cohorts.find((c) => c.id === '7d');
  const c30: CohortSummary | undefined = snapshot.cohorts.find((c) => c.id === '30d');

  return (
    <section className="rounded-lg border border-[#252c37] bg-[#12161c] p-5 sm:p-6">
      <div className="border-b border-[#252c37] pb-4">
        <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#e86a42]">
          Transparency &amp; Methodological Audit
        </p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#ece8df]">
          Locked Survival Definition, Calibration &amp; Survivorship Bias
        </h2>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <div className="rounded border border-[#252c37] bg-[#0e1217] p-4">
          <h3 className="text-sm font-semibold text-[#ece8df]">1. Locked Survival Criteria</h3>
          <p className="mt-2 text-xs leading-relaxed text-[#98a2b3]">
            A Solana pool is marked <span className="font-semibold text-[#2dc98a]">Survived</span> iff it satisfies both conditions simultaneously:
          </p>
          <ul className="mt-2.5 space-y-1.5 font-mono-num text-xs text-[#ece8df]">
            <li>• Still Liquid: reserve_in_usd &gt;= $1,000</li>
            <li>• Still Traded: volume_usd.h24 &gt; $0</li>
            <li>• Active Sensitivity: &gt;= $1,000 &amp; &gt;= $100 vol</li>
          </ul>
          <p className="mt-2.5 text-xs leading-relaxed text-[#98a2b3]">
            Why lock BOTH? In live Pump.fun cohorts, abandoned bonding curves continue reporting ~$1.2k–$1.5k virtual reserves even at $0 daily volume ({c7?.zombieLiquidPct ?? 0}% zombie curves at 7d).
          </p>
        </div>

        <div className="rounded border border-[#252c37] bg-[#0e1217] p-4">
          <h3 className="text-sm font-semibold text-[#ece8df]">2. Survivorship &amp; Indexer Bias</h3>
          <p className="mt-2 text-xs leading-relaxed text-[#98a2b3]">
            Why can the 30d cohort ({c30?.survivedPct ?? 0}%) appear higher than 7d ({c7?.survivedPct ?? 0}%)? Tokens do not resurrect on day 30. Two indexer mechanics shift the sample:
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#98a2b3]">
            <li>
              <span className="font-medium text-[#ece8df]">DEX Mix Shift:</span> Pump.fun drops from{' '}
              <span className="font-mono-num text-[#ece8df]">
                {c0?.dexBreakdown.find((d) => d.dexId === 'pump-fun')?.pct ?? 0}%
              </span>{' '}
              (0–1d) to{' '}
              <span className="font-mono-num text-[#ece8df]">
                {c30?.dexBreakdown.find((d) => d.dexId === 'pump-fun')?.pct ?? 0}%
              </span>{' '}
              (30d) as migrated PumpSwap/Raydium/Meteora pools persist.
            </li>
            <li>
              <span className="font-medium text-[#ece8df]">Sampling Span Compression:</span> Under <code className="text-[#ece8df]">sort=pool_created_at_desc</code>, high launch velocity packs n={c0?.n ?? 100} into ~{c0?.sampleSpanMinutes ?? 0}m for 0–1d vs ~{c30?.sampleSpanMinutes ?? 0}m for 30d.
            </li>
          </ul>
        </div>

        <div className="rounded border border-[#252c37] bg-[#0e1217] p-4">
          <h3 className="text-sm font-semibold text-[#ece8df]">3. Scope Guardrail &amp; Attribution</h3>
          <p className="mt-2 text-xs leading-relaxed text-[#98a2b3]">
            This is an <span className="font-medium text-[#ece8df]">empirical DEX pool snapshot</span> (n={snapshot.totalSampled} pools across 4 CoinGecko Onchain Megafilter windows), <span className="font-medium text-[#e86a42]">NOT a total launchpad census</span> of every transaction or deleted token on Solana.
          </p>
          <div className="mt-3 space-y-1 border-t border-[#252c37] pt-3 font-mono-num text-[11px] text-[#98a2b3]">
            <div>Endpoint: /onchain/pools/megafilter</div>
            <div>Network: solana (all DEXes, no honeypot exclusion)</div>
            <div>Snapshot UTC: {snapshot.fetchedAt}</div>
          </div>
          <p className="mt-3 text-xs font-medium text-[#ece8df]">
            Data powered by{' '}
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noreferrer"
              className="text-[#e86a42] underline decoration-[#e86a42]/40 underline-offset-2 hover:decoration-[#e86a42]"
            >
              CoinGecko
            </a>{' '}
            Analyst API.
          </p>
        </div>
      </div>
    </section>
  );
}
