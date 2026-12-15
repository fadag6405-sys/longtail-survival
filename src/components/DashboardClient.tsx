'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDownRight, ArrowUpRight, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { CohortDotMatrix } from './CohortDotMatrix';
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
    const duration = 340;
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
      setErrorMsg(err instanceof Error ? err.message : 'Failed to refresh CoinGecko snapshot.');
    } finally {
      setRefreshing(false);
    }
  }

  const c0 = snapshot.cohorts.find((c) => c.id === '0-1d');
  const c7 = snapshot.cohorts.find((c) => c.id === '7d');
  const c14 = snapshot.cohorts.find((c) => c.id === '14d');
  const c30 = snapshot.cohorts.find((c) => c.id === '30d');

  const featuredSurvivor = snapshot.featured.survivorAddress
    ? snapshot.pools.find((p) => p.address === snapshot.featured.survivorAddress) ?? null
    : null;

  const featuredZombie = snapshot.featured.zombieAddress
    ? snapshot.pools.find((p) => p.address === snapshot.featured.zombieAddress) ?? null
    : null;

  const animatedSurvived = useAnimatedPct(c7?.survivedPct ?? 0);
  const animatedZombie = useAnimatedPct(c7?.zombieLiquidPct ?? 0);

  const tsUtc = snapshot.fetchedAt.replace('T', ' ').slice(0, 16) + ' UTC';
  const statusPill =
    snapshot.sourceMode === 'stale-cache'
      ? { label: 'STALE', dot: 'bg-[#FFB224]', text: 'text-[#FFB224]' }
      : snapshot.cacheHit
        ? { label: 'CACHED', dot: 'bg-[#94A3B8]', text: 'text-[#CBD5E1]' }
        : { label: 'LIVE', dot: 'bg-[#00C896]', text: 'text-[#00C896]' };

  return (
    <div className="min-h-screen bg-[#0A0E14] text-[#F8FAFC]">
      {/* Compact Single-Row Sticky Editorial Top Bar (calibrated to never wrap at 1280px) */}
      <header className="sticky top-0 z-30 border-b border-[#232B36] bg-[#0A0E14]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:flex-nowrap lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <a href="#top" className="flex shrink-0 items-center gap-2 focus:outline-none">
              <div className="flex h-7 w-7 items-center justify-center rounded border border-[#00C896]/45 bg-[#00C896]/12 font-mono-num text-xs font-extrabold text-[#00C896]">
                LT
              </div>
              <div className="leading-tight">
                <span className="font-display text-sm font-bold tracking-tight text-[#F8FAFC]">
                  LongTail Survival
                </span>
                <span className="ml-2 hidden font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8] 2xl:inline">
                  SOLANA DEX BENCHMARK
                </span>
              </div>
            </a>

            <nav aria-label="Dashboard sections" className="hidden items-center gap-0.5 lg:flex">
              {[
                { href: '#funnel', label: '01 Funnel' },
                { href: '#unit-chart', label: '02 100-Dot' },
                { href: '#matrix', label: '03 Matrix' },
                { href: '#explorer', label: '04 Explorer' },
                { href: '#thread', label: '05 Thread' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap rounded px-2 py-1 font-mono-num text-[11px] text-[#94A3B8] transition hover:bg-[#151B24] hover:text-[#F8FAFC]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#232B36] bg-[#11161D] px-2 py-1 font-mono-num text-[11px]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusPill.dot}`} />
              <span className={`font-semibold ${statusPill.text}`}>{statusPill.label}</span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#CBD5E1]">n={snapshot.totalSampled}</span>
              <span className="hidden text-[#94A3B8] sm:inline">· {tsUtc}</span>
            </span>

            <select
              aria-label="Sample size per cohort"
              value={snapshot.pagesPerCohort}
              disabled={refreshing}
              onChange={(e) => reloadSnapshot(Number(e.target.value), false)}
              className="rounded border border-[#232B36] bg-[#11161D] px-2 py-1 font-mono-num text-[11px] text-[#F8FAFC] focus:border-[#00C896] focus:outline-none disabled:opacity-50"
            >
              <option value={5}>100/cohort (400)</option>
              <option value={8}>160/cohort (640)</option>
              <option value={10}>200/cohort (800)</option>
            </select>

            <button
              type="button"
              onClick={() => reloadSnapshot(snapshot.pagesPerCohort, true)}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-[#313C4B] bg-[#151B24] px-2.5 py-1 font-mono-num text-[11px] font-medium text-[#F8FAFC] transition hover:border-[#00C896] hover:text-[#00C896] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin text-[#00C896]' : ''}`} />
              {refreshing ? 'Syncing' : 'Refresh'}
            </button>
          </div>
        </div>
        {refreshing && (
          <div className="h-[2px] w-full overflow-hidden bg-[#151B24]">
            <div className="skeleton-bar h-full w-full bg-[#00C896]/60" />
          </div>
        )}
      </header>

      <main id="top" className="mx-auto max-w-[1360px] space-y-6 px-4 py-5 sm:px-6 lg:px-8">
        {errorMsg && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#F6465D]/40 bg-[#F6465D]/10 px-4 py-2.5 text-xs text-[#F8FAFC]"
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#F6465D]/50 bg-[#151B24] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[#F8FAFC] transition hover:border-[#F8FAFC] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              Retry Sync
            </button>
          </div>
        )}

        {/* ABOVE-THE-FOLD EDITORIAL HERO (calibrated for 1280x720 5-second comprehension) */}
        <section className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6 lg:p-7">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            {/* Editorial Headline & Core Thesis */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
                <span className="font-semibold text-[#FACC15]">DO SOLANA LAUNCHES LIVE PAST DAY 7?</span>
                <span className="text-[#313C4B]">|</span>
                <span className="text-[#94A3B8]">POWERED BY COINGECKO ONCHAIN API</span>
              </div>

              <h1 className="font-display mt-2.5 text-[34px] font-extrabold leading-[1.03] tracking-[-0.03em] text-[#F8FAFC] sm:text-[46px] lg:text-[52px]">
                Most Solana launches look liquid. Few still trade.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                Across four Solana pool age cohorts, measuring{' '}
                <span className="font-mono-num text-[#F8FAFC]">reserve &gt;= $1,000 AND 24h volume &gt; $0</span>{' '}
                exposes the <strong className="text-[#FFB224]">Virtual Reserve Illusion</strong> — abandoned bonding
                curves holding ~$1.2k–$1.5k in virtual reserves at $0 daily turnover.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                {featuredZombie && (
                  <button
                    type="button"
                    onClick={() => setSelectedPool(featuredZombie)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[#FFB224]/55 bg-[#FFB224]/15 px-3 py-2 font-mono-num text-xs font-semibold text-[#FFB224] transition hover:bg-[#FFB224] hover:text-[#0A0E14] sm:px-3.5"
                  >
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">7d Zombie</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
                {featuredSurvivor && (
                  <button
                    type="button"
                    onClick={() => setSelectedPool(featuredSurvivor)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[#00C896]/45 bg-[#00C896]/12 px-3 py-2 font-mono-num text-xs font-semibold text-[#00C896] transition hover:bg-[#00C896] hover:text-[#0A0E14] sm:px-3.5"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Survivor</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
                <a
                  href="#funnel"
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded border border-[#313C4B] bg-[#11161D] px-3 py-2 font-mono-num text-xs font-medium text-[#CBD5E1] transition hover:border-[#94A3B8] hover:text-[#F8FAFC] sm:col-span-1"
                >
                  Survival Funnel <ArrowDownRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[11px] text-[#94A3B8]">
                <span className="rounded border border-[#232B36] bg-[#11161D] px-1.5 py-0.5 text-[10px] font-semibold text-[#FACC15]">
                  SAMPLE BENCHMARK
                </span>
                <span>
                  Observed n={snapshot.totalSampled} indexed pools ({snapshot.pagesPerCohort * 20}/cohort) — not a
                  launchpad census.
                </span>
                <a
                  href="#methodology"
                  className="text-[#CBD5E1] underline decoration-[#313C4B] underline-offset-4 hover:text-[#FACC15]"
                >
                  Methodology &amp; bias
                </a>
              </div>
            </div>

            {/* Dominant Day-7 Contrast Metric Frame (DeFiLlama-grade hierarchy) */}
            <div className="lg:col-span-5">
              <div
                className={`overflow-hidden rounded-md border border-[#232B36] bg-[#11161D] transition-opacity ${
                  refreshing ? 'opacity-65' : 'opacity-100'
                }`}
              >
                {/* Clean 2px editorial hairline rule (emerald | amber) */}
                <div className="grid h-[2px] grid-cols-2">
                  <div className="bg-[#00C896]" />
                  <div className="bg-[#FFB224]" />
                </div>

                <div className="grid grid-cols-2 divide-x divide-[#232B36]">
                  <div className="p-4 sm:p-5">
                    <div className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                      DAY-7 SURVIVED
                    </div>
                    <div className="mt-2 font-mono-num text-[44px] font-bold leading-none tracking-[-0.04em] text-[#00C896] sm:text-[60px]">
                      {animatedSurvived}%
                    </div>
                    <div className="mt-2.5 font-mono-num text-xs font-medium text-[#F8FAFC]">
                      {c7?.survivedCount ?? 0}/{c7?.n ?? 0} pools
                    </div>
                    <div className="mt-0.5 font-mono-num text-[11px] text-[#94A3B8]">
                      Active &gt;=$100/d: <strong className="text-[#CBD5E1]">{c7?.activeSurvivedPct ?? 0}%</strong>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5">
                    <div className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                      DAY-7 ZOMBIE CURVES
                    </div>
                    <div className="mt-2 font-mono-num text-[44px] font-bold leading-none tracking-[-0.04em] text-[#FFB224] sm:text-[60px]">
                      {animatedZombie}%
                    </div>
                    <div className="mt-2.5 font-mono-num text-xs font-medium text-[#F8FAFC]">
                      {c7?.zombieLiquidCount ?? 0}/{c7?.n ?? 0} pools
                    </div>
                    <div className="mt-0.5 font-mono-num text-[11px] text-[#94A3B8]">
                      &gt;=$1k reserve · <span className="text-[#F6465D]">$0 vol</span>
                    </div>
                  </div>
                </div>

                {/* Compact Snapshot Metadata Rail */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#232B36] bg-[#0A0E14]/80 px-4 py-2.5 font-mono-num text-[11px] text-[#94A3B8]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      0–1d <strong className="text-[#F8FAFC]">{c0?.survivedPct ?? 0}%</strong>
                    </span>
                    <span>
                      14d <strong className="text-[#F8FAFC]">{c14?.survivedPct ?? 0}%</strong>
                    </span>
                    <span title="30d reflects indexer pruning of dead curves, not token recovery">
                      30d* <strong className="text-[#FACC15]">{c30?.survivedPct ?? 0}%</strong>
                    </span>
                  </div>
                  <span className="text-[#94A3B8]">{tsUtc}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Auto-Generated Live Snapshot Insights */}
          {snapshot.insights.length > 0 && (
            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#232B36] pt-4 md:grid-cols-3">
              {snapshot.insights.map((ins) => {
                const borderCls =
                  ins.tone === 'survived'
                    ? 'border-l-[#00C896]'
                    : ins.tone === 'zombie'
                      ? 'border-l-[#FFB224]'
                      : 'border-l-[#FACC15]';
                const tagCls =
                  ins.tone === 'survived'
                    ? 'text-[#00C896]'
                    : ins.tone === 'zombie'
                      ? 'text-[#FFB224]'
                      : 'text-[#FACC15]';
                return (
                  <div
                    key={ins.id}
                    className={`rounded border border-[#232B36] border-l-2 ${borderCls} bg-[#11161D] px-3.5 py-3`}
                  >
                    <div className={`font-mono-num text-[10px] font-semibold uppercase tracking-wider ${tagCls}`}>
                      {ins.tag}
                    </div>
                    <div className="mt-1 text-xs font-semibold leading-snug text-[#F8FAFC]">{ins.headline}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">{ins.detail}</p>
                  </div>
                );
              })}
            </div>
          )}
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

      <footer className="border-t border-[#232B36] bg-[#0A0E14] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            LongTail Survival · Observed Solana DEX cohort benchmark (n={snapshot.totalSampled}, not a launchpad
            census).
          </div>
          <div className="font-mono-num">
            Data powered by{' '}
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noreferrer"
              className="text-[#F8FAFC] underline decoration-[#313C4B] underline-offset-4 hover:text-[#00C896]"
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
  );
}
