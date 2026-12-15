'use client';

import type { CohortId, CohortSummary } from '@/lib/types';

interface Props {
  cohorts: CohortSummary[];
  selectedCohort: CohortId | 'all';
  onSelectCohort: (cohort: CohortId | 'all') => void;
}

function fmtUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}k`;
  if (v >= 1) return `$${v.toFixed(0)}`;
  if (v > 0) return `$${v.toFixed(2)}`;
  return '$0';
}

function fmtSpan(mins: number): string {
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${mins}m`;
}

function topDexes(c: CohortSummary): string {
  return c.dexBreakdown
    .slice(0, 2)
    .map((d) => `${d.dexName} ${d.pct}%`)
    .join(' · ');
}

export function CohortTable({ cohorts, selectedCohort, onSelectCohort }: Props) {
  return (
    <section id="matrix" className="lt-glass-panel rounded-[20px] border border-[#223149] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#223149] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
            <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
              03
            </span>
            <span className="text-[#94A3B8]">FIGURE 03 · COHORT SURVIVAL MATRIX · PERCENT + COUNT</span>
          </div>
          <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#F4F7FB] sm:text-2xl">
            Liquidity medians, zombie ratios, and DEX venue shift
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {selectedCohort !== 'all' ? (
            <button
              type="button"
              onClick={() => onSelectCohort('all')}
              className="w-fit cursor-pointer rounded-full border border-[#00C896]/50 bg-[#00C896]/12 px-3 py-1 font-mono-num text-xs font-medium text-[#00C896] transition hover:bg-[#00C896] hover:text-[#070B12]"
            >
              Clear filter: {selectedCohort} ×
            </button>
          ) : (
            <span className="hidden font-mono-num text-[11px] text-[#94A3B8] sm:inline">
              Click any cohort row to filter Explorer
            </span>
          )}
        </div>
      </div>

      {/* Desktop Matrix Table (DeFiLlama-grade tabular hierarchy + inline micro-bars) */}
      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#223149] font-mono-num text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <th className="py-3 pr-4 pl-2 font-medium">Cohort (Span)</th>
              <th className="px-3 py-3 text-right font-medium">n</th>
              <th className="px-3 py-3 text-right font-medium">Liquid &gt;=$1k</th>
              <th className="px-3 py-3 text-right font-medium">Traded &gt;$0</th>
              <th className="px-3 py-3 text-right font-medium text-[#00C896]">Survived</th>
              <th className="px-3 py-3 text-right font-medium text-[#FFB224]">Zombie ($0)</th>
              <th className="px-3 py-3 text-right font-medium">Active &gt;=$100</th>
              <th className="px-3 py-3 text-right font-medium">Med Reserve (p25–p75)</th>
              <th className="px-3 py-3 text-right font-medium">Med 24h Vol</th>
              <th className="py-3 pl-4 font-medium">Top Venues</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#223149]">
            {cohorts.map((c) => {
              const isSelected = selectedCohort === c.id;
              const isCoreCliff = c.id === '7d';
              return (
                <tr
                  key={c.id}
                  onClick={() => onSelectCohort(isSelected ? 'all' : c.id)}
                  className={`cursor-pointer transition ${
                    isSelected
                      ? 'bg-[#00C896]/10'
                      : isCoreCliff
                        ? 'bg-[#FFB224]/[0.05] hover:bg-[#FFB224]/[0.09]'
                        : 'hover:bg-[#131E2E]/85'
                  }`}
                >
                  <td
                    className={`py-3.5 pr-4 pl-2.5 ${
                      isSelected
                        ? 'border-l-2 border-l-[#00C896]'
                        : isCoreCliff
                          ? 'border-l-2 border-l-[#FFB224]'
                          : 'border-l-2 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-sm font-bold text-[#F8FAFC]">{c.label}</span>
                      {isCoreCliff && (
                        <span className="rounded bg-[#FFB224]/15 px-1.5 py-0.5 font-mono-num text-[9px] font-semibold text-[#FFB224]">
                          CORE CLIFF
                        </span>
                      )}
                      {c.id === '30d' && <span className="font-mono-num text-[11px] font-bold text-[#FACC15]">*</span>}
                      {isSelected && (
                        <span className="rounded bg-[#00C896]/15 px-1.5 py-0.5 font-mono-num text-[9px] font-semibold text-[#00C896]">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#94A3B8]">
                      ~{fmtSpan(c.sampleSpanMinutes)} span
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num text-[#CBD5E1]">{c.n}</td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#F8FAFC]">{c.stillLiquidPct}%</div>
                    <div className="text-[10px] text-[#94A3B8]">({c.stillLiquidCount}/{c.n})</div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#CBD5E1]">{c.stillTradedPct}%</div>
                    <div className="text-[10px] text-[#94A3B8]">({c.stillTradedCount}/{c.n})</div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="inline-flex min-w-[78px] flex-col items-end rounded bg-[#00C896]/12 px-2 py-1.5">
                      <span className="font-bold text-[#00C896]">{c.survivedPct}%</span>
                      <span className="text-[10px] text-[#00C896]/85">({c.survivedCount}/{c.n})</span>
                      <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-[#0A0E14]/80">
                        <div
                          className="h-full rounded-full bg-[#00C896]"
                          style={{ width: `${Math.min(100, c.survivedPct)}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="inline-flex min-w-[78px] flex-col items-end rounded bg-[#FFB224]/12 px-2 py-1.5">
                      <span className="font-bold text-[#FFB224]">{c.zombieLiquidPct}%</span>
                      <span className="text-[10px] text-[#FFB224]/85">({c.zombieLiquidCount}/{c.n})</span>
                      <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-[#0A0E14]/80">
                        <div
                          className="h-full rounded-full bg-[#FFB224]"
                          style={{ width: `${Math.min(100, c.zombieLiquidPct)}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#CBD5E1]">{c.activeSurvivedPct}%</div>
                    <div className="text-[10px] text-[#94A3B8]">({c.activeSurvivedCount}/{c.n})</div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#F8FAFC]">{fmtUsd(c.medianReserveUsd)}</div>
                    <div className="text-[10px] text-[#94A3B8]">
                      {fmtUsd(c.p25ReserveUsd)}–{fmtUsd(c.p75ReserveUsd)}
                    </div>
                  </td>

                  <td
                    className={`px-3 py-3.5 text-right font-mono-num font-semibold ${
                      c.medianVolume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'
                    }`}
                  >
                    {fmtUsd(c.medianVolume24hUsd)}
                  </td>

                  <td className="py-3.5 pl-4 text-[11px] text-[#CBD5E1]">{topDexes(c)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile 390px Stacked Cards (full Liquid/Traded/Survived/Zombie/Active parity, zero overflow) */}
      <div className="mt-4 space-y-3 md:hidden">
        {cohorts.map((c) => {
          const isSelected = selectedCohort === c.id;
          const isCoreCliff = c.id === '7d';
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCohort(isSelected ? 'all' : c.id)}
              className={`lt-inner-card block w-full rounded-[14px] border p-3.5 text-left transition ${
                isSelected
                  ? 'border-[#00C896] bg-[#00C896]/10'
                  : isCoreCliff
                    ? 'border-[#FFB224]/60'
                    : 'border-[#223149]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num text-sm font-bold text-[#F8FAFC]">
                    {c.label}
                    {c.id === '30d' && <span className="ml-0.5 text-[#FACC15]">*</span>}
                  </span>
                  {isCoreCliff && (
                    <span className="rounded bg-[#FFB224]/15 px-1.5 py-0.5 font-mono-num text-[9px] font-semibold text-[#FFB224]">
                      CORE CLIFF
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-[11px] text-[#94A3B8]">
                  n={c.n} · ~{fmtSpan(c.sampleSpanMinutes)}
                </span>
              </div>

              {/* Liquid vs Traded baseline strip (consistent 2-row alignment) */}
              <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                <div className="rounded border border-[#232B36] bg-[#151B24] px-2.5 py-1.5">
                  <div className="text-[10px] text-[#94A3B8]">Liquid &gt;=$1k</div>
                  <div className="mt-0.5 font-semibold text-[#F8FAFC]">
                    {c.stillLiquidPct}% <span className="text-[10px] font-normal text-[#94A3B8]">({c.stillLiquidCount}/{c.n})</span>
                  </div>
                </div>
                <div className="rounded border border-[#232B36] bg-[#151B24] px-2.5 py-1.5">
                  <div className="text-[10px] text-[#94A3B8]">Traded &gt;$0</div>
                  <div className="mt-0.5 font-semibold text-[#CBD5E1]">
                    {c.stillTradedPct}% <span className="text-[10px] font-normal text-[#94A3B8]">({c.stillTradedCount}/{c.n})</span>
                  </div>
                </div>
              </div>

              {/* Primary Survived / Zombie / Active trio */}
              <div className="mt-2 grid grid-cols-3 gap-2 font-mono-num">
                <div className="rounded bg-[#00C896]/12 p-2">
                  <div className="text-[10px] text-[#94A3B8]">Survived</div>
                  <div className="text-sm font-bold text-[#00C896]">{c.survivedPct}%</div>
                  <div className="text-[10px] text-[#00C896]/85">({c.survivedCount}/{c.n})</div>
                </div>
                <div className="rounded bg-[#FFB224]/12 p-2">
                  <div className="text-[10px] text-[#94A3B8]">Zombie</div>
                  <div className="text-sm font-bold text-[#FFB224]">{c.zombieLiquidPct}%</div>
                  <div className="text-[10px] text-[#FFB224]/85">({c.zombieLiquidCount}/{c.n})</div>
                </div>
                <div className="rounded bg-[#151B24] p-2">
                  <div className="text-[10px] text-[#94A3B8]">Active &gt;=$100</div>
                  <div className="text-sm font-bold text-[#F8FAFC]">{c.activeSurvivedPct}%</div>
                  <div className="text-[10px] text-[#94A3B8]">({c.activeSurvivedCount}/{c.n})</div>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#232B36] pt-2 font-mono-num text-[11px] text-[#CBD5E1]">
                <span>Med Liq: {fmtUsd(c.medianReserveUsd)}</span>
                <span className={c.medianVolume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'}>
                  Med Vol: {fmtUsd(c.medianVolume24hUsd)}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#94A3B8]">{topDexes(c)}</div>
            </button>
          );
        })}
      </div>

      {/* Explicit Window Compression & Indexer Pruning Footnote */}
      <div className="mt-4 flex items-start gap-2 rounded-[12px] border border-[#223149] bg-[#070B12]/75 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#CBD5E1]">
        <span className="mt-0.5 font-mono-num font-bold text-[#FFD21F]">*</span>
        <p>
          <strong className="text-[#F4F7FB]">Window compression &amp; survivorship bias:</strong>{' '}
          <code className="font-mono-num text-[#F4F7FB]">sort=pool_created_at_desc</code> fills recent cohorts across
          minutes while 14d/30d span hours, and older dead curves prune out of active indexes while migrated AMMs
          (PumpSwap/Raydium/Meteora) persist. Click any row to filter the Pool Explorer below.
        </p>
      </div>
    </section>
  );
}
