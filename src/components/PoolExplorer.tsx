'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { CohortId, PoolRecord, SurvivalStatus } from '@/lib/types';

interface Props {
  pools: PoolRecord[];
  selectedCohort: CohortId | 'all';
  onSelectCohort: (id: CohortId | 'all') => void;
  selectedPool: PoolRecord | null;
  onSelectPool: (pool: PoolRecord) => void;
}

type SortField = 'createdAt' | 'reserveUsd' | 'volume24hUsd' | 'tx24h';

const PAGE_SIZE = 15;

function statusBadge(status: SurvivalStatus) {
  switch (status) {
    case 'survived':
      return <span className="rounded bg-[#2dc98a]/15 px-2 py-0.5 font-mono-num text-[11px] font-medium text-[#2dc98a]">Survived</span>;
    case 'zombie_liquid':
      return <span className="rounded bg-[#e3b341]/15 px-2 py-0.5 font-mono-num text-[11px] font-medium text-[#e3b341]">Zombie Curve</span>;
    case 'micro_traded':
      return <span className="rounded bg-[#e86a42]/15 px-2 py-0.5 font-mono-num text-[11px] font-medium text-[#e86a42]">Micro Traded</span>;
    case 'dead':
      return <span className="rounded bg-[#e05d6f]/15 px-2 py-0.5 font-mono-num text-[11px] font-medium text-[#e05d6f]">Dead</span>;
  }
}

function fmtUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(2)}k`;
  return `$${v.toFixed(2)}`;
}

export function PoolExplorer({ pools, selectedCohort, onSelectCohort, selectedPool, onSelectPool }: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SurvivalStatus | 'all'>('all');
  const [dexFilter, setDexFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortField>('createdAt');
  const [page, setPage] = useState(1);

  const dexOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pools) {
      counts.set(p.dexId, (counts.get(p.dexId) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [pools]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pools
      .filter((p) => {
        if (selectedCohort !== 'all' && p.cohortId !== selectedCohort) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (dexFilter !== 'all' && p.dexId !== dexFilter) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.baseSymbol.toLowerCase().includes(q) && !p.address.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'reserveUsd') return b.reserveUsd - a.reserveUsd;
        if (sortBy === 'volume24hUsd') return b.volume24hUsd - a.volume24hUsd;
        if (sortBy === 'tx24h') return b.tx24h - a.tx24h;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [pools, selectedCohort, statusFilter, dexFilter, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="rounded-lg border border-[#252c37] bg-[#12161c] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#252c37] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#e86a42]">
            Token &amp; Pool Explorer
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#ece8df]">
            Sampled Pool Drill-Down ({filtered.length} matching)
          </h2>
          <p className="mt-0.5 text-xs text-[#98a2b3]">
            Select any pool row to inspect token mint, buys/sells split, reserve, and 24h hourly flow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#98a2b3]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ticker or pool..."
              className="w-48 rounded border border-[#252c37] bg-[#0e1217] py-1.5 pl-8 pr-2.5 text-xs text-[#ece8df] placeholder-[#6f7a8c] focus:border-[#e86a42] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by cohort"
            value={selectedCohort}
            onChange={(e) => {
              onSelectCohort(e.target.value as CohortId | 'all');
              setPage(1);
            }}
            className="rounded border border-[#252c37] bg-[#0e1217] px-2.5 py-1.5 text-xs text-[#ece8df] focus:border-[#e86a42] focus:outline-none"
          >
            <option value="all">All Cohorts</option>
            <option value="0-1d">0–1d</option>
            <option value="7d">7d</option>
            <option value="14d">14d</option>
            <option value="30d">30d</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as SurvivalStatus | 'all');
              setPage(1);
            }}
            className="rounded border border-[#252c37] bg-[#0e1217] px-2.5 py-1.5 text-xs text-[#ece8df] focus:border-[#e86a42] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="survived">Survived (&gt;=$1k &amp; Vol&gt;$0)</option>
            <option value="zombie_liquid">Zombie Curve (&gt;=$1k, $0 Vol)</option>
            <option value="micro_traded">Micro Traded (&lt;$1k, Vol&gt;$0)</option>
            <option value="dead">Dead (&lt;$1k &amp; $0 Vol)</option>
          </select>

          <select
            aria-label="Filter by DEX"
            value={dexFilter}
            onChange={(e) => {
              setDexFilter(e.target.value);
              setPage(1);
            }}
            className="rounded border border-[#252c37] bg-[#0e1217] px-2.5 py-1.5 text-xs text-[#ece8df] focus:border-[#e86a42] focus:outline-none"
          >
            <option value="all">All DEXes</option>
            {dexOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort pools"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="rounded border border-[#252c37] bg-[#0e1217] px-2.5 py-1.5 text-xs text-[#ece8df] focus:border-[#e86a42] focus:outline-none"
          >
            <option value="createdAt">Newest Created</option>
            <option value="volume24hUsd">Highest 24h Vol</option>
            <option value="reserveUsd">Highest Reserve</option>
            <option value="tx24h">Most 24h Txns</option>
          </select>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#252c37] text-[11px] uppercase tracking-wider text-[#98a2b3]">
              <th className="py-2.5 pr-3 font-medium">Pool / Token</th>
              <th className="py-2.5 px-2.5 font-medium">Cohort</th>
              <th className="py-2.5 px-2.5 font-medium">DEX</th>
              <th className="py-2.5 px-2.5 font-medium">Reserve USD</th>
              <th className="py-2.5 px-2.5 font-medium">24h Volume</th>
              <th className="py-2.5 px-2.5 font-medium">24h Txns (B/S)</th>
              <th className="py-2.5 px-2.5 font-medium">24h %</th>
              <th className="py-2.5 pl-2.5 font-medium">Classification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e242e]">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-[#98a2b3]">
                  No pools match the current filters.
                </td>
              </tr>
            ) : (
              visible.map((p) => {
                const isSelected = selectedPool?.address === p.address;
                return (
                  <tr
                    key={`${p.cohortId}-${p.address}`}
                    onClick={() => onSelectPool(p)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-[#e86a42]/12' : 'hover:bg-[#171c24]'
                    }`}
                  >
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-[#ece8df]">{p.name}</div>
                      <div className="font-mono-num text-[11px] text-[#98a2b3]">
                        {p.address.slice(0, 6)}...{p.address.slice(-4)}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-num text-[#ece8df]">{p.cohortId}</td>
                    <td className="py-2.5 px-2.5 font-mono-num text-[#98a2b3]">{p.dexId}</td>
                    <td className="py-2.5 px-2.5 font-mono-num text-[#ece8df]">{fmtUsd(p.reserveUsd)}</td>
                    <td className="py-2.5 px-2.5 font-mono-num text-[#ece8df]">{fmtUsd(p.volume24hUsd)}</td>
                    <td className="py-2.5 px-2.5 font-mono-num text-[#98a2b3]">
                      <span className="text-[#ece8df]">{p.tx24h}</span> ({p.buys24h}/{p.sells24h})
                    </td>
                    <td
                      className={`py-2.5 px-2.5 font-mono-num ${
                        (p.priceChangeH24 ?? 0) > 0
                          ? 'text-[#2dc98a]'
                          : (p.priceChangeH24 ?? 0) < 0
                            ? 'text-[#e05d6f]'
                            : 'text-[#98a2b3]'
                      }`}
                    >
                      {p.priceChangeH24 === null ? '—' : `${p.priceChangeH24 > 0 ? '+' : ''}${p.priceChangeH24.toFixed(1)}%`}
                    </td>
                    <td className="py-2.5 pl-2.5">{statusBadge(p.status)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#252c37] pt-3 text-xs text-[#98a2b3]">
        <span className="font-mono-num">
          Page {currentPage} of {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#252c37] bg-[#0e1217] px-2.5 py-1 text-xs text-[#ece8df] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#252c37] bg-[#0e1217] px-2.5 py-1 text-xs text-[#ece8df] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
