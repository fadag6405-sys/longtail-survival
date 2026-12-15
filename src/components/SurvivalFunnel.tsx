'use client';

import { useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import type { CohortId, DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
  selectedCohort: CohortId | 'all';
  onSelectCohort: (cohort: CohortId | 'all') => void;
}

interface FunnelStage {
  id: 'sampled' | 'liquid' | 'traded' | 'survived' | 'active';
  label: string;
  sublabel: string;
  count: number;
  pct: number;
  color: string;
  dropFromPrevPp: number | null;
  isSensitivity?: boolean;
  definition: string;
}

export function SurvivalFunnel({ snapshot, selectedCohort, onSelectCohort }: Props) {
  // Default focus is '7d' when global filter is 'all' so the Virtual Reserve Illusion pops immediately
  const [funnelFocus, setFunnelFocus] = useState<CohortId | 'all'>('7d');
  const activeId: CohortId | 'all' = selectedCohort === 'all' ? funnelFocus : selectedCohort;

  const activeSummary =
    activeId === 'all'
      ? {
          label: 'All 4 Cohorts',
          n: snapshot.overall.n,
          stillLiquidCount: snapshot.overall.stillLiquidCount,
          stillLiquidPct: snapshot.overall.stillLiquidPct,
          stillTradedCount: snapshot.overall.stillTradedCount,
          stillTradedPct: snapshot.overall.stillTradedPct,
          survivedCount: snapshot.overall.survivedCount,
          survivedPct: snapshot.overall.survivedPct,
          zombieLiquidCount: snapshot.overall.zombieLiquidCount,
          zombieLiquidPct: snapshot.overall.zombieLiquidPct,
          activeSurvivedCount: snapshot.overall.activeSurvivedCount,
          activeSurvivedPct: snapshot.overall.activeSurvivedPct,
        }
      : snapshot.cohorts.find((c) => c.id === activeId) ?? snapshot.cohorts[1] ?? snapshot.cohorts[0];

  const stages: FunnelStage[] = [
    {
      id: 'sampled',
      label: 'Sampled Pools',
      sublabel: 'Megafilter slice',
      count: activeSummary.n,
      pct: 100,
      color: '#475569',
      dropFromPrevPp: null,
      definition: 'All Solana pools returned by CoinGecko Megafilter for this age window.',
    },
    {
      id: 'liquid',
      label: 'Still Liquid',
      sublabel: 'reserve >= $1,000',
      count: activeSummary.stillLiquidCount,
      pct: activeSummary.stillLiquidPct,
      color: '#FFB224',
      dropFromPrevPp: Number((activeSummary.stillLiquidPct - 100).toFixed(1)),
      definition: 'Pools clearing $1,000 reserve. Includes idle Pump.fun virtual bonding curves at $0 volume.',
    },
    {
      id: 'traded',
      label: 'Still Traded',
      sublabel: '24h vol > $0',
      count: activeSummary.stillTradedCount,
      pct: activeSummary.stillTradedPct,
      color: '#64748B',
      dropFromPrevPp: Number((activeSummary.stillTradedPct - activeSummary.stillLiquidPct).toFixed(1)),
      definition: 'Pools recording any DEX volume in the last 24h (regardless of whether reserve clears $1,000).',
    },
    {
      id: 'survived',
      label: 'Survived',
      sublabel: 'Liquid AND Traded',
      count: activeSummary.survivedCount,
      pct: activeSummary.survivedPct,
      color: '#00C896',
      dropFromPrevPp: Number((activeSummary.survivedPct - activeSummary.stillLiquidPct).toFixed(1)),
      definition: 'Primary survival definition: reserve >= $1,000 AND 24h DEX volume > $0.',
    },
    {
      id: 'active',
      label: 'Active Flow',
      sublabel: 'Sensitivity >= $100/d',
      count: activeSummary.activeSurvivedCount,
      pct: activeSummary.activeSurvivedPct,
      color: '#009E77',
      dropFromPrevPp: Number((activeSummary.activeSurvivedPct - activeSummary.survivedPct).toFixed(1)),
      isSensitivity: true,
      definition: 'Stricter sensitivity threshold: reserve >= $1,000 AND 24h trading volume >= $100.',
    },
  ];

  const rawZombieDrop = Number((activeSummary.stillLiquidPct - activeSummary.survivedPct).toFixed(1));
  const zombieDropPp = rawZombieDrop <= 0 ? 0 : rawZombieDrop;
  const zombieDropLabel = zombieDropPp > 0 ? `−${zombieDropPp} pp` : '0 pp';
  const rawSampledToLiquid = Number((activeSummary.stillLiquidPct - 100).toFixed(1));
  const sampledToLiquidPp = rawSampledToLiquid === 0 ? 0 : rawSampledToLiquid;
  const rawSurvivedToActive = Number((activeSummary.activeSurvivedPct - activeSummary.survivedPct).toFixed(1));
  const survivedToActivePp = rawSurvivedToActive === 0 ? 0 : rawSurvivedToActive;
  const tabs: Array<{ id: CohortId | 'all'; label: string }> = [
    { id: '0-1d', label: '0–1d' },
    { id: '7d', label: '7d (Core)' },
    { id: '14d', label: '14d' },
    { id: '30d', label: '30d*' },
    { id: 'all', label: `All (${snapshot.totalSampled})` },
  ];

  function handleSelect(id: CohortId | 'all') {
    setFunnelFocus(id);
    onSelectCohort(id);
  }

  return (
    <Tooltip.Provider delayDuration={100}>
      <section id="funnel" className="lt-glass-panel rounded-[20px] border border-[#223149] p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-[#223149] pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
              <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
                01
              </span>
              <span className="text-[#94A3B8]">FIGURE 01 · SURVIVAL FUNNEL · STEP DROP-OFF</span>
            </div>
            <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#F4F7FB] sm:text-2xl">
              Where liquidity looks alive after trading stops
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Comparing reserve eligibility against actual 24h trading activity reveals how many liquid-looking pools are
              idle bonding curves.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Funnel cohort selector">
            {tabs.map((tab) => {
              const isActive = activeId === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelect(tab.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1 font-mono-num text-xs transition ${
                    isActive
                      ? 'border-[#00C896] bg-[#00C896]/16 font-semibold text-[#00C896]'
                      : 'border-[#223149] bg-[#0E1622] text-[#CBD5E1] hover:border-[#2E4261] hover:text-[#F4F7FB]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Precision Editorial Horizontal Bar Funnel (zero Recharts label-tie bugs) */}
          <div className="min-w-0 lg:col-span-8">
            <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-num text-[#CBD5E1]">
                  Active slice: <strong className="text-[#F8FAFC]">{activeSummary.label}</strong>{' '}
                  <span className="text-[#94A3B8]">(n={activeSummary.n})</span>
                </span>
                <span className="font-mono-num text-[11px] text-[#94A3B8]">
                  Hover any stage for rule &amp; denominator
                </span>
              </div>

              <div className="space-y-3">
                {stages.map((stage) => {
                  const barWidth = Math.max(stage.pct, stage.count > 0 ? 1.5 : 0);
                  const showInlineCliff = stage.id === 'liquid' && zombieDropPp > 0;
                  const cliffLeftPct = Math.min(96, Math.max(activeSummary.survivedPct, 0));
                  const cliffWidthPct = Math.max(0, activeSummary.stillLiquidPct - activeSummary.survivedPct);

                  return (
                    <div key={stage.id}>
                      {stage.isSensitivity && (
                        <div className="mb-3 flex items-center gap-2 pt-1">
                          <div className="h-px flex-1 bg-[#232B36]" />
                          <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            SENSITIVITY CHECK
                          </span>
                          <div className="h-px flex-1 bg-[#232B36]" />
                        </div>
                      )}

                      <Tooltip.Root>
                        <Tooltip.Trigger asChild>
                          <div className="group grid cursor-default grid-cols-1 items-center gap-2 rounded-[10px] px-2 py-1.5 transition hover:bg-[#131E2E]/75 sm:grid-cols-12 sm:gap-3">
                            {/* Stage Name */}
                            <div className="flex items-baseline justify-between sm:col-span-3 sm:block">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]"
                                  style={{ backgroundColor: stage.color }}
                                />
                                <span className="text-xs font-semibold text-[#F4F7FB]">{stage.label}</span>
                              </div>
                              <div className="font-mono-num text-[10px] text-[#94A3B8] sm:pl-4">
                                {stage.sublabel}
                              </div>
                            </div>

                            {/* Precision Proportional Track + Bar Wipe */}
                            <div className="sm:col-span-6">
                              <div className="relative h-7 w-full overflow-hidden rounded-[6px] border border-[#223149] bg-[#070B12]">
                                {/* Subtle 25 / 50 / 75 scale guides */}
                                <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-[#223149]/65" />
                                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#223149]/65" />
                                <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-[#223149]/65" />

                                <div
                                  className="lt-tile-bevel flex h-full items-center rounded-r-[4px] transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                                  style={{
                                    width: `${barWidth}%`,
                                    backgroundColor: stage.color,
                                  }}
                                >
                                  {stage.pct >= 28 && (
                                    <span className="truncate px-2 font-mono-num text-[11px] font-bold text-[#070B12]">
                                      {stage.pct}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Direct Percent + Exact Count Readout */}
                            <div className="flex items-baseline justify-between gap-2 font-mono-num sm:col-span-3 sm:justify-end">
                              <span
                                className="text-xs font-bold"
                                style={{
                                  color:
                                    stage.id === 'survived'
                                      ? '#00C896'
                                      : stage.id === 'liquid'
                                        ? '#FFB224'
                                        : '#F8FAFC',
                                }}
                              >
                                {stage.pct}%
                              </span>
                              <span className="text-[11px] text-[#94A3B8]">
                                ({stage.count}/{activeSummary.n})
                              </span>
                            </div>
                          </div>
                        </Tooltip.Trigger>
                        <Tooltip.Portal>
                          <Tooltip.Content
                            sideOffset={6}
                            className="z-50 max-w-[270px] rounded border border-[#313C4B] bg-[#0A0E14] p-3 text-xs text-[#F8FAFC] shadow-2xl"
                          >
                            <div className="font-semibold text-[#F8FAFC]">{stage.label}</div>
                            <div className="mt-1 font-mono-num text-sm font-bold" style={{ color: stage.color }}>
                              {stage.pct}% ({stage.count}/{activeSummary.n})
                            </div>
                            {stage.dropFromPrevPp !== null && (
                              <div className="mt-0.5 font-mono-num text-[11px] text-[#FACC15]">
                                {stage.id === 'survived'
                                  ? `Liquid → Survived delta: ${stage.dropFromPrevPp} pp`
                                  : `Step delta: ${stage.dropFromPrevPp > 0 ? `+${stage.dropFromPrevPp}` : stage.dropFromPrevPp} pp`}
                              </div>
                            )}
                            <p className="mt-1.5 text-[11px] leading-relaxed text-[#94A3B8]">{stage.definition}</p>
                          </Tooltip.Content>
                        </Tooltip.Portal>
                      </Tooltip.Root>

                      {/* Inline Yellow Liquid -> Traded Cliff Annotation Bracket */}
                      {showInlineCliff && (
                        <div className="mt-1.5 mb-1 grid grid-cols-1 items-center gap-2 px-1.5 sm:grid-cols-12 sm:gap-3">
                          <div className="hidden sm:col-span-3 sm:block" />
                          <div className="relative sm:col-span-6">
                            <div className="relative h-5 w-full">
                              <div
                                className="absolute top-0 bottom-0 flex items-center justify-center border-x border-b border-dashed border-[#FACC15]/75 bg-[#FACC15]/[0.06]"
                                style={{
                                  left: `${cliffLeftPct}%`,
                                  width: `${Math.max(cliffWidthPct, 6)}%`,
                                }}
                              >
                                <span className="whitespace-nowrap px-1.5 font-mono-num text-[10px] font-semibold text-[#FACC15]">
                                  −{zombieDropPp} pp zombie cliff
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-num text-[10px] text-[#FACC15] sm:col-span-3 sm:text-right">
                            {activeSummary.zombieLiquidCount}/{activeSummary.n} idle curves
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Scale Axis + Step Drop-Off Rail */}
              <div className="mt-3 hidden grid-cols-12 gap-3 px-1.5 sm:grid">
                <div className="col-span-3" />
                <div className="col-span-6 flex justify-between font-mono-num text-[10px] text-[#94A3B8]">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
                <div className="col-span-3" />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#223149] pt-3 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-[10px] border border-[#223149] bg-[#131E2E]/70 px-3 py-2">
                  <span className="text-[11px] text-[#94A3B8]">Sampled → Liquid</span>
                  <span className="font-mono-num text-xs font-semibold text-[#CBD5E1]">
                    {sampledToLiquidPp} pp
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[10px] border border-[#FFD21F]/40 bg-[#FFD21F]/[0.07] px-3 py-2">
                  <span className="text-[11px] font-medium text-[#FFD21F]">Liquid → Survived</span>
                  <span className="font-mono-num text-xs font-bold text-[#FFD21F]">{zombieDropLabel}</span>
                </div>
                <div className="flex items-center justify-between rounded-[10px] border border-[#223149] bg-[#131E2E]/70 px-3 py-2">
                  <span className="text-[11px] text-[#94A3B8]">Survived → Active</span>
                  <span className="font-mono-num text-xs font-semibold text-[#CBD5E1]">
                    {survivedToActivePp} pp
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Editorial Annotation Card: The Zombie Cliff */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <div className="lt-inner-card rounded-[14px] border border-[#223149] border-l-2 border-l-[#FFD21F] p-4">
              <div className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFD21F]">
                LIQUID → TRADED CLIFF
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono-num text-4xl font-bold tracking-tight text-[#FFB224]">
                  {zombieDropLabel}
                </span>
                <span className="font-mono-num text-xs text-[#94A3B8]">illusion gap</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                In <strong className="text-[#F4F7FB]">{activeSummary.label}</strong>,{' '}
                <span className="font-mono-num font-semibold text-[#FFB224]">
                  {activeSummary.zombieLiquidCount}/{activeSummary.n} ({activeSummary.zombieLiquidPct}%)
                </span>{' '}
                pools clear the <span className="font-mono-num">$1,000</span> reserve floor yet record{' '}
                <span className="font-mono-num text-[#F6465D]">$0</span> in 24h volume (only{' '}
                <span className="font-mono-num text-[#F4F7FB]">{activeSummary.stillTradedPct}%</span> saw any trade at
                all). Liquidity filters alone mistake idle bonding curves for live markets.
              </p>
            </div>

            {/* 4-Cohort Mini Comparison Strip */}
            <div className="lt-inner-card rounded-[14px] border border-[#223149] p-3.5">
              <div className="mb-2.5 flex items-center justify-between text-[11px]">
                <span className="font-mono-num uppercase tracking-wider text-[#94A3B8]">All 4 Cohorts</span>
                <span className="font-mono-num text-[#94A3B8]">Survived / Zombie</span>
              </div>
              <div className="space-y-2">
                {snapshot.cohorts.map((c) => {
                  const isCurrent = activeId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelect(c.id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-[10px] border px-2.5 py-1.5 text-left transition ${
                        isCurrent
                          ? 'border-[#00C896]/60 bg-[#00C896]/12'
                          : 'border-[#223149] bg-[#131E2E]/65 hover:border-[#2E4261]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-mono-num text-xs font-semibold text-[#F4F7FB]">
                        {c.label}
                        {c.id === '7d' && (
                          <span className="rounded-full bg-[#FFB224]/15 px-1.5 py-0.5 text-[9px] text-[#FFB224]">
                            CORE
                          </span>
                        )}
                        {c.id === '30d' && <span className="text-[#FFD21F]">*</span>}
                      </span>
                      <div className="flex items-center gap-2 font-mono-num text-xs">
                        <span className="text-[#00C896]">{c.survivedPct}%</span>
                        <span className="text-[#334155]">/</span>
                        <span className="text-[#FFB224]">{c.zombieLiquidPct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[10px] leading-relaxed text-[#94A3B8]">
                <span className="text-[#FFD21F]">*</span> 30d reflects indexer pruning of dead curves, not token
                recovery.
              </p>
            </div>
          </div>
        </div>
      </section>
    </Tooltip.Provider>
  );
}
