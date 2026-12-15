import type {
  CohortId,
  CohortSpec,
  CohortSummary,
  DexCount,
  FeaturedComparison,
  GeneratedInsight,
  PoolRecord,
  RiskFlag,
  SurvivalDefinition,
  SurvivalScoreBreakdown,
  SurvivalScoreComponent,
  SurvivalStatus,
} from './types';

export const SCORE_DISCLAIMER = 'Score by LongTail Survival, not a CoinGecko field. Not financial advice.';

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

export interface NormalizedTop10 {
  pct: number | null;
  wasCapped: boolean;
  rawPct: number | null;
}

/**
 * Normalizes upstream CoinGecko top-10 holder percentages.
 * Bonding-curve / LP vault accounting (e.g. Pump.fun Mayhem 2B supply vs 1B assumption)
 * can push raw top_10 values past 100% (observed ~202%). Never display >100%; prefer
 * a valid <=100% holder sum or strictly cap at 100% with an explicit overlap flag.
 */
export function normalizeTop10Pct(
  rawTop10: number | null | undefined,
  holderSumPct?: number | null,
): NormalizedTop10 {
  const validRaw =
    rawTop10 !== null && rawTop10 !== undefined && Number.isFinite(rawTop10) && rawTop10 >= 0
      ? rawTop10
      : null;
  const validSum =
    holderSumPct !== null && holderSumPct !== undefined && Number.isFinite(holderSumPct) && holderSumPct >= 0
      ? holderSumPct
      : null;

  if (validRaw !== null) {
    if (validRaw > 100) {
      const pct = validSum !== null && validSum > 0 && validSum <= 100 ? Number(validSum.toFixed(1)) : 100;
      return { pct, wasCapped: true, rawPct: Number(validRaw.toFixed(2)) };
    }
    return { pct: Number(validRaw.toFixed(2)), wasCapped: false, rawPct: Number(validRaw.toFixed(2)) };
  }

  if (validSum !== null) {
    if (validSum > 100) {
      return { pct: 100, wasCapped: true, rawPct: Number(validSum.toFixed(2)) };
    }
    return { pct: Number(validSum.toFixed(2)), wasCapped: false, rawPct: null };
  }

  return { pct: null, wasCapped: false, rawPct: null };
}

export interface ScoreInput {
  reserveUsd: number;
  volume24hUsd: number;
  dexId?: string | null;
  top10Pct?: number | null;
  mintAuthority?: 'yes' | 'no' | null;
  freezeAuthority?: 'yes' | 'no' | null;
  isHoneypot?: boolean | null;
  gtScore?: number | null;
}

export function computeSurvivalScore(input: ScoreInput): SurvivalScoreBreakdown {
  const reserve = Number.isFinite(input.reserveUsd) ? Math.max(0, input.reserveUsd) : 0;
  const vol = Number.isFinite(input.volume24hUsd) ? Math.max(0, input.volume24hUsd) : 0;

  // 1. Liquidity Depth (0–30)
  let liqPts = 0;
  let liqDetail = 'Below $250 reserve';
  if (reserve >= 50_000) {
    liqPts = 30;
    liqDetail = 'Deep pool reserve >= $50k';
  } else if (reserve >= 10_000) {
    liqPts = 24;
    liqDetail = 'Established reserve $10k–$50k';
  } else if (reserve >= 3_000) {
    liqPts = 18;
    liqDetail = 'Moderate reserve $3k–$10k';
  } else if (reserve >= 1_000) {
    liqPts = 12;
    liqDetail = 'Passes $1k floor (watch virtual curves)';
  } else if (reserve >= 250) {
    liqPts = 5;
    liqDetail = 'Sub-$1k thin liquidity';
  }

  // 2. 24h Trade Flow (0–30)
  let volPts = 0;
  let volDetail = '$0 traded in 24h';
  if (vol >= 10_000) {
    volPts = 30;
    volDetail = 'Strong 24h flow >= $10k';
  } else if (vol >= 1_000) {
    volPts = 24;
    volDetail = 'Active 24h flow $1k–$10k';
  } else if (vol >= 100) {
    volPts = 18;
    volDetail = 'Passes $100/24h active sensitivity';
  } else if (vol > 0) {
    volPts = 10;
    volDetail = 'Minimal 24h turnover ($1–$99)';
  }

  // 3. Holder Distribution (0–20)
  let holderPts = 10;
  let holderDetail = 'Top-10 holder % unavailable (neutral 10/20)';
  const normTop10 = normalizeTop10Pct(input.top10Pct);
  if (normTop10.pct !== null) {
    const t10 = normTop10.pct;
    if (t10 <= 30) {
      holderPts = 20;
      holderDetail = `Well distributed: top 10 hold ${t10.toFixed(1)}%`;
    } else if (t10 <= 50) {
      holderPts = 15;
      holderDetail = `Moderate concentration: top 10 hold ${t10.toFixed(1)}%`;
    } else if (t10 <= 70) {
      holderPts = 10;
      holderDetail = `Elevated concentration: top 10 hold ${t10.toFixed(1)}%`;
    } else if (t10 <= 85) {
      holderPts = 5;
      holderDetail = `High concentration: top 10 hold ${t10.toFixed(1)}%`;
    } else {
      holderPts = 0;
      holderDetail = normTop10.wasCapped
        ? `Extreme concentration: ${t10.toFixed(1)}% cap (curve/LP overlap)`
        : `Extreme concentration: top 10 hold ${t10.toFixed(1)}%`;
    }
  }

  // 4. Authority Safety (0–20)
  const mintPts = input.mintAuthority === 'no' ? 10 : input.mintAuthority === 'yes' ? 0 : 5;
  const freezePts = input.freezeAuthority === 'no' ? 10 : input.freezeAuthority === 'yes' ? 0 : 5;
  const authPts = mintPts + freezePts;
  let authDetail = 'Authority metadata unavailable (neutral 10/20)';
  if (input.mintAuthority === 'no' && input.freezeAuthority === 'no') {
    authDetail = 'Mint & Freeze authorities renounced';
  } else if (input.mintAuthority === 'yes' || input.freezeAuthority === 'yes') {
    const active = [
      input.mintAuthority === 'yes' ? 'Mint' : null,
      input.freezeAuthority === 'yes' ? 'Freeze' : null,
    ].filter(Boolean);
    authDetail = `${active.join(' & ')} authority still active`;
  } else if (input.mintAuthority !== null || input.freezeAuthority !== null) {
    authDetail = 'Partial authority metadata reported';
  }

  const components: SurvivalScoreComponent[] = [
    { id: 'liquidity', label: 'Liquidity Depth', points: liqPts, maxPoints: 30, detail: liqDetail },
    { id: 'volume', label: '24h Trade Flow', points: volPts, maxPoints: 30, detail: volDetail },
    { id: 'holders', label: 'Holder Spread', points: holderPts, maxPoints: 20, detail: holderDetail },
    { id: 'authority', label: 'Authority Safety', points: authPts, maxPoints: 20, detail: authDetail },
  ];

  const total = Math.max(0, Math.min(100, liqPts + volPts + holderPts + authPts));
  let tier: SurvivalScoreBreakdown['tier'] = 'Fragile';
  if (reserve >= LOCKED_DEFINITION.stillLiquidMinReserveUsd && vol <= LOCKED_DEFINITION.stillTradedMinVolume24hUsd) {
    tier = 'Zombie';
  } else if (total >= 70 && reserve >= LOCKED_DEFINITION.stillLiquidMinReserveUsd && vol > 0) {
    tier = 'Healthy';
  } else if (total >= 45 && reserve >= LOCKED_DEFINITION.stillLiquidMinReserveUsd && vol > 0) {
    tier = 'Watch';
  }

  return {
    total,
    maxTotal: 100,
    tier,
    components,
    disclaimer: SCORE_DISCLAIMER,
  };
}

export function deriveRiskFlags(input: ScoreInput): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const reserve = Number.isFinite(input.reserveUsd) ? Math.max(0, input.reserveUsd) : 0;
  const vol = Number.isFinite(input.volume24hUsd) ? Math.max(0, input.volume24hUsd) : 0;

  if (reserve >= LOCKED_DEFINITION.stillLiquidMinReserveUsd && vol <= 0) {
    flags.push({
      id: 'zombie-reserve',
      label: 'Zombie Reserve',
      severity: 'warning',
      detail: 'Reserve >= $1,000 while 24h volume is $0 — typical of idle virtual bonding curves.',
    });
  }

  if (vol <= 0) {
    flags.push({
      id: 'no-trades-24h',
      label: 'No Trades 24h',
      severity: 'danger',
      detail: 'Zero DEX volume observed over the last 24 hours.',
    });
  } else if (reserve >= LOCKED_DEFINITION.stillLiquidMinReserveUsd && vol >= LOCKED_DEFINITION.activeFlowMinVolume24hUsd) {
    flags.push({
      id: 'active-flow',
      label: 'Active Flow (>=$100/24h)',
      severity: 'positive',
      detail: 'Clears both primary survival ($1k reserve, >$0 vol) and $100/24h active floor.',
    });
  }

  if (reserve < LOCKED_DEFINITION.stillLiquidMinReserveUsd) {
    flags.push({
      id: 'thin-liquidity',
      label: 'Thin Liquidity (<$1k)',
      severity: 'danger',
      detail: 'Pool reserve falls below the $1,000 liquidity floor.',
    });
  }

  const normTop10 = normalizeTop10Pct(input.top10Pct);
  if (normTop10.pct !== null) {
    if (normTop10.pct >= 80) {
      flags.push({
        id: 'top10-extreme',
        label: normTop10.wasCapped
          ? `Top-10 >= 80% (${normTop10.pct.toFixed(0)}% cap · curve/LP)`
          : `Top-10 >= 80% (${normTop10.pct.toFixed(1)}%)`,
        severity: 'danger',
        detail: normTop10.wasCapped
          ? 'Top 10 accounts include bonding-curve or LP vault supply overlap (capped at 100%).'
          : 'Top 10 accounts hold >=80% of supply (often includes bonding curve or LP vaults).',
      });
    } else if (normTop10.pct >= 50) {
      flags.push({
        id: 'top10-elevated',
        label: `Top-10 Concentrated (${normTop10.pct.toFixed(1)}%)`,
        severity: 'warning',
        detail: 'Top 10 accounts control over half of circulating supply.',
      });
    } else {
      flags.push({
        id: 'top10-dispersed',
        label: `Dispersed Holders (${normTop10.pct.toFixed(1)}%)`,
        severity: 'positive',
        detail: 'Top 10 accounts hold under 50% of token supply.',
      });
    }
  }

  if (input.mintAuthority === 'yes') {
    flags.push({
      id: 'mint-active',
      label: 'Mint Authority Active',
      severity: 'danger',
      detail: 'Supply can still be minted by the token authority.',
    });
  }

  if (input.freezeAuthority === 'yes') {
    flags.push({
      id: 'freeze-active',
      label: 'Freeze Authority Active',
      severity: 'danger',
      detail: 'Token accounts can still be frozen by the authority.',
    });
  }

  if (input.mintAuthority === 'no' && input.freezeAuthority === 'no') {
    flags.push({
      id: 'authority-renounced',
      label: 'Mint & Freeze Renounced',
      severity: 'positive',
      detail: 'On-chain mint and freeze authorities are disabled.',
    });
  }

  if (input.isHoneypot === true) {
    flags.push({
      id: 'honeypot-flagged',
      label: 'Honeypot Warning',
      severity: 'danger',
      detail: 'Flagged by CoinGecko token security metadata.',
    });
  }

  if (input.dexId && input.dexId !== 'pump-fun' && reserve >= LOCKED_DEFINITION.stillLiquidMinReserveUsd && vol > 0) {
    flags.push({
      id: 'migrated-amm',
      label: `Active AMM (${input.dexId})`,
      severity: 'positive',
      detail: `Active trading pool operating on ${input.dexId} outside initial bonding curve.`,
    });
  }

  return flags;
}

function findDexPct(c: CohortSummary | undefined, dexId: string): number {
  if (!c) return 0;
  return c.dexBreakdown.find((d) => d.dexId === dexId)?.pct ?? 0;
}

export function generateSnapshotInsights(cohorts: CohortSummary[]): GeneratedInsight[] {
  const c0 = cohorts.find((c) => c.id === '0-1d');
  const c7 = cohorts.find((c) => c.id === '7d');
  const c30 = cohorts.find((c) => c.id === '30d');

  const insights: GeneratedInsight[] = [];

  if (c7) {
    const gapPts = Number((c7.stillLiquidPct - c7.survivedPct).toFixed(1));
    insights.push({
      id: 'virtual-reserve-illusion',
      tag: 'VIRTUAL RESERVE ILLUSION',
      tone: 'zombie',
      headline: `${c7.zombieLiquidPct}% of 7d pools (${c7.zombieLiquidCount}/${c7.n}) hold >=$1k reserve at $0 volume`,
      detail: `${c7.stillLiquidPct}% clear the $1k reserve bar, yet only ${c7.survivedPct}% still trade — a ${gapPts} pp illusion driven by idle bonding curves.`,
    });

    insights.push({
      id: 'active-flow-floor',
      tag: 'ACTIVE FLOW SENSITIVITY',
      tone: 'survived',
      headline: `Only ${c7.activeSurvivedPct}% of 7d pools (${c7.activeSurvivedCount}/${c7.n}) clear >=$100/24h volume`,
      detail: `Median 7d reserve sits at $${Math.round(c7.medianReserveUsd).toLocaleString('en-US')}, while median 24h volume drops to $${Math.round(c7.medianVolume24hUsd).toLocaleString('en-US')}.`,
    });
  }

  if (c0 && c30) {
    const pump0 = findDexPct(c0, 'pump-fun');
    const pump30 = findDexPct(c30, 'pump-fun');
    const swap0 = findDexPct(c0, 'pumpswap');
    const swap30 = findDexPct(c30, 'pumpswap');
    insights.push({
      id: 'indexer-survivorship-shift',
      tag: 'INDEXER PRUNING BIAS',
      tone: 'warning',
      headline: `30d survival (${c30.survivedPct}%) exceeds 7d (${c7?.survivedPct ?? 0}%) as dead curves prune out`,
      detail: `Pump.fun share drops ${pump0}% (0–1d) -> ${pump30}% (30d) while PumpSwap rises ${swap0}% -> ${swap30}%; treat as indexed benchmark, not a launchpad census.`,
    });
  }

  return insights;
}

function isDisplaySafeSymbol(symbol: string, name: string): boolean {
  const s = `${symbol} ${name}`.toLowerCase();
  // Keep auto-featured showcase buttons clean without altering dataset statistics
  if (
    /(nigg|gga\b|fuck|shit|porn|rape|nazi|hitler|cock|pussy|retard|fag|kike|slur|titt|boob|dick|penis|vagina|\bcum\b|slut|whore|milf|nude|hentai|\banal\b|cunt|bitch|asshole|\bsex\b)/i.test(
      s,
    )
  ) {
    return false;
  }
  return /^[a-z0-9$_\-. ]+$/i.test(symbol.trim());
}

export function pickFeaturedComparison(pools: PoolRecord[]): FeaturedComparison {
  // Prefer an authentic high-activity AMM survivor (avoiding spoofed >$50M single-sided CLMM reserves)
  const survivedCandidates = pools.filter((p) => p.survived && p.activeSurvived);
  const rankedSurvivors = [...survivedCandidates].sort((a, b) => {
    const aSafe = isDisplaySafeSymbol(a.baseSymbol, a.baseName) ? 1 : 0;
    const bSafe = isDisplaySafeSymbol(b.baseSymbol, b.baseName) ? 1 : 0;
    if (aSafe !== bSafe) return bSafe - aSafe;
    const aRealistic = a.reserveUsd >= 2_000 && a.reserveUsd <= 50_000_000 && a.tx24h >= 20 ? 1 : 0;
    const bRealistic = b.reserveUsd >= 2_000 && b.reserveUsd <= 50_000_000 && b.tx24h >= 20 ? 1 : 0;
    if (aRealistic !== bRealistic) return bRealistic - aRealistic;
    const aMigrated = a.dexId !== 'pump-fun' ? 1 : 0;
    const bMigrated = b.dexId !== 'pump-fun' ? 1 : 0;
    if (aMigrated !== bMigrated) return bMigrated - aMigrated;
    const aNonZeroAge = a.cohortId !== '0-1d' ? 1 : 0;
    const bNonZeroAge = b.cohortId !== '0-1d' ? 1 : 0;
    if (aNonZeroAge !== bNonZeroAge) return bNonZeroAge - aNonZeroAge;
    const aHasMint = a.baseAddress ? 1 : 0;
    const bHasMint = b.baseAddress ? 1 : 0;
    if (aHasMint !== bHasMint) return bHasMint - aHasMint;
    return b.tx24h - a.tx24h || b.volume24hUsd - a.volume24hUsd;
  });

  const fallbackSurvivor = rankedSurvivors[0] ?? pools.find((p) => p.survived) ?? pools[0] ?? null;

  // Prefer a classic 7d Pump.fun zombie curve ($1,000–$3,000 virtual reserve, $0 volume)
  const zombieCandidates = pools.filter((p) => p.status === 'zombie_liquid');
  const rankedZombies = [...zombieCandidates].sort((a, b) => {
    const aSafe = isDisplaySafeSymbol(a.baseSymbol, a.baseName) ? 1 : 0;
    const bSafe = isDisplaySafeSymbol(b.baseSymbol, b.baseName) ? 1 : 0;
    if (aSafe !== bSafe) return bSafe - aSafe;
    const aIs7d = a.cohortId === '7d' ? 1 : 0;
    const bIs7d = b.cohortId === '7d' ? 1 : 0;
    if (aIs7d !== bIs7d) return bIs7d - aIs7d;
    const aIsPump = a.dexId === 'pump-fun' ? 1 : 0;
    const bIsPump = b.dexId === 'pump-fun' ? 1 : 0;
    if (aIsPump !== bIsPump) return bIsPump - aIsPump;
    const aClassic = a.reserveUsd >= 1000 && a.reserveUsd <= 3000 ? 1 : 0;
    const bClassic = b.reserveUsd >= 1000 && b.reserveUsd <= 3000 ? 1 : 0;
    if (aClassic !== bClassic) return bClassic - aClassic;
    const aHasMint = a.baseAddress ? 1 : 0;
    const bHasMint = b.baseAddress ? 1 : 0;
    if (aHasMint !== bHasMint) return bHasMint - aHasMint;
    return Math.abs(a.reserveUsd - 1400) - Math.abs(b.reserveUsd - 1400);
  });

  const fallbackZombie = rankedZombies[0] ?? pools.find((p) => p.volume24hUsd === 0) ?? null;

  return {
    survivorAddress: fallbackSurvivor?.address ?? null,
    zombieAddress: fallbackZombie?.address ?? null,
  };
}
