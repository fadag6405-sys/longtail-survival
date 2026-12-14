'use client';

import type { CohortId, CohortSummary, DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
  selectedCohort: CohortId | 'all';
  onSelectCohort: (id: CohortId | 'all') => void;
}

export function SurvivalFunnel({ snapshot, selectedCohort, onSelectCohort }: Props) {
  const active: Pick<
    CohortSummary,
    | 'n'
    | 'stillLiquidCount'
    | 'stillLiquidPct'
    | 'stillTradedCount'
    | 'stillTradedPct'
    | 'survivedCount'
    | 'survivedPct'
    | 'zombieLiquidCount'
    | 'zombieLiquidPct'
    | 'activeSurvivedCount'
    | 'activeSurvivedPct'
  > =
    selectedCohort === 'all'
      ? snapshot.overall
      : (snapshot.cohorts.find((c) => c.id === selectedCohort) ?? snapshot.overall);

  const selectedLabel =
    selectedCohort === 'all'
      ? `All 4 Cohorts Combined (n=${active.n})`
      : `${snapshot.cohorts.find((c) => c.id === selectedCohort)?.targetAgeLabel ?? selectedCohort} (n=${active.n})`;

  const nSafe = Math.max(1, active.n);
  const wTotal = 680;
  const maxBar = 520;

  const stages = [
    {
      label: '1. Sampled Cohort Pools',
      sub: 'Indexed Solana pools in window',
      count: active.n,
      pct: 100,
      width: maxBar,
      color: '#3f495a',
      textColor: '#ece8df',
    },
    {
      label: '2. Still Liquid (Reserve >= $1,000)',
      sub: 'Includes virtual curve reserves',
      count: active.stillLiquidCount,
      pct: active.stillLiquidPct,
      width: Math.max(12, Math.round((active.stillLiquidCount / nSafe) * maxBar)),
      color: '#5d6b82',
      textColor: '#ece8df',
    },
    {
      label: '3. Still Traded (24h Vol > $0)',
      sub: 'Excludes stagnant 0-vol curves',
      count: active.stillTradedCount,
      pct: active.stillTradedPct,
      width: Math.max(12, Math.round((active.stillTradedCount / nSafe) * maxBar)),
      color: '#e86a42',
      textColor: '#ece8df',
    },
    {
      label: '4. Survived (Liquid AND Traded)',
      sub: 'Locked primary survival bar',
      count: active.survivedCount,
      pct: active.survivedPct,
      width: Math.max(12, Math.round((active.survivedCount / nSafe) * maxBar)),
      color: '#2dc98a',
      textColor: '#2dc98a',
    },
  ];

  const zombieWidth = Math.max(8, Math.round((active.zombieLiquidCount / nSafe) * maxBar));
  const activeFlowWidth = Math.max(8, Math.round((active.activeSurvivedCount / nSafe) * maxBar));

  return (
    <section className="rounded-lg border border-[#252c37] bg-[#12161c] p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-[#252c37] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#e86a42]">
            Stage-by-Stage Attrition
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#ece8df]">
            Solana Long-Tail Survival Funnel
          </h2>
          <p className="mt-0.5 text-xs text-[#98a2b3]">{selectedLabel}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectCohort('all')}
            className={`cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium transition ${
              selectedCohort === 'all'
                ? 'bg-[#e86a42] text-[#0b0d10]'
                : 'border border-[#252c37] bg-[#171c24] text-[#98a2b3] hover:border-[#343d4b] hover:text-[#ece8df]'
            }`}
          >
            All (n={snapshot.totalSampled})
          </button>
          {snapshot.cohorts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCohort(c.id)}
              className={`cursor-pointer rounded px-2.5 py-1.5 font-mono-num text-xs font-medium transition ${
                selectedCohort === c.id
                  ? 'bg-[#e86a42] text-[#0b0d10]'
                  : 'border border-[#252c37] bg-[#171c24] text-[#98a2b3] hover:border-[#343d4b] hover:text-[#ece8df]'
              }`}
            >
              {c.label} ({c.survivedPct}%)
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_290px]">
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${wTotal} 285`}
            className="h-auto w-full min-w-[460px]"
            role="img"
            aria-label={`Survival funnel for ${selectedLabel}`}
          >
            {stages.map((s, idx) => {
              const y = idx * 66 + 10;
              return (
                <g key={s.label}>
                  <text x="0" y={y + 13} fill="#ece8df" fontSize="12" fontWeight="600">
                    {s.label}
                  </text>
                  <text x="0" y={y + 28} fill="#98a2b3" fontSize="10.5">
                    {s.sub}
                  </text>
                  <rect x="0" y={y + 35} width={maxBar} height="16" rx="2" fill="#1a2029" />
                  <rect x="0" y={y + 35} width={s.width} height="16" rx="2" fill={s.color} />
                  <text
                    x={maxBar + 16}
                    y={y + 47}
                    fill={s.textColor}
                    fontSize="13"
                    fontWeight="600"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {s.pct}% ({s.count}/{active.n})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded border border-[#252c37] bg-[#0e1217] p-4">
          <div>
            <p className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#e3b341]">
              Diagnostic Split
            </p>
            <h3 className="mt-1 text-sm font-semibold text-[#ece8df]">
              Why Liquidity Alone Misleads
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#98a2b3]">
              Pump.fun bonding curves retain ~$1.2k–$1.5k reported virtual reserve even after trading stops completely.
            </p>
          </div>

          <div className="space-y-3 border-t border-[#252c37] pt-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#e3b341]">Zombie Curves (&gt;=$1k, $0 vol)</span>
                <span className="font-mono-num font-semibold text-[#e3b341]">
                  {active.zombieLiquidPct}% ({active.zombieLiquidCount})
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-[#1a2029]">
                <div
                  className="h-full bg-[#e3b341]"
                  style={{ width: `${Math.min(100, (zombieWidth / maxBar) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#2dc98a]">Active Sensitivity (&gt;=$100 vol)</span>
                <span className="font-mono-num font-semibold text-[#2dc98a]">
                  {active.activeSurvivedPct}% ({active.activeSurvivedCount})
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-[#1a2029]">
                <div
                  className="h-full bg-[#2dc98a]"
                  style={{ width: `${Math.min(100, (activeFlowWidth / maxBar) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#252c37] pt-2.5 text-[11px] text-[#98a2b3]">
            Locked rule: <span className="text-[#ece8df]">Reserve &gt;= $1,000 AND 24h Vol &gt; $0</span>
          </div>
        </div>
      </div>
    </section>
  );
}
