'use client';

import * as Tooltip from '@radix-ui/react-tooltip';
import type { CohortSummary, PoolRecord, SurvivalStatus } from '@/lib/types';

interface Props {
  cohorts: CohortSummary[];
  pools: PoolRecord[];
  selectedPoolAddress: string | null;
  onSelectPool: (pool: PoolRecord) => void;
}

const STATUS_ORDER: Record<SurvivalStatus, number> = {
  survived: 0,
  zombie_liquid: 1,
  micro_traded: 2,
  dead: 3,
};

function fmtUsdCompact(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}k`;
  return `$${Math.round(v)}`;
}

function dotStyle(status: SurvivalStatus, isSelected: boolean): string {
  const ring = isSelected ? ' ring-2 ring-[#FACC15] ring-offset-1 ring-offset-[#11161D] scale-125' : '';
  if (status === 'survived') {
    return `bg-[#00C896] hover:bg-[#33DBAE]${ring}`;
  }
  if (status === 'zombie_liquid') {
    return `bg-[#FFB224] hover:bg-[#FFC75C]${ring}`;
  }
  if (status === 'micro_traded') {
    return `border border-[#F6465D] bg-[#F6465D]/30 hover:bg-[#F6465D]/60${ring}`;
  }
  return `bg-[#F6465D]/75 hover:bg-[#F6465D]${ring}`;
}

function statusHumanLabel(status: SurvivalStatus): string {
  if (status === 'survived') return 'Survived (Liquid + Traded)';
  if (status === 'zombie_liquid') return 'Zombie Curve (>=$1k, $0 vol)';
  if (status === 'micro_traded') return 'Micro-traded (<$1k, >$0 vol)';
  return 'Dead (<$1k, $0 vol)';
}

export function CohortDotMatrix({ cohorts, pools, selectedPoolAddress, onSelectPool }: Props) {
  return (
    <Tooltip.Provider delayDuration={100}>
      <section id="unit-chart" className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-[#232B36] pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
              <span className="rounded bg-[#1B2330] px-1.5 py-0.5 font-semibold text-[#FACC15]">02</span>
              <span className="text-[#7E8B9E]">UNIT FIELD · 1 DOT = 1 REAL SOLANA POOL</span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#F3F6FA] sm:text-2xl">
              Every dot is a sampled pool — click any dot to inspect on-chain
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#C4CDD8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00C896]" />
              Survived
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FFB224]" />
              Zombie (&gt;=$1k, $0 vol)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F6465D]/80" />
              Fragile / Dead (&lt;$1k)
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cohorts.map((cohort) => {
            const cohortPools = pools
              .filter((p) => p.cohortId === cohort.id)
              .sort((a, b) => {
                const diff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
                if (diff !== 0) return diff;
                return b.volume24hUsd - a.volume24hUsd || b.reserveUsd - a.reserveUsd;
              });

            const fragileCount = cohort.microTradedCount + cohort.deadCount;
            const fragilePct = cohort.n > 0 ? Number(((fragileCount / cohort.n) * 100).toFixed(1)) : 0;

            return (
              <div
                key={cohort.id}
                className={`flex flex-col justify-between rounded-md border p-4 ${
                  cohort.id === '7d'
                    ? 'border-[#FFB224]/45 bg-[#11161D]'
                    : 'border-[#232B36] bg-[#11161D]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-base font-bold text-[#F3F6FA]">{cohort.label}</span>
                      {cohort.id === '7d' && (
                        <span className="rounded bg-[#FFB224]/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#FFB224]">
                          CORE CLIFF
                        </span>
                      )}
                      {cohort.id === '30d' && (
                        <span className="rounded bg-[#FACC15]/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#FACC15]">
                          PRUNED*
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-[11px] text-[#7E8B9E]">n={cohort.n}</span>
                  </div>

                  {/* Proportional summary counters */}
                  <div className="mt-2 grid grid-cols-3 gap-1.5 rounded border border-[#232B36] bg-[#151B24] p-2 font-mono-num text-[11px]">
                    <div>
                      <div className="text-[10px] text-[#7E8B9E]">Survived</div>
                      <div className="font-semibold text-[#00C896]">{cohort.survivedPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#7E8B9E]">Zombie</div>
                      <div className="font-semibold text-[#FFB224]">{cohort.zombieLiquidPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#7E8B9E]">Fragile</div>
                      <div className="font-semibold text-[#F6465D]">{fragilePct}%</div>
                    </div>
                  </div>

                  {/* 10-column unit grid (10x10 = 100 dots at default pages=5) */}
                  <div
                    className="mt-3.5 grid grid-cols-10 gap-1.5"
                    role="list"
                    aria-label={`${cohort.label} cohort pool dots`}
                  >
                    {cohortPools.map((pool) => {
                      const isSelected = selectedPoolAddress === pool.address;
                      return (
                        <Tooltip.Root key={pool.id}>
                          <Tooltip.Trigger asChild>
                            <button
                              type="button"
                              onClick={() => onSelectPool(pool)}
                              aria-label={`${pool.baseSymbol} (${cohort.label}): ${statusHumanLabel(pool.status)}, reserve ${fmtUsdCompact(pool.reserveUsd)}, 24h volume ${fmtUsdCompact(pool.volume24hUsd)}`}
                              className={`mx-auto aspect-square w-full max-w-[18px] cursor-pointer rounded-[3px] transition-transform focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${dotStyle(
                                pool.status,
                                isSelected,
                              )}`}
                            />
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content
                              sideOffset={6}
                              className="z-50 max-w-[230px] rounded border border-[#313C4B] bg-[#0A0E14] px-3 py-2 text-xs text-[#F3F6FA] shadow-2xl"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate font-semibold">{pool.baseSymbol} / {pool.quoteSymbol}</span>
                                <span className="font-mono-num text-[10px] text-[#7E8B9E]">{pool.dexName}</span>
                              </div>
                              <div className="mt-1 font-mono-num text-[11px] text-[#C4CDD8]">
                                Reserve: <span className="text-[#F3F6FA]">{fmtUsdCompact(pool.reserveUsd)}</span> · 24h Vol:{' '}
                                <span className={pool.volume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'}>
                                  {fmtUsdCompact(pool.volume24hUsd)}
                                </span>
                              </div>
                              <div className="mt-1 text-[10px] text-[#7E8B9E]">{statusHumanLabel(pool.status)} · Click for drill-down</div>
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#232B36] pt-2.5 font-mono-num text-[10px] text-[#7E8B9E]">
                  <span>
                    {cohort.survivedCount}/{cohort.n} alive · {cohort.zombieLiquidCount} zombie
                  </span>
                  <span>~{cohort.sampleSpanMinutes}m span</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </Tooltip.Provider>
  );
}
