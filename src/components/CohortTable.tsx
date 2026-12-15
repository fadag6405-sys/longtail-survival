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
    <section id="matrix" className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#232B36] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
            <span className="rounded bg-[#1B2330] px-1.5 py-0.5 font-semibold text-[#FACC15]">03</span>
            <span className="text-[#7E8B9E]">COHORT SURVIVAL MATRIX · PERCENT + COUNT</span>
          </div>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#F3F6FA] sm:text-2xl">
            Liquidity medians, zombie ratios, and DEX venue shift
          </h2>
        </div>

        {selectedCohort !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCohort('all')}
            className="w-fit cursor-pointer rounded border border-[#313C4B] bg-[#11161D] px-3 py-1 font-mono-num text-xs text-[#C4CDD8] transition hover:border-[#00C896] hover:text-[#F3F6FA]"
          >
            Clear cohort filter ({selectedCohort})
          </button>
        )}
      </div>

      {/* Desktop Matrix Table */}
      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#232B36] font-mono-num text-[11px] uppercase tracking-wider text-[#7E8B9E]">
              <th className="py-3 pr-4 font-medium">Cohort (Span)</th>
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
          <tbody className="divide-y divide-[#232B36]">
            {cohorts.map((c) => {
              const isSelected = selectedCohort === c.id;
              return (
                <tr
                  key={c.id}
                  onClick={() => onSelectCohort(isSelected ? 'all' : c.id)}
                  className={`cursor-pointer transition ${
                    isSelected ? 'bg-[#00C896]/10' : 'hover:bg-[#1B2330]/70'
                  }`}
                >
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-sm font-bold text-[#F3F6FA]">{c.label}</span>
                      {c.id === '30d' && <span className="font-mono-num text-[11px] text-[#FACC15]">*</span>}
                    </div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#7E8B9E]">
                      ~{fmtSpan(c.sampleSpanMinutes)} span
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num text-[#C4CDD8]">{c.n}</td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#F3F6FA]">{c.stillLiquidPct}%</div>
                    <div className="text-[10px] text-[#7E8B9E]">({c.stillLiquidCount}/{c.n})</div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#C4CDD8]">{c.stillTradedPct}%</div>
                    <div className="text-[10px] text-[#7E8B9E]">({c.stillTradedCount}/{c.n})</div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="inline-flex flex-col items-end rounded bg-[#00C896]/12 px-2 py-1">
                      <span className="font-bold text-[#00C896]">{c.survivedPct}%</span>
                      <span className="text-[10px] text-[#00C896]/80">({c.survivedCount}/{c.n})</span>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="inline-flex flex-col items-end rounded bg-[#FFB224]/12 px-2 py-1">
                      <span className="font-bold text-[#FFB224]">{c.zombieLiquidPct}%</span>
                      <span className="text-[10px] text-[#FFB224]/80">({c.zombieLiquidCount}/{c.n})</span>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#C4CDD8]">{c.activeSurvivedPct}%</div>
                    <div className="text-[10px] text-[#7E8B9E]">({c.activeSurvivedCount}/{c.n})</div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num">
                    <div className="font-semibold text-[#F3F6FA]">{fmtUsd(c.medianReserveUsd)}</div>
                    <div className="text-[10px] text-[#7E8B9E]">
                      {fmtUsd(c.p25ReserveUsd)}–{fmtUsd(c.p75ReserveUsd)}
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-right font-mono-num font-semibold text-[#F3F6FA]">
                    {fmtUsd(c.medianVolume24hUsd)}
                  </td>

                  <td className="py-3.5 pl-4 text-[11px] text-[#C4CDD8]">{topDexes(c)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile 390px Stacked Cards (zero horizontal overflow) */}
      <div className="mt-4 space-y-3 md:hidden">
        {cohorts.map((c) => {
          const isSelected = selectedCohort === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCohort(isSelected ? 'all' : c.id)}
              className={`block w-full rounded-md border p-3.5 text-left transition ${
                isSelected ? 'border-[#00C896] bg-[#00C896]/10' : 'border-[#232B36] bg-[#11161D]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-sm font-bold text-[#F3F6FA]">
                  {c.label} {c.id === '30d' ? '*' : ''}
                </span>
                <span className="font-mono-num text-[11px] text-[#7E8B9E]">
                  n={c.n} · ~{fmtSpan(c.sampleSpanMinutes)} span
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono-num">
                <div className="rounded bg-[#00C896]/12 p-2">
                  <div className="text-[10px] text-[#7E8B9E]">Survived</div>
                  <div className="text-sm font-bold text-[#00C896]">{c.survivedPct}%</div>
                  <div className="text-[10px] text-[#00C896]/80">({c.survivedCount}/{c.n})</div>
                </div>
                <div className="rounded bg-[#FFB224]/12 p-2">
                  <div className="text-[10px] text-[#7E8B9E]">Zombie</div>
                  <div className="text-sm font-bold text-[#FFB224]">{c.zombieLiquidPct}%</div>
                  <div className="text-[10px] text-[#FFB224]/80">({c.zombieLiquidCount}/{c.n})</div>
                </div>
                <div className="rounded bg-[#151B24] p-2">
                  <div className="text-[10px] text-[#7E8B9E]">Active &gt;=$100</div>
                  <div className="text-sm font-bold text-[#F3F6FA]">{c.activeSurvivedPct}%</div>
                  <div className="text-[10px] text-[#7E8B9E]">({c.activeSurvivedCount}/{c.n})</div>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#232B36] pt-2 font-mono-num text-[11px] text-[#C4CDD8]">
                <span>Med Liq: {fmtUsd(c.medianReserveUsd)}</span>
                <span>Med Vol: {fmtUsd(c.medianVolume24hUsd)}</span>
              </div>
              <div className="mt-1 text-[11px] text-[#7E8B9E]">{topDexes(c)}</div>
            </button>
          );
        })}
      </div>

      {/* Explicit Window Compression & Indexer Pruning Footnote */}
      <div className="mt-4 flex items-start gap-2 rounded border border-[#232B36] bg-[#11161D] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#C4CDD8]">
        <span className="mt-0.5 font-mono-num font-bold text-[#FACC15]">*</span>
        <p>
          <strong className="text-[#F3F6FA]">Window compression &amp; survivorship bias:</strong>{' '}
          <code className="font-mono-num text-[#F3F6FA]">sort=pool_created_at_desc</code> fills recent cohorts across
          minutes while 14d/30d span hours, and older dead curves prune out of active indexes while migrated AMMs
          (PumpSwap/Raydium/Meteora) persist. Click any row to filter the Pool Explorer below.
        </p>
      </div>
    </section>
  );
}
