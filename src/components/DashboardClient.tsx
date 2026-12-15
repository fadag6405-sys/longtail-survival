'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { CohortDotMatrix } from './CohortDotMatrix';
import { CohortTable } from './CohortTable';
import { LongTailMark } from './LongTailMark';
import { MethodologySection } from './MethodologySection';
import { PoolDrilldownDrawer } from './PoolDrilldownDrawer';
import { PoolExplorer } from './PoolExplorer';
import { SurvivalFunnel } from './SurvivalFunnel';
import { XThreadPanel } from './XThreadPanel';
import type { CohortId, DashboardSnapshot, PoolRecord, SurvivalStatus } from '@/lib/types';

interface Props {
  initialSnapshot: DashboardSnapshot;
}

const STATUS_ORDER: Record<SurvivalStatus, number> = {
  survived: 0,
  zombie_liquid: 1,
  micro_traded: 2,
  dead: 3,
};

function fmtCompactUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}k`;
  return `$${Math.round(v)}`;
}

function useAnimatedPct(target: number): number {
  const [val, setVal] = useState<number>(target);
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const startVal = prevRef.current === null ? 0 : prevRef.current;
    prevRef.current = target;

    if (reduced || startVal === target) {
      const id = window.requestAnimationFrame(() => setVal(target));
      return () => window.cancelAnimationFrame(id);
    }

    let rafId = 0;
    const duration = 900;
    const startTs = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (target - startVal) * eased;
      const rounded = Number.isInteger(target) ? Math.round(next) : Number(next.toFixed(1));
      setVal(t >= 1 ? target : rounded);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target]);

  return val;
}

function heroTileClass(status: SurvivalStatus, isSelected: boolean): string {
  const ring = isSelected ? ' ring-2 ring-[#FFD21F] ring-offset-1 ring-offset-[#0E1622] scale-125 z-10' : '';
  if (status === 'survived') {
    return `lt-tile-bevel bg-[#00C896] hover:bg-[#2EE3B3] hover:scale-125 hover:z-10${ring}`;
  }
  if (status === 'zombie_liquid') {
    return `lt-tile-bevel bg-[#FFB224] hover:bg-[#FFC75C] hover:scale-125 hover:z-10${ring}`;
  }
  if (status === 'micro_traded') {
    return `lt-tile-recess border border-[#F6465D]/80 bg-[#F6465D]/25 hover:bg-[#F6465D]/60 hover:scale-125 hover:z-10${ring}`;
  }
  return `lt-tile-recess bg-[#F6465D]/68 hover:bg-[#F6465D] hover:scale-125 hover:z-10${ring}`;
}

export function DashboardClient({ initialSnapshot }: Props) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [selectedCohort, setSelectedCohort] = useState<CohortId | 'all'>('all');
  const [heroCohortId, setHeroCohortId] = useState<CohortId>('7d');
  const [hoveredHeroPool, setHoveredHeroPool] = useState<PoolRecord | null>(null);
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
      setErrorMsg(err instanceof Error ? err.message : 'Failed to refresh CoinGecko snapshot.');
    } finally {
      setRefreshing(false);
    }
  }

  const c7 = snapshot.cohorts.find((c) => c.id === '7d') ?? snapshot.cohorts[0];
  const heroCohort = snapshot.cohorts.find((c) => c.id === heroCohortId) ?? c7;

  const featuredSurvivor = snapshot.featured.survivorAddress
    ? snapshot.pools.find((p) => p.address === snapshot.featured.survivorAddress) ?? null
    : null;

  const featuredZombie = snapshot.featured.zombieAddress
    ? snapshot.pools.find((p) => p.address === snapshot.featured.zombieAddress) ?? null
    : null;

  const heroUnitPools = useMemo(() => {
    return snapshot.pools
      .filter((p) => p.cohortId === heroCohort.id)
      .sort((a, b) => {
        const diff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        if (diff !== 0) return diff;
        return b.volume24hUsd - a.volume24hUsd || b.reserveUsd - a.reserveUsd;
      })
      .slice(0, 100);
  }, [snapshot.pools, heroCohort.id]);

  // Real sampled pool chips for the faint-thicket-inspired live ticker ribbon (zero fake data)
  const tickerPools = useMemo(() => {
    const picks: PoolRecord[] = [];
    const seen = new Set<string>();
    const addIf = (p: PoolRecord | null | undefined) => {
      if (!p || seen.has(p.address)) return;
      if (p.baseSymbol.length > 14 || /[^\x20-\x7E]/.test(p.baseSymbol)) return;
      seen.add(p.address);
      picks.push(p);
    };
    addIf(featuredSurvivor);
    addIf(featuredZombie);
    for (const p of snapshot.pools) {
      if (picks.length >= 4) break;
      if (p.status === 'survived' && p.volume24hUsd >= 100) addIf(p);
    }
    for (const p of snapshot.pools) {
      if (picks.length >= 6) break;
      if (p.cohortId === '7d' && p.status === 'zombie_liquid') addIf(p);
    }
    return picks;
  }, [snapshot.pools, featuredSurvivor, featuredZombie]);

  const animatedSurvived = useAnimatedPct(heroCohort?.survivedPct ?? 0);
  const animatedZombie = useAnimatedPct(heroCohort?.zombieLiquidPct ?? 0);
  const heroCliffPp = Number(
    Math.max(0, (heroCohort?.stillLiquidPct ?? 0) - (heroCohort?.survivedPct ?? 0)).toFixed(1),
  );

  const tsUtc = snapshot.fetchedAt.replace('T', ' ').slice(0, 16) + ' UTC';
  const statusPill =
    snapshot.sourceMode === 'stale-cache'
      ? { label: 'STALE', dot: 'bg-[#FFB224]', text: 'text-[#FFB224]', pulse: false }
      : snapshot.cacheHit
        ? { label: 'CACHED', dot: 'bg-[#94A3B8]', text: 'text-[#CBD5E1]', pulse: false }
        : { label: 'LIVE', dot: 'bg-[#00C896]', text: 'text-[#00C896]', pulse: true };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#070B12] text-[#F4F7FB]">
      {/* Compact Single-Row Glass Navbar (guaranteed single row at 1280px even on CACHED/STALE) */}
      <header className="sticky top-0 z-30 border-b border-[#223149]/85 bg-[#070B12]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:flex-nowrap lg:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <a href="#top" className="group flex shrink-0 items-center gap-2.5 focus:outline-none">
              <LongTailMark size={30} className="transition-transform duration-200 group-hover:scale-105" />
              <div className="flex items-baseline gap-2 leading-tight">
                <span className="font-display text-[15px] font-extrabold tracking-tight text-[#F4F7FB]">
                  LongTail Survival
                </span>
                <span className="hidden rounded-full border border-[#223149] bg-[#0E1622] px-2 py-0.5 font-mono-num text-[9px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8] 2xl:inline-block">
                  SOLANA ONCHAIN
                </span>
              </div>
            </a>

            <nav aria-label="Dashboard sections" className="hidden items-center gap-0.5 lg:flex">
              {[
                { href: '#funnel', label: '01 Funnel' },
                { href: '#unit-chart', label: '02 Field' },
                { href: '#matrix', label: '03 Matrix' },
                { href: '#explorer', label: '04 Explorer' },
                { href: '#thread', label: '05 Audit' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap rounded-full px-2.5 py-1 font-mono-num text-[11px] text-[#94A3B8] transition hover:bg-[#131E2E] hover:text-[#F4F7FB]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end lg:flex-nowrap">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#223149] bg-[#0E1622] px-2.5 py-1 font-mono-num text-[10px] sm:text-[11px]">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusPill.dot} ${
                  statusPill.pulse ? 'animate-live-beacon' : ''
                }`}
              />
              <span className={`font-semibold ${statusPill.text}`}>{statusPill.label}</span>
              <span className="text-[#334155]">·</span>
              <span className="text-[#CBD5E1]">n={snapshot.totalSampled}</span>
              <span className="hidden text-[#94A3B8] sm:inline">· {tsUtc}</span>
            </span>

            <select
              aria-label="Sample size per cohort"
              value={snapshot.pagesPerCohort}
              disabled={refreshing}
              onChange={(e) => reloadSnapshot(Number(e.target.value), false)}
              className="rounded-full border border-[#223149] bg-[#0E1622] px-2.5 py-1 font-mono-num text-[11px] text-[#F4F7FB] focus:border-[#00C896] focus:outline-none disabled:opacity-50"
            >
              <option value={5}>100/cohort (400)</option>
              <option value={8}>160/cohort (640)</option>
              <option value={10}>200/cohort (800)</option>
            </select>

            <button
              type="button"
              onClick={() => reloadSnapshot(snapshot.pagesPerCohort, true)}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#2E4261] bg-[#131E2E] px-3 py-1 font-mono-num text-[11px] font-medium text-[#F4F7FB] transition hover:border-[#00C896] hover:text-[#00C896] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin text-[#00C896]' : ''}`} />
              {refreshing ? 'Syncing' : 'Refresh'}
            </button>
          </div>
        </div>
        {refreshing && (
          <div className="h-[2px] w-full overflow-hidden bg-[#0E1622]">
            <div className="skeleton-bar h-full w-full bg-[#00C896]/70" />
          </div>
        )}
      </header>

      <main id="top" className="mx-auto max-w-[1440px] space-y-6 px-4 py-4 sm:px-6 lg:px-8">
        {errorMsg && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#F6465D]/45 bg-[#F6465D]/10 px-4 py-2.5 text-xs text-[#F4F7FB]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F6465D]" />
              <span>
                <strong className="text-[#F6465D]">Live sync paused:</strong> {errorMsg}{' '}
                <span className="font-mono-num text-[#94A3B8]">(Showing snapshot from {tsUtc})</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => reloadSnapshot(snapshot.pagesPerCohort, true)}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F6465D]/50 bg-[#0E1622] px-3 py-1 font-mono-num text-[11px] font-semibold text-[#F4F7FB] transition hover:border-[#F4F7FB] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              Retry Sync
            </button>
          </div>
        )}

        {/* HERO PRODUCT SURFACE — faint-thicket launch grid energy x Zerion dark glass x interactive 10x10 object */}
        <section className="lt-grid-void overflow-hidden rounded-[22px] border border-[#223149]">
          <div className="lt-hero-surface p-4 sm:p-6 lg:p-7">
            <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
              {/* Left 6 Cols: Thesis, Dual Proof CTAs & Sample Benchmark Caveat */}
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10px] uppercase tracking-[0.16em]">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD21F]/35 bg-[#FFD21F]/10 px-2.5 py-0.5 font-semibold text-[#FFD21F]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FFD21F]" />
                    DO SOLANA LAUNCHES LIVE PAST DAY 7?
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#223149] bg-[#0E1622]/90 px-2.5 py-0.5 text-[#94A3B8]">
                    POWERED BY COINGECKO ONCHAIN API
                  </span>
                </div>

                <h1 className="font-display mt-3 text-[34px] font-extrabold leading-[0.99] tracking-[-0.035em] text-[#F4F7FB] sm:text-[46px] xl:text-[52px]">
                  Most Solana launches look{' '}
                  <span className="text-[#00C896]">liquid.</span>
                  <br />
                  Few still <span className="text-[#FFB224]">trade.</span>
                </h1>

                <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-[#CBD5E1]">
                  Measuring{' '}
                  <code className="rounded bg-[#131E2E] px-1.5 py-0.5 font-mono-num text-[12px] text-[#F4F7FB]">
                    reserve &gt;= $1,000 AND 24h vol &gt; $0
                  </code>{' '}
                  across four age cohorts exposes the{' '}
                  <strong className="text-[#FFB224]">Virtual Reserve Illusion</strong> — idle bonding curves holding
                  ~$1.2k–$1.5k at $0 daily turnover.
                </p>

                {/* Primary & Dual Proof CTAs */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  {featuredZombie && (
                    <button
                      type="button"
                      onClick={() => setSelectedPool(featuredZombie)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#FFB224]/60 bg-[#FFB224]/16 px-3 py-2 font-mono-num text-xs font-semibold text-[#FFB224] transition hover:bg-[#FFB224] hover:text-[#070B12] sm:px-4"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      <span className="sm:hidden">7d Zombie</span>
                      <span className="hidden sm:inline">Inspect 7d Zombie</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}
                  {featuredSurvivor && (
                    <button
                      type="button"
                      onClick={() => setSelectedPool(featuredSurvivor)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#00C896] px-3 py-2 font-mono-num text-xs font-bold text-[#070B12] transition hover:bg-[#23DCA9] sm:px-4"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span className="sm:hidden">Survivor</span>
                      <span className="hidden sm:inline">Inspect Survivor</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}
                  <a
                    href="#funnel"
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#223149] bg-[#0E1622]/90 px-3.5 py-2 font-mono-num text-xs font-medium text-[#CBD5E1] transition hover:border-[#2E4261] hover:text-[#F4F7FB] sm:col-span-1"
                  >
                    Funnel Cliff <ArrowDownRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Honest Sample Benchmark Trust Rail */}
                <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[11px] text-[#94A3B8]">
                  <span className="rounded-full border border-[#FFD21F]/35 bg-[#0E1622] px-2 py-0.5 text-[10px] font-semibold text-[#FFD21F]">
                    SAMPLE BENCHMARK
                  </span>
                  <span>
                    Observed n={snapshot.totalSampled} indexed pools ({snapshot.pagesPerCohort * 20}/cohort) — not a
                    census.
                  </span>
                  <a
                    href="#methodology"
                    className="text-[#CBD5E1] underline decoration-[#2E4261] underline-offset-4 hover:text-[#FFD21F]"
                  >
                    Methodology &amp; bias
                  </a>
                </div>
              </div>

              {/* Right 6 Cols: Signature Interactive 10x10 Unit-Field Hero Product Object */}
              <div className="lg:col-span-6">
                <div
                  className={`overflow-hidden rounded-[18px] border border-[#223149] bg-[#0E1622]/95 shadow-[inset_0_1px_0_rgba(244,247,251,0.07),0_20px_48px_-24px_rgba(0,0,0,0.9)] transition-opacity ${
                    refreshing ? 'opacity-65' : 'opacity-100'
                  }`}
                >
                  {/* Precision 2px dual signal rule */}
                  <div className="grid h-[2px] grid-cols-2">
                    <div className="bg-[#00C896]" />
                    <div className="bg-[#FFB224]" />
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-[#223149] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
                    {/* Left 5 cols of stage: Giant Tabular Day-7 / Active Cohort Counters */}
                    <div className="grid grid-cols-2 divide-x divide-[#223149] sm:col-span-5 sm:grid-cols-1 sm:divide-x-0 sm:divide-y">
                      <div className="p-3.5 sm:p-4">
                        <div className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                          {heroCohort.id === '7d' ? 'DAY-7 SURVIVED' : `${heroCohort.label} SURVIVED`}
                        </div>
                        <div className="mt-1.5 font-mono-num text-[42px] font-bold leading-none tracking-[-0.04em] text-[#00C896] sm:text-[52px]">
                          {animatedSurvived}%
                        </div>
                        <div className="mt-2 font-mono-num text-xs font-medium text-[#F4F7FB]">
                          {heroCohort.survivedCount}/{heroCohort.n} alive
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-[#94A3B8]">
                          Active &gt;=$100/d:{' '}
                          <strong className="text-[#CBD5E1]">{heroCohort.activeSurvivedPct}%</strong>
                        </div>
                      </div>

                      <div className="p-3.5 sm:p-4">
                        <div className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                          {heroCohort.id === '7d' ? 'DAY-7 ZOMBIE CURVES' : `${heroCohort.label} ZOMBIES`}
                        </div>
                        <div className="mt-1.5 font-mono-num text-[42px] font-bold leading-none tracking-[-0.04em] text-[#FFB224] sm:text-[52px]">
                          {animatedZombie}%
                        </div>
                        <div className="mt-2 font-mono-num text-xs font-medium text-[#F4F7FB]">
                          {heroCohort.zombieLiquidCount}/{heroCohort.n} idle curves
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-[#94A3B8]">
                          &gt;=$1k reserve · <span className="text-[#F6465D]">$0 vol</span>
                        </div>
                      </div>
                    </div>

                    {/* Right 7 cols of stage: Interactive Tactile 10x10 Unit Field Slab */}
                    <div className="flex flex-col justify-between bg-[#070B12]/55 p-3.5 sm:col-span-7 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
                          {heroCohort.label} UNIT FIELD (n={heroUnitPools.length})
                        </span>
                        <span className="rounded-full border border-[#FFD21F]/45 bg-[#FFD21F]/12 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#FFD21F]">
                          {heroCliffPp > 0 ? `−${heroCliffPp} pp CLIFF` : '0 pp CLIFF'}
                        </span>
                      </div>

                      <div
                        key={heroCohort.id}
                        className="my-2.5 grid grid-cols-10 gap-[5px]"
                        role="list"
                        aria-label={`Interactive ${heroCohort.label} survival unit field`}
                      >
                        {heroUnitPools.map((pool, idx) => (
                          <button
                            key={pool.id}
                            type="button"
                            onMouseEnter={() => setHoveredHeroPool(pool)}
                            onMouseLeave={() => setHoveredHeroPool(null)}
                            onFocus={() => setHoveredHeroPool(pool)}
                            onClick={() => setSelectedPool(pool)}
                            style={{ animationDelay: `${Math.min(idx, 35) * 12}ms` }}
                            aria-label={`${pool.baseSymbol}: ${pool.status}, reserve ${fmtCompactUsd(pool.reserveUsd)}, 24h vol ${fmtCompactUsd(pool.volume24hUsd)}`}
                            className={`animate-tile-pop aspect-square w-full cursor-pointer rounded-[4px] transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD21F] ${heroTileClass(
                              pool.status,
                              selectedPool?.address === pool.address,
                            )}`}
                          />
                        ))}
                      </div>

                      {/* Fixed-height telemetry readout line (zero layout shift on hover) */}
                      <div className="flex h-5 items-center justify-between gap-2 font-mono-num text-[10px] text-[#94A3B8]">
                        {hoveredHeroPool ? (
                          <>
                            <span className="truncate font-semibold text-[#F4F7FB]">
                              {hoveredHeroPool.baseSymbol}/{hoveredHeroPool.quoteSymbol}
                            </span>
                            <span className="shrink-0">
                              Liq {fmtCompactUsd(hoveredHeroPool.reserveUsd)} · Vol{' '}
                              <strong
                                className={
                                  hoveredHeroPool.volume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'
                                }
                              >
                                {fmtCompactUsd(hoveredHeroPool.volume24hUsd)}
                              </strong>
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1">
                                <span className="h-2 w-2 rounded-[2px] bg-[#00C896]" />
                                {heroCohort.survivedCount} Alive
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span className="h-2 w-2 rounded-[2px] bg-[#FFB224]" />
                                {heroCohort.zombieLiquidCount} Zombie
                              </span>
                            </span>
                            <span className="text-[#CBD5E1]">Click any tile ↗</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Cohort Quick-Switcher Footer Rail (Motion shared-layout spring pill) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#223149] bg-[#070B12]/90 px-3.5 py-2 font-mono-num text-[10px]">
                    <div className="flex flex-wrap items-center gap-1">
                      {snapshot.cohorts.map((c) => {
                        const active = c.id === heroCohort.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setHeroCohortId(c.id)}
                            className={`relative cursor-pointer rounded-full px-2.5 py-0.5 transition-colors ${
                              active ? 'font-semibold text-[#00C896]' : 'text-[#94A3B8] hover:text-[#F4F7FB]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="heroCohortPill"
                                transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                                className="absolute inset-0 rounded-full border border-[#00C896]/60 bg-[#00C896]/14"
                              />
                            )}
                            <span className="relative z-10">
                              {c.id === '30d' ? '30d*' : c.label}{' '}
                              <span className={active ? 'text-[#F4F7FB]' : 'text-[#CBD5E1]'}>
                                {c.survivedPct}%
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-[#94A3B8]">{tsUtc}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Sampled Solana Pool Chips Ribbon (faint-thicket inspired, 100% live interactive proofs) */}
            {tickerPools.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#223149]/80 pt-3.5">
                <span className="mr-1 font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                  LIVE PROOFS
                </span>
                {tickerPools.map((p) => {
                  const isAlive = p.status === 'survived';
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPool(p)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#223149] bg-[#0E1622]/90 px-2.5 py-1 font-mono-num text-[10px] transition hover:border-[#2E4261] hover:bg-[#131E2E]"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isAlive ? 'bg-[#00C896]' : 'bg-[#FFB224]'
                        }`}
                      />
                      <span className="font-semibold text-[#F4F7FB]">{p.baseSymbol}</span>
                      <span className="text-[#94A3B8]">{p.cohortId}</span>
                      <span className={isAlive ? 'text-[#00C896]' : 'text-[#F6465D]'}>
                        {isAlive ? fmtCompactUsd(p.volume24hUsd) : '$0 vol'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3 Auto-Generated Live Snapshot Insights */}
            {snapshot.insights.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#223149]/80 pt-4 md:grid-cols-3">
                {snapshot.insights.map((ins) => {
                  const borderCls =
                    ins.tone === 'survived'
                      ? 'border-l-[#00C896]'
                      : ins.tone === 'zombie'
                        ? 'border-l-[#FFB224]'
                        : 'border-l-[#FFD21F]';
                  const tagCls =
                    ins.tone === 'survived'
                      ? 'text-[#00C896]'
                      : ins.tone === 'zombie'
                        ? 'text-[#FFB224]'
                        : 'text-[#FFD21F]';
                  return (
                    <div
                      key={ins.id}
                      className={`rounded-[14px] border border-[#223149] border-l-2 ${borderCls} bg-[#0E1622]/92 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(244,247,251,0.04)]`}
                    >
                      <div className={`font-mono-num text-[10px] font-semibold uppercase tracking-wider ${tagCls}`}>
                        {ins.tag}
                      </div>
                      <div className="mt-1 text-xs font-semibold leading-snug text-[#F4F7FB]">{ins.headline}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">{ins.detail}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 01 Survival Funnel */}
        <SurvivalFunnel
          snapshot={snapshot}
          selectedCohort={selectedCohort}
          onSelectCohort={setSelectedCohort}
        />

        {/* 02 100-Dot Cohort Unit Chart */}
        <CohortDotMatrix
          cohorts={snapshot.cohorts}
          pools={snapshot.pools}
          selectedPoolAddress={selectedPool?.address ?? null}
          onSelectPool={setSelectedPool}
        />

        {/* 03 Cohort Survival Matrix */}
        <CohortTable
          cohorts={snapshot.cohorts}
          selectedCohort={selectedCohort}
          onSelectCohort={setSelectedCohort}
        />

        {/* 04 Pool Explorer & Featured Survivor vs Zombie Proof */}
        <PoolExplorer
          pools={snapshot.pools}
          featured={snapshot.featured}
          selectedCohort={selectedCohort}
          onSelectCohort={setSelectedCohort}
          selectedPool={selectedPool}
          onSelectPool={setSelectedPool}
        />

        {/* 05A Live Synced X Thread */}
        <XThreadPanel snapshot={snapshot} />

        {/* 05B Methodology, Survivorship Bias & Attribution */}
        <MethodologySection snapshot={snapshot} />
      </main>

      <footer className="mt-6 border-t border-[#223149] bg-[#070B12] py-6">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <LongTailMark size={22} />
            <span>
              <strong className="text-[#F4F7FB]">LongTail Survival</strong> · Liquidity is not life. Observed Solana DEX
              cohort benchmark (n={snapshot.totalSampled}, not a census).
            </span>
          </div>
          <div className="font-mono-num">
            Data powered by{' '}
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noreferrer"
              className="text-[#F4F7FB] underline decoration-[#2E4261] underline-offset-4 hover:text-[#00C896]"
            >
              CoinGecko API
            </a>{' '}
            · {tsUtc}
          </div>
        </div>
      </footer>

      <PoolDrilldownDrawer
        pool={selectedPool}
        featuredSurvivor={featuredSurvivor}
        featuredZombie={featuredZombie}
        onSelectPool={setSelectedPool}
        onClose={() => setSelectedPool(null)}
      />
      </div>
    </MotionConfig>
  );
}
