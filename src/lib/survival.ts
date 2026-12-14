import type { CohortId, CohortSpec, CohortSummary, DexCount, PoolRecord, SurvivalDefinition, SurvivalStatus } from './types';

export const LOCKED_DEFINITION: SurvivalDefinition = {
  stillLiquidMinReserveUsd: 1000,
  stillTradedMinVolume24hUsd: 0,
  activeFlowMinVolume24hUsd: 100,
  ruleSummary: 'Survived = Reserve >= $1,000 AND 24h Volume > $0 (separates active pools from zero-volume virtual bonding curves).',
};

export const COHORT_SPECS: CohortSpec[] = [
  { id: '0-1d', label: '0–1d', targetAgeLabel: '0–24h launch cohort', minHours: 0, maxHours: 24 },
  { id: '7d', label: '7d', targetAgeLabel: '7d age window (156–180h)', minHours: 156, maxHours: 180 },
  { id: '14d', label: '14d', targetAgeLabel: '14d age window (324–348h)', minHours: 324, maxHours: 348 },
  { id: '30d', label: '30d', targetAgeLabel: '30d age window (696–744h)', minHours: 696, maxHours: 744 },
];

export function classifyPool(
  reserveUsd: number,
  volume24hUsd: number,
  def: SurvivalDefinition = LOCKED_DEFINITION,
): {
  stillLiquid: boolean;
  stillTraded: boolean;
  survived: boolean;
  activeSurvived: boolean;
  status: SurvivalStatus;
} {
  const safeReserve = Number.isFinite(reserveUsd) ? Math.max(0, reserveUsd) : 0;
  const safeVol = Number.isFinite(volume24hUsd) ? Math.max(0, volume24hUsd) : 0;
  const stillLiquid = safeReserve >= def.stillLiquidMinReserveUsd;
  const stillTraded = safeVol > def.stillTradedMinVolume24hUsd;
  const survived = stillLiquid && stillTraded;
  const activeSurvived = stillLiquid && safeVol >= def.activeFlowMinVolume24hUsd;

  let status: SurvivalStatus = 'dead';
  if (survived) status = 'survived';
  else if (stillLiquid && !stillTraded) status = 'zombie_liquid';
  else if (!stillLiquid && stillTraded) status = 'micro_traded';

  return { stillLiquid, stillTraded, survived, activeSurvived, status };
}

export function pct(count: number, total: number): number {
  if (total <= 0) return 0;
  return Number(((count / total) * 100).toFixed(1));
}

export function percentile(sortedAsc: number[], ratio: number): number {
  if (sortedAsc.length === 0) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = (sortedAsc.length - 1) * ratio;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

export function formatCohortId(id: string): CohortId {
  if (id === '0-1d' || id === '7d' || id === '14d' || id === '30d') return id;
  return '0-1d';
}

export function summarizeCohort(spec: CohortSpec, pools: PoolRecord[]): CohortSummary {
  const n = pools.length;
  const reserves = pools.map((p) => p.reserveUsd).sort((a, b) => a - b);
  const volumes = pools.map((p) => p.volume24hUsd).sort((a, b) => a - b);

  let stillLiquidCount = 0;
  let stillTradedCount = 0;
  let survivedCount = 0;
  let zombieLiquidCount = 0;
  let microTradedCount = 0;
  let deadCount = 0;
  let activeSurvivedCount = 0;

  const dexMap = new Map<string, { dexName: string; count: number }>();
  let minCreatedMs = Infinity;
  let maxCreatedMs = -Infinity;

  for (const p of pools) {
    if (p.stillLiquid) stillLiquidCount++;
    if (p.stillTraded) stillTradedCount++;
    if (p.survived) survivedCount++;
    if (p.activeSurvived) activeSurvivedCount++;
    if (p.status === 'zombie_liquid') zombieLiquidCount++;
    else if (p.status === 'micro_traded') microTradedCount++;
    else if (p.status === 'dead') deadCount++;

    const prev = dexMap.get(p.dexId);
    if (prev) prev.count++;
    else dexMap.set(p.dexId, { dexName: p.dexName, count: 1 });

    const ms = Date.parse(p.createdAt);
    if (Number.isFinite(ms)) {
      if (ms < minCreatedMs) minCreatedMs = ms;
      if (ms > maxCreatedMs) maxCreatedMs = ms;
    }
  }

  const dexBreakdown: DexCount[] = [...dexMap.entries()]
    .map(([dexId, info]) => ({
      dexId,
      dexName: info.dexName,
      count: info.count,
      pct: pct(info.count, n),
    }))
    .sort((a, b) => b.count - a.count);

  const actualEarliestAt = Number.isFinite(minCreatedMs) ? new Date(minCreatedMs).toISOString() : null;
  const actualLatestAt = Number.isFinite(maxCreatedMs) ? new Date(maxCreatedMs).toISOString() : null;
  const sampleSpanMinutes =
    Number.isFinite(minCreatedMs) && Number.isFinite(maxCreatedMs)
      ? Math.max(0, Math.round((maxCreatedMs - minCreatedMs) / 60_000))
      : 0;

  return {
    id: spec.id,
    label: spec.label,
    targetAgeLabel: spec.targetAgeLabel,
    minHours: spec.minHours,
    maxHours: spec.maxHours,
    n,
    actualEarliestAt,
    actualLatestAt,
    sampleSpanMinutes,
    stillLiquidCount,
    stillLiquidPct: pct(stillLiquidCount, n),
    stillTradedCount,
    stillTradedPct: pct(stillTradedCount, n),
    survivedCount,
    survivedPct: pct(survivedCount, n),
    zombieLiquidCount,
    zombieLiquidPct: pct(zombieLiquidCount, n),
    microTradedCount,
    deadCount,
    activeSurvivedCount,
    activeSurvivedPct: pct(activeSurvivedCount, n),
    medianReserveUsd: Number(percentile(reserves, 0.5).toFixed(2)),
    p25ReserveUsd: Number(percentile(reserves, 0.25).toFixed(2)),
    p75ReserveUsd: Number(percentile(reserves, 0.75).toFixed(2)),
    medianVolume24hUsd: Number(percentile(volumes, 0.5).toFixed(2)),
    dexBreakdown,
  };
}

export function summarizeOverall(pools: PoolRecord[]) {
  const n = pools.length;
  let stillLiquidCount = 0;
  let stillTradedCount = 0;
  let survivedCount = 0;
  let zombieLiquidCount = 0;
  let activeSurvivedCount = 0;

  for (const p of pools) {
    if (p.stillLiquid) stillLiquidCount++;
    if (p.stillTraded) stillTradedCount++;
    if (p.survived) survivedCount++;
    if (p.status === 'zombie_liquid') zombieLiquidCount++;
    if (p.activeSurvived) activeSurvivedCount++;
  }

  return {
    n,
    stillLiquidCount,
    stillLiquidPct: pct(stillLiquidCount, n),
    stillTradedCount,
    stillTradedPct: pct(stillTradedCount, n),
    survivedCount,
    survivedPct: pct(survivedCount, n),
    zombieLiquidCount,
    zombieLiquidPct: pct(zombieLiquidCount, n),
    activeSurvivedCount,
    activeSurvivedPct: pct(activeSurvivedCount, n),
  };
}
