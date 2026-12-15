import { z } from 'zod';
import {
  COHORT_SPECS,
  LOCKED_DEFINITION,
  SCORE_DISCLAIMER,
  classifyPool,
  computeSurvivalScore,
  deriveRiskFlags,
  generateSnapshotInsights,
  normalizeTop10Pct,
  pickFeaturedComparison,
  summarizeCohort,
  summarizeOverall,
} from './survival';
import type {
  CohortId,
  CohortSpec,
  DashboardSnapshot,
  PoolDrilldownDetail,
  PoolRecord,
  TokenSecurityInfo,
  TopHolderItem,
} from './types';
import { buildXThread } from './x-thread';

const CG_BASE = 'https://pro-api.coingecko.com/api/v3';
const CACHE_TTL_MS = 180_000;
const DETAIL_CACHE_TTL_MS = 180_000;
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_CONCURRENCY = 6;
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,48}$/;

const numLike = z.union([z.number(), z.string()]).nullable().optional();

const cgIncludedSchema = z.object({
  id: z.string(),
  type: z.string(),
  attributes: z
    .object({
      address: z.string().nullable().optional(),
      name: z.string().nullable().optional(),
      symbol: z.string().nullable().optional(),
      image_url: z.string().nullable().optional(),
      coingecko_coin_id: z.string().nullable().optional(),
    })
    .optional(),
});

const cgPoolItemSchema = z.object({
  id: z.string(),
  type: z.string().optional(),
  attributes: z.object({
    address: z.string(),
    name: z.string().optional().default(''),
    pool_created_at: z.string().nullable().optional(),
    reserve_in_usd: numLike,
    volume_usd: z.object({ h24: numLike }).nullable().optional(),
    fdv_usd: numLike,
    market_cap_usd: numLike,
    base_token_price_usd: numLike,
    locked_liquidity_percentage: numLike,
    price_change_percentage: z
      .object({
        m5: numLike,
        h1: numLike,
        h6: numLike,
        h24: numLike,
      })
      .nullable()
      .optional(),
    transactions: z
      .object({
        h24: z
          .object({
            buys: numLike,
            sells: numLike,
          })
          .nullable()
          .optional(),
      })
      .nullable()
      .optional(),
  }),
  relationships: z
    .object({
      base_token: z.object({ data: z.object({ id: z.string().optional() }).nullable().optional() }).optional(),
      quote_token: z.object({ data: z.object({ id: z.string().optional() }).nullable().optional() }).optional(),
      dex: z.object({ data: z.object({ id: z.string().optional() }).nullable().optional() }).optional(),
    })
    .optional(),
});

const cgMegafilterResponseSchema = z.object({
  data: z.array(cgPoolItemSchema).optional().default([]),
  included: z.array(cgIncludedSchema).optional().default([]),
});

const cgSinglePoolResponseSchema = z.object({
  data: cgPoolItemSchema.optional(),
  included: z.array(cgIncludedSchema).optional().default([]),
});

const cgOhlcvResponseSchema = z.object({
  data: z
    .object({
      attributes: z
        .object({
          ohlcv_list: z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()])).optional().default([]),
        })
        .optional(),
    })
    .optional(),
});

const cgTokenInfoResponseSchema = z.object({
  data: z
    .object({
      attributes: z
        .object({
          address: z.string().nullable().optional(),
          gt_score: numLike,
          gt_score_details: z
            .object({
              pool: numLike,
              transaction: numLike,
              creation: numLike,
              info: numLike,
              holders: numLike,
            })
            .nullable()
            .optional(),
          mint_authority: z.union([z.string(), z.boolean()]).nullable().optional(),
          freeze_authority: z.union([z.string(), z.boolean()]).nullable().optional(),
          holders: z
            .object({
              count: numLike,
              distribution_percentage: z
                .object({
                  top_10: numLike,
                })
                .nullable()
                .optional(),
              last_updated: z.string().nullable().optional(),
            })
            .nullable()
            .optional(),
          developer_holding_percentage: numLike,
          is_honeypot: z.union([z.boolean(), z.string()]).nullable().optional(),
          image_url: z.string().nullable().optional(),
          twitter_handle: z.string().nullable().optional(),
          websites: z.array(z.string()).nullable().optional(),
        })
        .optional(),
    })
    .optional(),
});

const cgTopHoldersResponseSchema = z.object({
  data: z
    .object({
      attributes: z
        .object({
          last_updated_at: z.string().nullable().optional(),
          holders: z
            .array(
              z.object({
                rank: numLike,
                address: z.string(),
                label: z.string().nullable().optional(),
                amount: numLike,
                percentage: numLike,
                value: numLike,
              }),
            )
            .optional()
            .default([]),
        })
        .optional(),
    })
    .optional(),
});

type CgIncludedItem = z.infer<typeof cgIncludedSchema>;
type CgPoolItem = z.infer<typeof cgPoolItemSchema>;

const snapshotCache = new Map<number, { data: DashboardSnapshot; expiresAt: number }>();
const inflightRequests = new Map<number, Promise<DashboardSnapshot>>();

const detailCache = new Map<string, { data: PoolDrilldownDetail; expiresAt: number }>();
const inflightDetailRequests = new Map<string, Promise<PoolDrilldownDetail>>();

// Lightweight semaphore to cap concurrent upstream CoinGecko requests at MAX_CONCURRENCY
let activeRequests = 0;
const waitQueue: Array<() => void> = [];

async function withConcurrencyLimit<T>(fn: () => Promise<T>): Promise<T> {
  if (activeRequests >= MAX_CONCURRENCY) {
    await new Promise<void>((resolve) => waitQueue.push(resolve));
  }
  activeRequests++;
  try {
    return await fn();
  } finally {
    activeRequests--;
    const next = waitQueue.shift();
    if (next) next();
  }
}

function requireApiKey(): string {
  if (typeof window !== 'undefined') {
    throw new Error('CoinGecko API client may only run on the server.');
  }
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) {
    throw new Error('Server configuration error: CoinGecko API key is not set.');
  }
  return key;
}

function toNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeAuthorityFlag(v: string | boolean | null | undefined): 'yes' | 'no' | null {
  if (v === true) return 'yes';
  if (v === false) return 'no';
  if (typeof v === 'string') {
    const low = v.trim().toLowerCase();
    if (low === 'yes' || low === 'true' || low === 'enabled' || low === 'active') return 'yes';
    if (low === 'no' || low === 'false' || low === 'disabled' || low === 'renounced') return 'no';
  }
  return null;
}

function extractSolanaAddressFromRelId(relId: string | null | undefined): string | null {
  if (!relId) return null;
  const stripped = relId.startsWith('solana_') ? relId.slice('solana_'.length) : relId;
  return BASE58_RE.test(stripped) ? stripped : null;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchCgJson(path: string, searchParams?: Record<string, string | number>): Promise<unknown> {
  const apiKey = requireApiKey();
  const url = new URL(`${CG_BASE}${path}`);
  if (searchParams) {
    for (const [k, v] of Object.entries(searchParams)) {
      url.searchParams.set(k, String(v));
    }
  }

  return withConcurrencyLimit(async () => {
    let lastStatus: number | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url.toString(), {
          headers: {
            'x-cg-pro-api-key': apiKey,
            accept: 'application/json',
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (res.ok) {
          return await res.json();
        }

        lastStatus = res.status;
        // Retry once on transient rate limit or 5xx upstream errors
        if ((res.status === 429 || res.status >= 500) && attempt === 0) {
          await sleep(450);
          continue;
        }
        break;
      } catch {
        if (attempt === 0) {
          await sleep(450);
          continue;
        }
        throw new Error('CoinGecko upstream request timed out or failed.');
      }
    }

    if (lastStatus === 429) {
      throw new Error('CoinGecko upstream rate-limited (HTTP 429).');
    }
    if (lastStatus === 401 || lastStatus === 403) {
      throw new Error(`CoinGecko upstream authorization failed (HTTP ${lastStatus}).`);
    }
    if (lastStatus === 404) {
      throw new Error('CoinGecko resource not found (HTTP 404).');
    }
    throw new Error(`CoinGecko upstream error (HTTP ${lastStatus ?? 'unknown'}).`);
  });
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

  const baseAddress =
    (baseInc?.attributes?.address && BASE58_RE.test(baseInc.attributes.address) ? baseInc.attributes.address : null) ??
    extractSolanaAddressFromRelId(baseId);

  const reserveUsd = toNum(a.reserve_in_usd) ?? 0;
  const volume24hUsd = toNum(a.volume_usd?.h24) ?? 0;
  const buys24h = Math.max(0, Math.round(toNum(a.transactions?.h24?.buys) ?? 0));
  const sells24h = Math.max(0, Math.round(toNum(a.transactions?.h24?.sells) ?? 0));
  const createdAt = a.pool_created_at ?? new Date(nowMs).toISOString();
  const createdMs = Date.parse(createdAt);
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
    baseAddress,
    baseImageUrl: baseInc?.attributes?.image_url ?? null,
    quoteSymbol,
    createdAt,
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
  const rawResponses = await Promise.all(
    pageNums.map(async (page) => {
      const json = await fetchCgJson('/onchain/pools/megafilter', {
        networks: 'solana',
        pool_created_hour_min: spec.minHours,
        pool_created_hour_max: spec.maxHours,
        sort: 'pool_created_at_desc',
        include: 'base_token,quote_token,dex',
        page,
      });
      const parsed = cgMegafilterResponseSchema.safeParse(json);
      if (!parsed.success) {
        throw new Error('Unexpected CoinGecko megafilter response format.');
      }
      return parsed.data;
    }),
  );

  const includedMap = new Map<string, CgIncludedItem>();
  const seenAddresses = new Set<string>();
  const normalized: PoolRecord[] = [];

  for (const res of rawResponses) {
    for (const item of res.included) {
      includedMap.set(item.id, item);
    }
  }
  for (const res of rawResponses) {
    for (const pool of res.data) {
      const addr = pool.attributes.address || pool.id;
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
      const insights = generateSnapshotInsights(cohorts);
      const featured = pickFeaturedComparison(pools);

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
        insights,
        featured,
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

async function fetchTokenSecurityInfo(mintAddress: string): Promise<TokenSecurityInfo | null> {
  try {
    const json = await fetchCgJson(`/onchain/networks/solana/tokens/${mintAddress}/info`);
    const parsed = cgTokenInfoResponseSchema.safeParse(json);
    if (!parsed.success || !parsed.data.data?.attributes) return null;
    const a = parsed.data.data.attributes;
    const details = a.gt_score_details
      ? {
          pool: toNum(a.gt_score_details.pool),
          transaction: toNum(a.gt_score_details.transaction),
          creation: toNum(a.gt_score_details.creation),
          info: toNum(a.gt_score_details.info),
          holders: toNum(a.gt_score_details.holders),
        }
      : null;

    return {
      mintAddress,
      gtScore: toNum(a.gt_score),
      gtScoreDetails: details,
      mintAuthority: normalizeAuthorityFlag(a.mint_authority),
      freezeAuthority: normalizeAuthorityFlag(a.freeze_authority),
      holdersCount: toNum(a.holders?.count),
      top10Pct: toNum(a.holders?.distribution_percentage?.top_10),
      developerHoldingPct: toNum(a.developer_holding_percentage),
      isHoneypot:
        a.is_honeypot === true || a.is_honeypot === 'yes' || a.is_honeypot === 'true'
          ? true
          : a.is_honeypot === false || a.is_honeypot === 'no' || a.is_honeypot === 'false'
            ? false
            : null,
      imageUrl: a.image_url ?? null,
      twitterHandle: a.twitter_handle ?? null,
      websites: (a.websites ?? []).filter((w) => /^https?:\/\//i.test(w)).slice(0, 3),
      lastUpdated: a.holders?.last_updated ?? null,
    };
  } catch {
    return null;
  }
}

async function fetchTopHolders(mintAddress: string): Promise<{ holders: TopHolderItem[]; updatedAt: string | null }> {
  try {
    const json = await fetchCgJson(`/onchain/networks/solana/tokens/${mintAddress}/top_holders`, { holders: 10 });
    const parsed = cgTopHoldersResponseSchema.safeParse(json);
    if (!parsed.success || !parsed.data.data?.attributes) {
      return { holders: [], updatedAt: null };
    }
    const attrs = parsed.data.data.attributes;
    const holders: TopHolderItem[] = attrs.holders
      .map((h, idx) => ({
        rank: Math.round(toNum(h.rank) ?? idx + 1),
        address: h.address,
        label: h.label ?? null,
        amount: toNum(h.amount),
        percentage: Math.max(0, Math.min(100, toNum(h.percentage) ?? 0)),
        valueUsd: toNum(h.value),
      }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 10);

    return { holders, updatedAt: attrs.last_updated_at ?? null };
  } catch {
    return { holders: [], updatedAt: null };
  }
}

export async function getPoolDetail(address: string, mintHint?: string | null): Promise<PoolDrilldownDetail> {
  if (!BASE58_RE.test(address)) {
    throw new Error('Invalid Solana pool address');
  }
  const safeMintHint = mintHint && BASE58_RE.test(mintHint) ? mintHint : null;

  const nowMs = Date.now();
  const cached = detailCache.get(address);
  if (cached && cached.expiresAt > nowMs) {
    return { ...cached.data, cacheHit: true };
  }

  const pending = inflightDetailRequests.get(address);
  if (pending) return pending;

  const work = (async (): Promise<PoolDrilldownDetail> => {
    try {
      const [poolRaw, ohlcvRaw] = await Promise.all([
        fetchCgJson(`/onchain/networks/solana/pools/${address}`, { include: 'base_token' }),
        fetchCgJson(`/onchain/networks/solana/pools/${address}/ohlcv/hour`, { limit: 24 }).catch(() => null),
      ]);

      const poolParsed = cgSinglePoolResponseSchema.safeParse(poolRaw);
      if (!poolParsed.success || !poolParsed.data.data) {
        throw new Error('Unexpected CoinGecko pool response format.');
      }

      const poolData = poolParsed.data.data;
      const baseIncluded = poolParsed.data.included.find((x) => x.type === 'token');
      const relBaseId = poolData.relationships?.base_token?.data?.id;
      const mintAddress =
        (baseIncluded?.attributes?.address && BASE58_RE.test(baseIncluded.attributes.address) ? baseIncluded.attributes.address : null) ??
        extractSolanaAddressFromRelId(relBaseId) ??
        safeMintHint;

      const [tokenInfo, topHoldersRes] = mintAddress
        ? await Promise.all([fetchTokenSecurityInfo(mintAddress), fetchTopHolders(mintAddress)])
        : [null, { holders: [] as TopHolderItem[], updatedAt: null as string | null }];

      const ohlcvParsed = ohlcvRaw ? cgOhlcvResponseSchema.safeParse(ohlcvRaw) : null;
      const rawCandles = ohlcvParsed?.success ? (ohlcvParsed.data.data?.attributes?.ohlcv_list ?? []) : [];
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

      const reserveUsd = toNum(poolData.attributes.reserve_in_usd);
      const volume24hUsd = toNum(poolData.attributes.volume_usd?.h24);
      const dexId = poolData.relationships?.dex?.data?.id ?? null;

      const rawSumTopHolders =
        topHoldersRes.holders.length > 0
          ? Number(topHoldersRes.holders.reduce((acc, item) => acc + item.percentage, 0).toFixed(2))
          : null;

      const rawTop10Input = tokenInfo?.top10Pct ?? rawSumTopHolders;
      const normTop10 = normalizeTop10Pct(tokenInfo?.top10Pct, rawSumTopHolders);
      const enrichedTokenInfo: TokenSecurityInfo | null = tokenInfo
        ? { ...tokenInfo, top10Pct: normTop10.pct }
        : null;

      const scoreInput = {
        reserveUsd: reserveUsd ?? 0,
        volume24hUsd: volume24hUsd ?? 0,
        dexId,
        top10Pct: rawTop10Input,
        mintAuthority: enrichedTokenInfo?.mintAuthority ?? null,
        freezeAuthority: enrichedTokenInfo?.freezeAuthority ?? null,
        isHoneypot: enrichedTokenInfo?.isHoneypot ?? null,
        gtScore: enrichedTokenInfo?.gtScore ?? null,
      };

      const detail: PoolDrilldownDetail = {
        address,
        mintAddress,
        fetchedAt: new Date().toISOString(),
        cacheHit: false,
        ohlcvHourly,
        baseTokenCoingeckoId: baseIncluded?.attributes?.coingecko_coin_id ?? null,
        lockedLiquidityPct: toNum(poolData.attributes.locked_liquidity_percentage),
        reserveUsd,
        volume24hUsd,
        dexId,
        tokenInfo: enrichedTokenInfo,
        topHolders: topHoldersRes.holders,
        topHoldersUpdatedAt: topHoldersRes.updatedAt,
        score: computeSurvivalScore(scoreInput),
        riskFlags: deriveRiskFlags(scoreInput),
        gtUrl: `https://www.geckoterminal.com/solana/pools/${address}`,
        solscanUrl: mintAddress ? `https://solscan.io/token/${mintAddress}` : `https://solscan.io/account/${address}`,
        disclaimer: SCORE_DISCLAIMER,
      };

      detailCache.set(address, { data: detail, expiresAt: Date.now() + DETAIL_CACHE_TTL_MS });
      return detail;
    } finally {
      inflightDetailRequests.delete(address);
    }
  })();

  inflightDetailRequests.set(address, work);
  return work;
}
