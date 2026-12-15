'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, RotateCcw, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { CohortId, FeaturedComparison, PoolRecord, SurvivalStatus } from '@/lib/types';

interface Props {
  pools: PoolRecord[];
  featured: FeaturedComparison;
  selectedCohort: CohortId | 'all';
  onSelectCohort: (cohort: CohortId | 'all') => void;
  selectedPool: PoolRecord | null;
  onSelectPool: (pool: PoolRecord) => void;
}

type SortKey = 'volume_desc' | 'reserve_desc' | 'volume_asc' | 'newest';

function fmtUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}k`;
  if (v >= 1) return `$${v.toFixed(0)}`;
  if (v > 0) return `$${v.toFixed(2)}`;
  return '$0';
}

function statusBadge(status: SurvivalStatus): { label: string; cls: string } {
  if (status === 'survived') {
    return { label: 'Survived', cls: 'border-[#00C896]/40 bg-[#00C896]/12 text-[#00C896]' };
  }
  if (status === 'zombie_liquid') {
    return { label: 'Zombie Curve', cls: 'border-[#FFB224]/40 bg-[#FFB224]/12 text-[#FFB224]' };
  }
  if (status === 'micro_traded') {
    return { label: 'Micro-traded', cls: 'border-[#F6465D]/40 bg-[#F6465D]/10 text-[#F6465D]' };
  }
  return { label: 'Dead', cls: 'border-[#F6465D]/40 bg-[#F6465D]/15 text-[#F6465D]' };
}

export function PoolExplorer({
  pools,
  featured,
  selectedCohort,
  onSelectCohort,
  selectedPool,
  onSelectPool,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<SurvivalStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('volume_desc');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(25);

  const featuredSurvivor = useMemo(
    () => (featured.survivorAddress ? pools.find((p) => p.address === featured.survivorAddress) ?? null : null),
    [pools, featured.survivorAddress],
  );

  const featuredZombie = useMemo(
    () => (featured.zombieAddress ? pools.find((p) => p.address === featured.zombieAddress) ?? null : null),
    [pools, featured.zombieAddress],
  );

  const hasActiveFilters = selectedCohort !== 'all' || statusFilter !== 'all' || query.trim().length > 0;

  function resetFilters() {
    onSelectCohort('all');
    setStatusFilter('all');
    setQuery('');
    setLimit(25);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = pools.filter((p) => {
      if (selectedCohort !== 'all' && p.cohortId !== selectedCohort) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.baseSymbol} ${p.baseName} ${p.name} ${p.dexName} ${p.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'volume_desc') return b.volume24hUsd - a.volume24hUsd || b.reserveUsd - a.reserveUsd;
      if (sortBy === 'reserve_desc') return b.reserveUsd - a.reserveUsd || b.volume24hUsd - a.volume24hUsd;
      if (sortBy === 'volume_asc') return a.volume24hUsd - b.volume24hUsd || b.reserveUsd - a.reserveUsd;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [pools, selectedCohort, statusFilter, query, sortBy]);

  const visible = filtered.slice(0, limit);

  return (
    <section id="explorer" className="lt-glass-panel rounded-[20px] border border-[#223149] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#223149] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
            <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
              04
            </span>
            <span className="text-[#94A3B8]">FIGURE 04 · POOL EXPLORER · LIVE ON-CHAIN DRILL-DOWN</span>
          </div>
          <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#F4F7FB] sm:text-2xl">
            Inspect any pool&apos;s top holders, mint/freeze flags, and hourly OHLCV
          </h2>
        </div>
        <div className="font-mono-num text-xs text-[#94A3B8]">
          Showing <span className="text-[#F4F7FB]">{visible.length}</span> of{' '}
          <span className="text-[#F4F7FB]">{filtered.length}</span> matching pools
        </div>
      </div>

      {/* 1-Click Proof Comparison: Featured Survivor vs 7d Zombie Curve */}
      {(featuredSurvivor || featuredZombie) && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {featuredSurvivor && (
            <button
              type="button"
              onClick={() => onSelectPool(featuredSurvivor)}
              className={`group flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border p-4 text-left transition ${
                selectedPool?.address === featuredSurvivor.address
                  ? 'border-[#00C896] bg-[#00C896]/15'
                  : 'border-[#00C896]/40 bg-[#00C896]/[0.07] hover:border-[#00C896] hover:bg-[#00C896]/12'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#00C896]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  PROOF A · ACTIVE SURVIVOR ({featuredSurvivor.cohortId})
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#F4F7FB]">
                  {featuredSurvivor.baseSymbol} / {featuredSurvivor.quoteSymbol}{' '}
                  <span className="font-normal text-[#94A3B8]">on {featuredSurvivor.dexName}</span>
                </div>
                <div className="mt-1 font-mono-num text-xs text-[#CBD5E1]">
                  Reserve <span className="text-[#F4F7FB]">{fmtUsd(featuredSurvivor.reserveUsd)}</span> · 24h Vol{' '}
                  <span className="font-semibold text-[#00C896]">{fmtUsd(featuredSurvivor.volume24hUsd)}</span>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#00C896]/45 bg-[#0E1622] px-3 py-1 font-mono-num text-[11px] font-semibold text-[#00C896] transition group-hover:bg-[#00C896] group-hover:text-[#070B12]">
                Inspect <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}

          {featuredZombie && (
            <button
              type="button"
              onClick={() => onSelectPool(featuredZombie)}
              className={`group flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border p-4 text-left transition ${
                selectedPool?.address === featuredZombie.address
                  ? 'border-[#FFB224] bg-[#FFB224]/15'
                  : 'border-[#FFB224]/40 bg-[#FFB224]/[0.07] hover:border-[#FFB224] hover:bg-[#FFB224]/12'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#FFB224]">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  PROOF B · 7D ZOMBIE CURVE ({featuredZombie.cohortId})
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#F4F7FB]">
                  {featuredZombie.baseSymbol} / {featuredZombie.quoteSymbol}{' '}
                  <span className="font-normal text-[#94A3B8]">on {featuredZombie.dexName}</span>
                </div>
                <div className="mt-1 font-mono-num text-xs text-[#CBD5E1]">
                  Reserve <span className="font-semibold text-[#FFB224]">{fmtUsd(featuredZombie.reserveUsd)}</span> ·
                  24h Vol <span className="font-semibold text-[#F6465D]">{fmtUsd(featuredZombie.volume24hUsd)}</span>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FFB224]/45 bg-[#0E1622] px-3 py-1 font-mono-num text-[11px] font-semibold text-[#FFB224] transition group-hover:bg-[#FFB224] group-hover:text-[#070B12]">
                Inspect <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}
        </div>
      )}

      {/* Filter Controls */}
      <div className="mt-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ticker, DEX, or address..."
              aria-label="Filter pools"
              className="w-full rounded-full border border-[#223149] bg-[#0E1622] py-1.5 pr-3 pl-8 text-xs text-[#F4F7FB] placeholder-[#94A3B8] focus:border-[#00C896] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by cohort"
            value={selectedCohort}
            onChange={(e) => onSelectCohort(e.target.value as CohortId | 'all')}
            className="rounded-full border border-[#223149] bg-[#0E1622] px-3 py-1.5 font-mono-num text-xs text-[#F4F7FB] focus:border-[#00C896] focus:outline-none"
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
            onChange={(e) => setStatusFilter(e.target.value as SurvivalStatus | 'all')}
            className="rounded-full border border-[#223149] bg-[#0E1622] px-3 py-1.5 font-mono-num text-xs text-[#F4F7FB] focus:border-[#00C896] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="survived">Survived</option>
            <option value="zombie_liquid">Zombie Curve</option>
            <option value="micro_traded">Micro-traded</option>
            <option value="dead">Dead</option>
          </select>

          <select
            aria-label="Sort pools"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-full border border-[#223149] bg-[#0E1622] px-3 py-1.5 font-mono-num text-xs text-[#F4F7FB] focus:border-[#00C896] focus:outline-none"
          >
            <option value="volume_desc">Sort: 24h Volume High</option>
            <option value="reserve_desc">Sort: Reserve High</option>
            <option value="volume_asc">Sort: 24h Volume Low ($0 first)</option>
            <option value="newest">Sort: Newest Created</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#2E4261] bg-[#131E2E] px-3 py-1.5 font-mono-num text-xs text-[#CBD5E1] transition hover:border-[#00C896] hover:text-[#F4F7FB]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Desktop Explorer Table */}
      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#223149] font-mono-num text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <th className="py-2.5 pr-4 font-medium">Token / Pair</th>
              <th className="px-3 py-2.5 font-medium">Cohort</th>
              <th className="px-3 py-2.5 font-medium">Venue</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 text-right font-medium">Reserve USD</th>
              <th className="px-3 py-2.5 text-right font-medium">24h Volume</th>
              <th className="px-3 py-2.5 text-right font-medium">24h Tx</th>
              <th className="py-2.5 pl-3 text-right font-medium">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#223149]">
            {visible.map((pool) => {
              const badge = statusBadge(pool.status);
              const isSelected = selectedPool?.address === pool.address;
              return (
                <tr
                  key={pool.id}
                  onClick={() => onSelectPool(pool)}
                  className={`cursor-pointer transition ${
                    isSelected ? 'bg-[#00C896]/12' : 'hover:bg-[#131E2E]/85'
                  }`}
                >
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-[#F4F7FB]">
                      {pool.baseSymbol} <span className="font-normal text-[#94A3B8]">/ {pool.quoteSymbol}</span>
                    </div>
                    <div className="max-w-[220px] truncate text-[11px] text-[#94A3B8]">{pool.baseName}</div>
                  </td>
                  <td className="px-3 py-3 font-mono-num text-[#CBD5E1]">{pool.cohortId}</td>
                  <td className="px-3 py-3 text-[#CBD5E1]">{pool.dexName}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 font-mono-num text-[10px] font-semibold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num text-[#F4F7FB]">{fmtUsd(pool.reserveUsd)}</td>
                  <td
                    className={`px-3 py-3 text-right font-mono-num font-semibold ${
                      pool.volume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'
                    }`}
                  >
                    {fmtUsd(pool.volume24hUsd)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num text-[#CBD5E1]">
                    {pool.tx24h.toLocaleString('en-US')}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#223149] bg-[#0E1622] px-2.5 py-1 font-mono-num text-[10px] text-[#CBD5E1] hover:border-[#00C896] hover:text-[#00C896]">
                      Drill-down <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center">
                  <p className="text-xs text-[#94A3B8]">No pools match the current filter combination.</p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2E4261] bg-[#0E1622] px-3 py-1.5 font-mono-num text-xs font-medium text-[#F4F7FB] transition hover:border-[#00C896] hover:text-[#00C896]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Filters
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile 390px Card Stack */}
      <div className="mt-4 space-y-2.5 md:hidden">
        {visible.length === 0 ? (
          <div className="lt-inner-card rounded-[14px] border border-[#223149] p-6 text-center">
            <p className="text-xs text-[#94A3B8]">No pools match the current filter combination.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2E4261] bg-[#131E2E] px-3 py-1.5 font-mono-num text-xs text-[#F4F7FB]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          visible.slice(0, 15).map((pool) => {
            const badge = statusBadge(pool.status);
            return (
              <button
                key={pool.id}
                type="button"
                onClick={() => onSelectPool(pool)}
                className="lt-inner-card block w-full rounded-[14px] border border-[#223149] p-3 text-left transition hover:border-[#2E4261]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#F4F7FB]">
                      {pool.baseSymbol} <span className="font-normal text-[#94A3B8]">/ {pool.quoteSymbol}</span>
                    </div>
                    <div className="mt-0.5 font-mono-num text-[11px] text-[#94A3B8]">
                      {pool.cohortId} · {pool.dexName}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-semibold ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-[#223149] pt-2 font-mono-num text-xs">
                  <span className="text-[#CBD5E1]">
                    Liq: <strong className="text-[#F4F7FB]">{fmtUsd(pool.reserveUsd)}</strong>
                  </span>
                  <span className={pool.volume24hUsd > 0 ? 'font-semibold text-[#00C896]' : 'font-semibold text-[#F6465D]'}>
                    Vol: {fmtUsd(pool.volume24hUsd)}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {filtered.length > limit && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit((prev) => prev + 25)}
            className="cursor-pointer rounded-full border border-[#2E4261] bg-[#0E1622] px-4 py-1.5 font-mono-num text-xs text-[#CBD5E1] transition hover:border-[#00C896] hover:text-[#F4F7FB]"
          >
            Load 25 more ({filtered.length - limit} remaining)
          </button>
        </div>
      )}
    </section>
  );
}
