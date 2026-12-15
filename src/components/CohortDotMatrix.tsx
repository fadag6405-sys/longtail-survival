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
  const ring = isSelected ? ' ring-2 ring-[#FFD21F] ring-offset-1 ring-offset-[#0E1622] scale-125 z-10' : '';
  if (status === 'survived') {
    return `lt-tile-bevel bg-[#00C896] hover:bg-[#33DBAE] hover:scale-130 hover:z-10${ring}`;
  }
  if (status === 'zombie_liquid') {
    return `lt-tile-bevel bg-[#FFB224] hover:bg-[#FFC75C] hover:scale-130 hover:z-10${ring}`;
  }
  if (status === 'micro_traded') {
    return `lt-tile-recess border border-[#F6465D] bg-[#F6465D]/25 hover:bg-[#F6465D]/60 hover:scale-130 hover:z-10${ring}`;
  }
  return `lt-tile-recess bg-[#F6465D]/72 hover:bg-[#F6465D] hover:scale-130 hover:z-10${ring}`;
}

function statusHumanLabel(status: SurvivalStatus): string {
  if (status === 'survived') return 'Survived (Liquid + Traded)';
  if (status === 'zombie_liquid') return 'Zombie Curve (>=$1k, $0 vol)';
  if (status === 'micro_traded') return 'Micro-traded (<$1k, >$0 vol)';
  return 'Dead (<$1k, $0 vol)';
}

export function CohortDotMatrix({ cohorts, pools, selectedPoolAddress, onSelectPool }: Props) {
  return (
    <Tooltip.Provider delayDuration={90}>
      <section id="unit-chart" className="lt-glass-panel rounded-[20px] border border-[#223149] p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-[#223149] pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
              <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
                02
              </span>
              <span className="text-[#94A3B8]">FIGURE 02 · UNIT FIELD · 1 SQUARE = 1 REAL SOLANA POOL</span>
            </div>
            <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#F4F7FB] sm:text-2xl">
              Every square is a sampled pool — click any square to inspect on-chain
            </h2>
          </div>

          {/* Square legend tokens matching the exact 10x10 unit field */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#00C896]" />
              Survived
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#FFB224]" />
              Zombie (&gt;=$1k, $0)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] border border-[#F6465D] bg-[#F6465D]/25" />
              Micro (&lt;$1k)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F6465D]/75" />
              Dead (&lt;$1k, $0)
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cohorts.map((cohort, colIdx) => {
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
                style={{ animationDelay: `${colIdx * 60}ms` }}
                className={`animate-dot-col lt-inner-card flex flex-col justify-between rounded-[14px] border p-4 ${
                  cohort.id === '7d' ? 'border-[#FFB224]/60' : 'border-[#223149]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-base font-bold text-[#F4F7FB]">{cohort.label}</span>
                      {cohort.id === '7d' && (
                        <span className="rounded-full bg-[#FFB224]/15 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#FFB224]">
                          CORE CLIFF
                        </span>
                      )}
                      {cohort.id === '30d' && (
                        <span className="rounded-full bg-[#FFD21F]/15 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#FFD21F]">
                          PRUNED*
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-[11px] text-[#94A3B8]">n={cohort.n}</span>
                  </div>

                  {/* Proportional summary counters with BOTH % and exact count */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-[10px] border border-[#223149] bg-[#070B12]/75 p-2 font-mono-num text-[11px]">
                    <div>
                      <div className="text-[10px] text-[#94A3B8]">Survived</div>
                      <div className="font-semibold text-[#00C896]">
                        {cohort.survivedPct}%{' '}
                        <span className="text-[10px] font-normal text-[#94A3B8]">({cohort.survivedCount})</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#94A3B8]">Zombie</div>
                      <div className="font-semibold text-[#FFB224]">
                        {cohort.zombieLiquidPct}%{' '}
                        <span className="text-[10px] font-normal text-[#94A3B8]">({cohort.zombieLiquidCount})</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#94A3B8]">Fragile</div>
                      <div className="font-semibold text-[#F6465D]">
                        {fragilePct}%{' '}
                        <span className="text-[10px] font-normal text-[#94A3B8]">({fragileCount})</span>
                      </div>
                    </div>
                  </div>

                  {/* 10-column unit grid (10x10 = 100 pools at default pages=5) */}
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
                              className={`relative mx-auto aspect-square w-full max-w-[18px] cursor-pointer rounded-[3px] transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${dotStyle(
                                pool.status,
                                isSelected,
                              )}`}
                            />
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content
                              sideOffset={6}
                              className="z-50 max-w-[240px] rounded border border-[#313C4B] bg-[#0A0E14] px-3 py-2 text-xs text-[#F8FAFC] shadow-2xl"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate font-semibold">
                                  {pool.baseSymbol} / {pool.quoteSymbol}
                                </span>
                                <span className="font-mono-num text-[10px] text-[#94A3B8]">{pool.dexName}</span>
                              </div>
                              <div className="mt-1 font-mono-num text-[11px] text-[#CBD5E1]">
                                Reserve: <span className="text-[#F8FAFC]">{fmtUsdCompact(pool.reserveUsd)}</span> · 24h
                                Vol:{' '}
                                <span className={pool.volume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'}>
                                  {fmtUsdCompact(pool.volume24hUsd)}
                                </span>
                              </div>
                              <div className="mt-1 text-[10px] text-[#94A3B8]">
                                {statusHumanLabel(pool.status)} · Click to audit on-chain
                              </div>
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#223149] pt-2.5 font-mono-num text-[10px] text-[#94A3B8]">
                  <span>
                    {cohort.survivedCount}/{cohort.n} alive · {cohort.zombieLiquidCount} zombie
                  </span>
                  <span>~{cohort.sampleSpanMinutes}m span</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Cross-sectional editorial figure caption */}
        <p className="mt-4 border-t border-[#223149] pt-3 font-mono-num text-[11px] leading-relaxed text-[#94A3B8]">
          <strong className="text-[#CBD5E1]">Figure 02 note:</strong> Cross-sectional age cohorts — each 10×10 block
          samples an independent set of pools created within that age window, not the same 100 launches followed over
          time. Hover for pool stats or click any square to open its live on-chain drawer.
        </p>
      </section>
    </Tooltip.Provider>
  );
}
