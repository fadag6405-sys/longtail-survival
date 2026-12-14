'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CohortTable } from './CohortTable';
import { MethodologySection } from './MethodologySection';
import { PoolDrilldownDrawer } from './PoolDrilldownDrawer';
import { PoolExplorer } from './PoolExplorer';
import { SurvivalFunnel } from './SurvivalFunnel';
import { XThreadPanel } from './XThreadPanel';
import type { CohortId, DashboardSnapshot, PoolRecord } from '@/lib/types';

interface Props {
  initialSnapshot: DashboardSnapshot;
}

export function DashboardClient({ initialSnapshot }: Props) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [selectedCohort, setSelectedCohort] = useState<CohortId | 'all'>('all');
  const [selectedPool, setSelectedPool] = useState<PoolRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function reloadSnapshot(pages: number, forceRefresh: boolean) {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cohorts?pages=${pages}&refresh=${forceRefresh ? '1' : '0'}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `API HTTP ${res.status}`);
      }
      const next: DashboardSnapshot = await res.json();
      setSnapshot(next);
      if (selectedPool) {
        const refreshedPool = next.pools.find((p) => p.address === selectedPool.address) ?? null;
        setSelectedPool(refreshedPool);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to refresh CoinGecko snapshot');
    } finally {
      setRefreshing(false);
    }
  }

  const c0 = snapshot.cohorts.find((c) => c.id === '0-1d');
  const c7 = snapshot.cohorts.find((c) => c.id === '7d');
  const c30 = snapshot.cohorts.find((c) => c.id === '30d');

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <header className="sticky top-0 z-30 border-b border-[#252c37] bg-[#0b0d10]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded border border-[#e86a42]/40 bg-[#e86a42]/15 font-mono-num text-xs font-bold text-[#e86a42]">
              LT
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-[#ece8df]">LongTail Survival</span>
              <span className="ml-2 hidden text-xs text-[#98a2b3] sm:inline">
                Solana DEX Pool Cohort Observatory
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#252c37] bg-[#12161c] px-2.5 py-1 font-mono-num text-[11px] text-[#98a2b3]">
              n={snapshot.totalSampled} pools · {snapshot.fetchedAt.replace('T', ' ').slice(0, 16)} UTC
            </span>

            <select
              aria-label="Sample size per cohort"
              value={snapshot.pagesPerCohort}
              disabled={refreshing}
              onChange={(e) => reloadSnapshot(Number(e.target.value), false)}
              className="rounded border border-[#252c37] bg-[#12161c] px-2.5 py-1 font-mono-num text-[11px] text-[#ece8df] focus:border-[#e86a42] focus:outline-none"
            >
              <option value={5}>100 / cohort (400)</option>
              <option value={8}>160 / cohort (640)</option>
              <option value={10}>200 / cohort (800)</option>
            </select>

            <button
              type="button"
              onClick={() => reloadSnapshot(snapshot.pagesPerCohort, true)}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#343d4b] bg-[#171c24] px-3 py-1 text-xs font-medium text-[#ece8df] transition hover:border-[#e86a42] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Syncing...' : 'Refresh Live'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && (
          <div className="rounded border border-[#e05d6f]/40 bg-[#e05d6f]/10 px-4 py-2.5 text-xs text-[#e05d6f]">
            Live sync error: {errorMsg}
          </div>
        )}

        <section className="rounded-lg border border-[#252c37] bg-[#12161c] p-5 sm:p-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#e86a42]">
                Powered by CoinGecko Onchain Megafilter · Solana Mainnet
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#ece8df] sm:text-3xl">
                Most Solana pools keep $1k in virtual reserves long after trading dies.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#98a2b3]">
                Empirical survival tracking across four pool age cohorts (0–1d, 7d, 14d, 30d). Measuring{' '}
                <span className="text-[#ece8df]">reserve &gt;= $1,000 AND 24h volume &gt; $0</span> separates actively
                traded survivors from stagnant Pump.fun bonding curves.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[490px]">
              <div className="rounded border border-[#252c37] bg-[#0e1217] p-3">
                <div className="text-[11px] text-[#98a2b3]">Sampled Pools</div>
                <div className="mt-1 font-mono-num text-xl font-bold text-[#ece8df]">{snapshot.totalSampled}</div>
                <div className="mt-0.5 text-[10px] text-[#98a2b3]">4 age cohorts</div>
              </div>
              <div className="rounded border border-[#252c37] bg-[#0e1217] p-3">
                <div className="text-[11px] text-[#98a2b3]">0–1d Survived</div>
                <div className="mt-1 font-mono-num text-xl font-bold text-[#2dc98a]">{c0?.survivedPct ?? 0}%</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[#98a2b3]">
                  {c0?.survivedCount ?? 0}/{c0?.n ?? 0} pools
                </div>
              </div>
              <div className="rounded border border-[#252c37] bg-[#0e1217] p-3">
                <div className="text-[11px] text-[#98a2b3]">7d Zombie Curves</div>
                <div className="mt-1 font-mono-num text-xl font-bold text-[#e3b341]">{c7?.zombieLiquidPct ?? 0}%</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[#98a2b3]">
                  &gt;=$1k reserve, $0 vol
                </div>
              </div>
              <div className="rounded border border-[#252c37] bg-[#0e1217] p-3">
                <div className="text-[11px] text-[#98a2b3]">30d Survived</div>
                <div className="mt-1 font-mono-num text-xl font-bold text-[#e86a42]">{c30?.survivedPct ?? 0}%</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[#98a2b3]">
                  {c30?.survivedCount ?? 0}/{c30?.n ?? 0} (biased upward)
                </div>
              </div>
            </div>
          </div>
        </section>

        <SurvivalFunnel
          snapshot={snapshot}
          selectedCohort={selectedCohort}
          onSelectCohort={setSelectedCohort}
        />

        <CohortTable
          cohorts={snapshot.cohorts}
          selectedCohort={selectedCohort}
          onSelectCohort={setSelectedCohort}
        />

        <PoolExplorer
          pools={snapshot.pools}
          selectedCohort={selectedCohort}
          onSelectCohort={setSelectedCohort}
          selectedPool={selectedPool}
          onSelectPool={setSelectedPool}
        />

        <XThreadPanel
          posts={snapshot.xThread}
          fetchedAt={snapshot.fetchedAt}
          totalSampled={snapshot.totalSampled}
        />

        <MethodologySection snapshot={snapshot} />
      </main>

      <footer className="border-t border-[#252c37] bg-[#0b0d10] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#98a2b3] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            LongTail Survival · Indexed Solana DEX pool cohort benchmark (not a full launchpad census).
          </div>
          <div>
            Powered by{' '}
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-[#ece8df] hover:text-[#e86a42]">
              CoinGecko API
            </a>{' '}
            · Updated {snapshot.fetchedAt.replace('T', ' ').slice(0, 19)} UTC
          </div>
        </div>
      </footer>

      <PoolDrilldownDrawer pool={selectedPool} onClose={() => setSelectedPool(null)} />
    </div>
  );
}
