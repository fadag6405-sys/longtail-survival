export type CohortId = '0-1d' | '7d' | '14d' | '30d';

export type SurvivalStatus = 'survived' | 'zombie_liquid' | 'micro_traded' | 'dead';

export interface CohortSpec {
  id: CohortId;
  label: string;
  targetAgeLabel: string;
  minHours: number;
  maxHours: number;
}

export interface PoolRecord {
  id: string;
  address: string;
  name: string;
  cohortId: CohortId;
  dexId: string;
  dexName: string;
  baseSymbol: string;
  baseName: string;
  baseAddress: string | null;
  baseImageUrl: string | null;
  quoteSymbol: string;
  createdAt: string;
  ageHours: number;
  reserveUsd: number;
  volume24hUsd: number;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  priceUsd: number | null;
  priceChangeM5: number | null;
  priceChangeH1: number | null;
  priceChangeH6: number | null;
  priceChangeH24: number | null;
  buys24h: number;
  sells24h: number;
  tx24h: number;
  stillLiquid: boolean;
  stillTraded: boolean;
  survived: boolean;
  activeSurvived: boolean;
  status: SurvivalStatus;
}

export interface DexCount {
  dexId: string;
  dexName: string;
  count: number;
  pct: number;
}

export interface CohortSummary {
  id: CohortId;
  label: string;
  targetAgeLabel: string;
  minHours: number;
  maxHours: number;
  n: number;
  actualEarliestAt: string | null;
  actualLatestAt: string | null;
  sampleSpanMinutes: number;
  stillLiquidCount: number;
  stillLiquidPct: number;
  stillTradedCount: number;
  stillTradedPct: number;
  survivedCount: number;
  survivedPct: number;
  zombieLiquidCount: number;
  zombieLiquidPct: number;
  microTradedCount: number;
  deadCount: number;
  activeSurvivedCount: number;
  activeSurvivedPct: number;
  medianReserveUsd: number;
  p25ReserveUsd: number;
  p75ReserveUsd: number;
  medianVolume24hUsd: number;
  dexBreakdown: DexCount[];
}

export interface SurvivalDefinition {
  stillLiquidMinReserveUsd: number;
  stillTradedMinVolume24hUsd: number;
  activeFlowMinVolume24hUsd: number;
  ruleSummary: string;
}

export interface XThreadPost {
  index: number;
  title: string;
  text: string;
}

export interface DashboardSnapshot {
  fetchedAt: string;
  cacheHit: boolean;
  sourceMode: 'live' | 'stale-cache';
  pagesPerCohort: number;
  totalSampled: number;
  overall: {
    n: number;
    stillLiquidCount: number;
    stillLiquidPct: number;
    stillTradedCount: number;
    stillTradedPct: number;
    survivedCount: number;
    survivedPct: number;
    zombieLiquidCount: number;
    zombieLiquidPct: number;
    activeSurvivedCount: number;
    activeSurvivedPct: number;
  };
  cohorts: CohortSummary[];
  pools: PoolRecord[];
  definition: SurvivalDefinition;
  xThread: XThreadPost[];
  attribution: string;
}
