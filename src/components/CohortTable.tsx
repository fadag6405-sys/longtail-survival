'use client';

import type { CohortId, CohortSummary } from '@/lib/types';

interface Props {
  cohorts: CohortSummary[];
  selectedCohort: CohortId | 'all';
  onSelectCohort: (id: CohortId | 'all') => void;
}

function fmtUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(2)}k`;
  return `$${v.toFixed(0)}`;
}

function fmtSpan(mins: number): string {
  if (mins < 60) return `~${mins}m span`;
  return `~${(mins / 60).toFixed(1)}h span`;
}

export function CohortTable({ cohorts, selectedCohort, onSelectCohort }: Props) {
  return (
    <section className="rounded-lg border border-[#252c37] bg-[#12161c] p-5 sm:p-6">
      <div className="flex flex-col gap-2 border-b border-[#252c37] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#e86a42]">
            Age-Stratified Benchmarks
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#ece8df]">
            Cohort Survival &amp; DEX Mix Table
          </h2>
        </div>
        <p className="text-xs text-[#98a2b3]">
          Click a cohort row to filter the funnel and pool explorer. Notice Pump.fun drops while PumpSwap/AMM rises in 30d.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#252c37] text-[11px] uppercase tracking-wider text-[#98a2b3]">
              <th className="py-2.5 pr-4 font-medium">Cohort</th>
              <th className="py-2.5 px-3 font-medium">n</th>
              <th className="py-2.5 px-3 font-medium">Still Liquid (&gt;=$1k)</th>
              <th className="py-2.5 px-3 font-medium">Still Traded (Vol &gt;$0)</th>
              <th className="py-2.5 px-3 font-medium text-[#2dc98a]">Survived</th>
              <th className="py-2.5 px-3 font-medium text-[#e3b341]">Zombie Curves</th>
              <th className="py-2.5 px-3 font-medium">Active (&gt;=$100)</th>
              <th className="py-2.5 px-3 font-medium">Med Reserve (p25–p75)</th>
              <th className="py-2.5 pl-3 font-medium">Top DEX Mix</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e242e]">
            {cohorts.map((c) => {
              const isSelected = selectedCohort === c.id;
              const topTwoDex = c.dexBreakdown.slice(0, 2);
              return (
                <tr
                  key={c.id}
                  onClick={() => onSelectCohort(isSelected ? 'all' : c.id)}
                  className={`cursor-pointer transition ${
                    isSelected ? 'bg-[#e86a42]/10' : 'hover:bg-[#171c24]'
                  }`}
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${
                          isSelected ? 'bg-[#e86a42]' : 'bg-[#3f495a]'
                        }`}
                      />
                      <div>
                        <div className="font-mono-num font-semibold text-[#ece8df]">{c.label}</div>
                        <div className="text-[11px] text-[#98a2b3]">{fmtSpan(c.sampleSpanMinutes)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-[#ece8df]">{c.n}</td>
                  <td className="py-3 px-3 font-mono-num text-[#ece8df]">
                    {c.stillLiquidPct}%{' '}
                    <span className="text-[#98a2b3]">({c.stillLiquidCount})</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-[#ece8df]">
                    {c.stillTradedPct}%{' '}
                    <span className="text-[#98a2b3]">({c.stillTradedCount})</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num font-semibold text-[#2dc98a]">
                    {c.survivedPct}%{' '}
                    <span className="font-normal text-[#2dc98a]/80">({c.survivedCount})</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-[#e3b341]">
                    {c.zombieLiquidPct}%{' '}
                    <span className="text-[#98a2b3]">({c.zombieLiquidCount})</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-[#ece8df]">
                    {c.activeSurvivedPct}%{' '}
                    <span className="text-[#98a2b3]">({c.activeSurvivedCount})</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-[#ece8df]">
                    <div>{fmtUsd(c.medianReserveUsd)}</div>
                    <div className="text-[11px] text-[#98a2b3]">
                      {fmtUsd(c.p25ReserveUsd)}–{fmtUsd(c.p75ReserveUsd)}
                    </div>
                  </td>
                  <td className="py-3 pl-3">
                    <div className="flex flex-wrap gap-1.5">
                      {topTwoDex.map((d) => (
                        <span
                          key={d.dexId}
                          className="rounded border border-[#252c37] bg-[#0e1217] px-1.5 py-0.5 font-mono-num text-[11px] text-[#ece8df]"
                        >
                          {d.dexId}: {d.pct}%
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
