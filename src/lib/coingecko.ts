import { COHORT_SPECS, LOCKED_DEFINITION, classifyPool, summarizeCohort, summarizeOverall } from './survival';
import type { CohortId, CohortSpec, DashboardSnapshot, PoolRecord } from './types';
import { buildXThread } from './x-thread';

const CG_BASE = 'https://pro-api.coingecko.com/api/v3';
const CACHE_TTL_MS = 180_000;

interface CgTokenAttr {
  address?: string;
  name?: string;
  symbol?: string;
  image_url?: string | null;
}

interface CgIncludedItem {
  id: string;
  type: string;
  attributes?: CgTokenAttr;
}

interface CgPoolItem {
  id: string;
  type: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string;
    reserve_in_usd?: string | number | null;
    volume_usd?: { h24?: string | number | null };
    fdv_usd?: string | number | null;
    market_cap_usd?: string | number | null;
    base_token_price_usd?: string | number | null;
    price_change_percentage?: { m5?: string | null; h1?: string | null; h6?: string | null; h24?: string | null };
    transactions?: { h24?: { buys?: number; sells?: number } };
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
}

interface CgResponse {
  data?: CgPoolItem[];
  included?: CgIncludedItem[];
}

const snapshotCache = new Map<number, { data: DashboardSnapshot; expiresAt: number }>();
const inflightRequests = new Map<number, Promise<DashboardSnapshot>>();

function requireApiKey(): string {
  if (typeof window !== 'undefined') {
    throw new Error('CoinGecko API client may only run on the server.');
  }
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) {
    throw new Error('Missing COINGECKO_API_KEY environment variable on server.');
  }
  return key;
}

function toNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

async function fetchCgJson<T>(path: string, searchParams?: Record<string, string | number>): Promise<T> {
  const apiKey = requireApiKey();
  const url = new URL(`${CG_BASE}${path}`);
  if (searchParams) {
    for (const [k, v] of Object.entries(searchParams)) {
      url.searchParams.set(k, String(v));
    }
  }
  const res = await fetch(url.toString(), {
    headers: {
      'x-cg-pro-api-key': apiKey,
      accept: 'application/json',
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`CoinGecko API HTTP ${res.status}: ${body.slice(0, 180)}`);
  }
  return (await res.json()) as T;
}

function normalizePool(raw: CgPoolItem, includedMap: Map<string, CgIncludedItem>, cohortId: CohortId, nowMs: number): PoolRecord {
  const a = raw.attributes;
  const baseId = raw.relationships?.base_token?.data?.id ?? '';
  const quoteId = raw.relationships?.quote_token?.data?.id ?? '';
  const dexId = raw.relationships?.dex?.data?.id ?? 'unknown';

  const baseInc = includedMap.get(baseId);
  const quoteInc = includedMap.get(quoteId);
  const dexInc = includedMap.get(dexId);

  const nameParts = (a.name || '').split('/').map((s) => s.trim());
  const baseSymbol = baseInc?.attributes?.symbol || nameParts[0] || 'UNKNOWN';
  const quoteSymbol = quoteInc?.attributes?.symbol || nameParts[1] || 'SOL';
  const dexName = dexInc?.attributes?.name || dexId;

  const reserveUsd = toNum(a.reserve_in_usd) ?? 0;
  const volume24hUsd = toNum(a.volume_usd?.h24) ?? 0;
  const buys24h = Number(a.transactions?.h24?.buys ?? 0) || 0;
  const sells24h = Number(a.transactions?.h24?.sells ?? 0) || 0;
  const createdMs = Date.parse(a.pool_created_at);
  const ageHours = Number.isFinite(createdMs) ? Math.max(0, Number(((nowMs - createdMs) / 3_600_000).toFixed(2))) : 0;

  const statusInfo = classifyPool(reserveUsd, volume24hUsd, LOCKED_DEFINITION);

  return {
    id: raw.id,
    address: a.address,
    name: a.name || `${baseSymbol} / ${quoteSymbol}`,
    cohortId,
    dexId,
    dexName,
    baseSymbol,
    baseName: baseInc?.attributes?.name || baseSymbol,
    baseAddress: baseInc?.attributes?.address ?? null,
    baseImageUrl: baseInc?.attributes?.image_url ?? null,
    quoteSymbol,
    createdAt: a.pool_created_at,
    ageHours,
    reserveUsd,
    volume24hUsd,
    fdvUsd: toNum(a.fdv_usd),
    marketCapUsd: toNum(a.market_cap_usd),
    priceUsd: toNum(a.base_token_price_usd),
    priceChangeM5: toNum(a.price_change_percentage?.m5),
    priceChangeH1: toNum(a.price_change_percentage?.h1),
    priceChangeH6: toNum(a.price_change_percentage?.h6),
    priceChangeH24: toNum(a.price_change_percentage?.h24),
    buys24h,
    sells24h,
    tx24h: buys24h + sells24h,
    ...statusInfo,
  };
}

async function fetchCohortPools(spec: CohortSpec, pages: number, nowMs: number): Promise<PoolRecord[]> {
  const pageNums = Array.from({ length: pages }, (_, i) => i + 1);
  const responses = await Promise.all(
    pageNums.map((page) =>
      fetchCgJson<CgResponse>('/onchain/pools/megafilter', {
        networks: 'solana',
        pool_created_hour_min: spec.minHours,
        pool_created_hour_max: spec.maxHours,
        sort: 'pool_created_at_desc',
        include: 'base_token,quote_token,dex',
        page,
      }),
    ),
  );

  const includedMap = new Map<string, CgIncludedItem>();
  const seenAddresses = new Set<string>();
  const normalized: PoolRecord[] = [];

  for (const res of responses) {
    for (const item of res.included ?? []) {
      includedMap.set(item.id, item);
    }
  }
  for (const res of responses) {
    for (const pool of res.data ?? []) {
      const addr = pool.attributes?.address || pool.id;
      if (seenAddresses.has(addr)) continue;
      seenAddresses.add(addr);
      normalized.push(normalizePool(pool, includedMap, spec.id, nowMs));
    }
  }
  return normalized;
}

export async function getDashboardSnapshot(options?: { pagesPerCohort?: number; forceRefresh?: boolean }): Promise<DashboardSnapshot> {
  const pages = Math.min(10, Math.max(1, options?.pagesPerCohort ?? 5));
  const nowMs = Date.now();
  const cached = snapshotCache.get(pages);
  if (!options?.forceRefresh && cached && cached.expiresAt > nowMs) {
    return { ...cached.data, cacheHit: true };
  }

  const pending = inflightRequests.get(pages);
  if (pending && !options?.forceRefresh) {
    return pending;
  }

  const work = (async (): Promise<DashboardSnapshot> => {
    try {
      const fetchStartMs = Date.now();
      const cohortPoolsList = await Promise.all(COHORT_SPECS.map((spec) => fetchCohortPools(spec, pages, fetchStartMs)));
      const cohorts = COHORT_SPECS.map((spec, idx) => summarizeCohort(spec, cohortPoolsList[idx]));
      const pools = cohortPoolsList.flat();
      const overall = summarizeOverall(pools);
      const fetchedAt = new Date().toISOString();

      const partial = {
        fetchedAt,
        cacheHit: false,
        sourceMode: 'live' as const,
        pagesPerCohort: pages,
        totalSampled: pools.length,
        overall,
        cohorts,
      };

      const snapshot: DashboardSnapshot = {
        ...partial,
        pools,
        definition: LOCKED_DEFINITION,
        xThread: buildXThread(partial),
        attribution: 'Data powered by CoinGecko Onchain API (Analyst Megafilter)',
      };

      snapshotCache.set(pages, { data: snapshot, expiresAt: Date.now() + CACHE_TTL_MS });
      return snapshot;
    } catch (err) {
      if (cached) {
        return { ...cached.data, cacheHit: true, sourceMode: 'stale-cache' };
      }
      throw err;
    } finally {
      inflightRequests.delete(pages);
    }
  })();

  inflightRequests.set(pages, work);
  return work;
}

export interface PoolDrilldownDetail {
  address: string;
  fetchedAt: string;
  ohlcvHourly: { timestamp: number; open: number; high: number; low: number; close: number; volumeUsd: number }[];
  baseTokenCoingeckoId: string | null;
  lockedLiquidityPct: number | null;
  gtUrl: string;
}

export async function getPoolDetail(address: string): Promise<PoolDrilldownDetail> {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,48}$/.test(address)) {
    throw new Error('Invalid Solana pool address');
  }
  const [poolRes, ohlcvRes] = await Promise.all([
    fetchCgJson<{
      data?: { attributes?: { locked_liquidity_percentage?: number | null } };
      included?: Array<{ type?: string; attributes?: { coingecko_coin_id?: string | null } }>;
    }>(`/onchain/networks/solana/pools/${address}`, { include: 'base_token' }),
    fetchCgJson<{
      data?: { attributes?: { ohlcv_list?: [number, number, number, number, number, number][] } };
    }>(`/onchain/networks/solana/pools/${address}/ohlcv/hour`, { limit: 24 }).catch(() => ({ data: undefined })),
  ]);

  const rawCandles = ohlcvRes.data?.attributes?.ohlcv_list ?? [];
  const ohlcvHourly = [...rawCandles]
    .reverse()
    .map(([timestamp, open, high, low, close, volumeUsd]) => ({
      timestamp,
      open,
      high,
      low,
      close,
      volumeUsd,
    }));

  const baseIncluded = (poolRes.included ?? []).find((x) => x.type === 'token');

  return {
    address,
    fetchedAt: new Date().toISOString(),
    ohlcvHourly,
    baseTokenCoingeckoId: baseIncluded?.attributes?.coingecko_coin_id ?? null,
    lockedLiquidityPct: poolRes.data?.attributes?.locked_liquidity_percentage ?? null,
    gtUrl: `https://www.geckoterminal.com/solana/pools/${address}`,
  };
}
