'use client';

import { useState } from 'react';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CohortId, DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
  selectedCohort: CohortId | 'all';
  onSelectCohort: (cohort: CohortId | 'all') => void;
}

interface FunnelDatum {
  stage: string;
  shortLabel: string;
  count: number;
  pct: number;
  fill: string;
  dropFromPrevPp: number | null;
  note: string;
}

export function SurvivalFunnel({ snapshot, selectedCohort, onSelectCohort }: Props) {
  // Default focus in the funnel is '7d' when global cohort filter is 'all' so the Virtual Reserve Illusion pops immediately
  const [funnelFocus, setFunnelFocus] = useState<CohortId | 'all'>('7d');
  const activeId: CohortId | 'all' = selectedCohort === 'all' ? funnelFocus : selectedCohort;

  const activeSummary =
    activeId === 'all'
      ? {
          label: 'All 4 Cohorts',
          n: snapshot.overall.n,
          stillLiquidCount: snapshot.overall.stillLiquidCount,
          stillLiquidPct: snapshot.overall.stillLiquidPct,
          survivedCount: snapshot.overall.survivedCount,
          survivedPct: snapshot.overall.survivedPct,
          zombieLiquidCount: snapshot.overall.zombieLiquidCount,
          zombieLiquidPct: snapshot.overall.zombieLiquidPct,
          activeSurvivedCount: snapshot.overall.activeSurvivedCount,
          activeSurvivedPct: snapshot.overall.activeSurvivedPct,
        }
      : snapshot.cohorts.find((c) => c.id === activeId) ?? snapshot.cohorts[1] ?? snapshot.cohorts[0];

  const data: FunnelDatum[] = [
    {
      stage: 'Sampled Pools',
      shortLabel: 'Sampled',
      count: activeSummary.n,
      pct: 100,
      fill: '#4B586B',
      dropFromPrevPp: null,
      note: 'All Solana pools returned by CoinGecko Megafilter for this age window.',
    },
    {
      stage: 'Still Liquid (>=$1k)',
      shortLabel: 'Liquid >=$1k',
      count: activeSummary.stillLiquidCount,
      pct: activeSummary.stillLiquidPct,
      fill: '#FFB224',
      dropFromPrevPp: Number((activeSummary.stillLiquidPct - 100).toFixed(1)),
      note: 'Includes idle Pump.fun virtual bonding curves (~$1.2k–$1.5k) even at $0 volume.',
    },
    {
      stage: 'Survived (Liq + Vol>$0)',
      shortLabel: 'Survived',
      count: activeSummary.survivedCount,
      pct: activeSummary.survivedPct,
      fill: '#00C896',
      dropFromPrevPp: Number((activeSummary.survivedPct - activeSummary.stillLiquidPct).toFixed(1)),
      note: 'Primary definition: >=$1,000 reserve AND >$0 24h DEX volume.',
    },
    {
      stage: 'Active Flow (>=$100/d)',
      shortLabel: 'Active >=$100',
      count: activeSummary.activeSurvivedCount,
      pct: activeSummary.activeSurvivedPct,
      fill: '#009E77',
      dropFromPrevPp: Number((activeSummary.activeSurvivedPct - activeSummary.survivedPct).toFixed(1)),
      note: 'Sensitivity check: >=$1,000 reserve AND >=$100 24h trading volume.',
    },
  ];

  const zombieDropPp = Number((activeSummary.stillLiquidPct - activeSummary.survivedPct).toFixed(1));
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
    <section id="funnel" className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-[#232B36] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
            <span className="rounded bg-[#1B2330] px-1.5 py-0.5 font-semibold text-[#FACC15]">01</span>
            <span className="text-[#7E8B9E]">SURVIVAL FUNNEL · STEP DROP-OFF</span>
          </div>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#F3F6FA] sm:text-2xl">
            Where liquidity looks alive after trading stops
          </h2>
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
                className={`cursor-pointer rounded border px-2.5 py-1 font-mono-num text-xs transition ${
                  isActive
                    ? 'border-[#00C896] bg-[#00C896]/15 font-semibold text-[#00C896]'
                    : 'border-[#232B36] bg-[#11161D] text-[#C4CDD8] hover:border-[#313C4B] hover:text-[#F3F6FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Main Horizontal Funnel Visual (Recharts) */}
        <div className="min-w-0 lg:col-span-8">
          <div className="rounded-md border border-[#232B36] bg-[#11161D] p-3 sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-num text-[#C4CDD8]">
                Active slice: <strong className="text-[#F3F6FA]">{activeSummary.label}</strong> (n={activeSummary.n})
              </span>
              <span className="font-mono-num text-[11px] text-[#7E8B9E]">% of sampled cohort (0–100%)</span>
            </div>

            <div className="h-[248px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={248} minWidth={0}>
                <BarChart data={data} layout="vertical" margin={{ top: 6, right: 94, left: 4, bottom: 6 }} barCategoryGap={14}>
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#7E8B9E', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: '#232B36' }}
                    tickLine={{ stroke: '#232B36' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    width={102}
                    tick={{ fill: '#C4CDD8', fontSize: 12, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as FunnelDatum;
                      return (
                        <div className="max-w-[260px] rounded border border-[#313C4B] bg-[#0A0E14] p-3 text-xs shadow-xl">
                          <div className="font-semibold text-[#F3F6FA]">{d.stage}</div>
                          <div className="mt-1 font-mono-num text-sm font-bold" style={{ color: d.fill }}>
                            {d.pct}% ({d.count}/{activeSummary.n})
                          </div>
                          {d.dropFromPrevPp !== null && (
                            <div className="mt-0.5 font-mono-num text-[11px] text-[#FACC15]">
                              Step delta: {d.dropFromPrevPp > 0 ? `+${d.dropFromPrevPp}` : d.dropFromPrevPp} pp vs prior stage
                            </div>
                          )}
                          <p className="mt-1.5 text-[11px] leading-relaxed text-[#7E8B9E]">{d.note}</p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="pct" radius={[0, 4, 4, 0]} maxBarSize={36} isAnimationActive={false}>
                    {data.map((entry) => (
                      <Cell key={entry.stage} fill={entry.fill} />
                    ))}
                    <LabelList
                      dataKey="pct"
                      position="right"
                      formatter={(value) => {
                        const pctNum = typeof value === 'number' ? value : Number(value ?? 0);
                        const row = data.find((item) => item.pct === pctNum);
                        return row ? `${pctNum}% (${row.count})` : `${pctNum}%`;
                      }}
                      style={{
                        fill: '#F3F6FA',
                        fontSize: 12,
                        fontWeight: 600,
                        fontFamily: 'var(--font-mono)',
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Step-by-step drop-off rail */}
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#232B36] pt-3 sm:grid-cols-3">
              {data.slice(1).map((step) => (
                <div
                  key={step.stage}
                  className="flex items-center justify-between rounded border border-[#232B36] bg-[#151B24] px-3 py-2"
                >
                  <span className="text-[11px] text-[#7E8B9E]">{step.shortLabel}</span>
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      step.shortLabel === 'Survived' ? 'text-[#FACC15]' : 'text-[#C4CDD8]'
                    }`}
                  >
                    {step.dropFromPrevPp} pp
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Editorial Annotation Card: The Zombie Cliff */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-4">
          <div className="rounded-md border border-[#232B36] border-l-2 border-l-[#FACC15] bg-[#11161D] p-4">
            <div className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#FACC15]">
              LIQUID -&gt; TRADED CLIFF
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono-num text-4xl font-bold tracking-tight text-[#FFB224]">
                -{zombieDropPp} pp
              </span>
              <span className="font-mono-num text-xs text-[#7E8B9E]">illusion gap</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#C4CDD8]">
              In <strong className="text-[#F3F6FA]">{activeSummary.label}</strong>,{' '}
              <span className="font-mono-num font-semibold text-[#FFB224]">
                {activeSummary.zombieLiquidCount}/{activeSummary.n} ({activeSummary.zombieLiquidPct}%)
              </span>{' '}
              pools clear the <span className="font-mono-num">$1,000</span> reserve floor yet record{' '}
              <span className="font-mono-num text-[#F6465D]">$0</span> in 24h volume. Liquidity filters alone mistake
              idle virtual bonding curves for live markets.
            </p>
          </div>

          {/* 4-Cohort Mini Comparison Strip */}
          <div className="rounded-md border border-[#232B36] bg-[#11161D] p-3.5">
            <div className="mb-2.5 flex items-center justify-between text-[11px]">
              <span className="font-mono-num uppercase tracking-wider text-[#7E8B9E]">All 4 Cohorts</span>
              <span className="font-mono-num text-[#7E8B9E]">Survived / Zombie</span>
            </div>
            <div className="space-y-2">
              {snapshot.cohorts.map((c) => {
                const isCurrent = activeId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelect(c.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded border px-2.5 py-1.5 text-left transition ${
                      isCurrent
                        ? 'border-[#00C896]/60 bg-[#00C896]/10'
                        : 'border-[#232B36] bg-[#151B24] hover:border-[#313C4B]'
                    }`}
                  >
                    <span className="font-mono-num text-xs font-semibold text-[#F3F6FA]">
                      {c.label}
                      {c.id === '30d' && <span className="ml-1 text-[#FACC15]">*</span>}
                    </span>
                    <div className="flex items-center gap-3 font-mono-num text-xs">
                      <span className="text-[#00C896]">{c.survivedPct}%</span>
                      <span className="text-[#7E8B9E]">/</span>
                      <span className="text-[#FFB224]">{c.zombieLiquidPct}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] text-[#7E8B9E]">
              <span className="text-[#FACC15]">*</span> 30d reflects indexer pruning of dead curves, not token recovery.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
