import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COHORT_SPECS,
  LOCKED_DEFINITION,
  SCORE_DISCLAIMER,
  classifyPool,
  computeSurvivalScore,
  deriveRiskFlags,
  generateSnapshotInsights,
  normalizeTop10Pct,
  percentile,
  pickFeaturedComparison,
  summarizeCohort,
  summarizeOverall,
} from '../src/lib/survival.ts';
import { buildXThread } from '../src/lib/x-thread.ts';
import type { PoolRecord } from '../src/lib/types.ts';

function makePool(overrides: Partial<PoolRecord>): PoolRecord {
  const reserveUsd = overrides.reserveUsd ?? 1500;
  const volume24hUsd = overrides.volume24hUsd ?? 250;
  const status = classifyPool(reserveUsd, volume24hUsd, LOCKED_DEFINITION);
  return {
    id: overrides.id ?? 'solana_abc',
    address: overrides.address ?? 'So11111111111111111111111111111111111111112',
    name: overrides.name ?? 'TEST / SOL',
    cohortId: overrides.cohortId ?? '7d',
    dexId: overrides.dexId ?? 'pump-fun',
    dexName: overrides.dexName ?? 'Pump.fun',
    baseSymbol: overrides.baseSymbol ?? 'TEST',
    baseName: overrides.baseName ?? 'Test Token',
    baseAddress: overrides.baseAddress ?? 'So11111111111111111111111111111111111111112',
    baseImageUrl: null,
    quoteSymbol: 'SOL',
    createdAt: overrides.createdAt ?? '2026-12-07T12:00:00Z',
    ageHours: overrides.ageHours ?? 168,
    reserveUsd,
    volume24hUsd,
    fdvUsd: 5000,
    marketCapUsd: null,
    priceUsd: 0.0001,
    priceChangeM5: 0,
    priceChangeH1: 0,
    priceChangeH6: 0,
    priceChangeH24: 10,
    buys24h: 3,
    sells24h: 1,
    tx24h: 4,
    ...status,
    ...overrides,
  };
}

test('classifyPool enforces Reserve >= $1,000 AND 24h Volume > $0 and identifies zombie bonding curves', () => {
  const survived = classifyPool(1000, 0.01);
  assert.equal(survived.stillLiquid, true);
  assert.equal(survived.stillTraded, true);
  assert.equal(survived.survived, true);
  assert.equal(survived.activeSurvived, false);
  assert.equal(survived.status, 'survived');

  const active = classifyPool(2500, 100);
  assert.equal(active.survived, true);
  assert.equal(active.activeSurvived, true);

  const zombie = classifyPool(1380, 0);
  assert.equal(zombie.stillLiquid, true);
  assert.equal(zombie.stillTraded, false);
  assert.equal(zombie.survived, false);
  assert.equal(zombie.status, 'zombie_liquid');

  const microTraded = classifyPool(400, 55);
  assert.equal(microTraded.stillLiquid, false);
  assert.equal(microTraded.stillTraded, true);
  assert.equal(microTraded.survived, false);
  assert.equal(microTraded.status, 'micro_traded');

  const dead = classifyPool(0, 0);
  assert.equal(dead.status, 'dead');
  assert.equal(dead.survived, false);
});

test('percentile handles empty, singleton, and interpolated arrays', () => {
  assert.equal(percentile([], 0.5), 0);
  assert.equal(percentile([42], 0.5), 42);
  assert.equal(percentile([10, 20, 30, 40], 0.5), 25);
  assert.equal(percentile([10, 20, 30, 40], 0.25), 17.5);
});

test('summarizeCohort computes n, funnel rates, zombie ratio, span minutes, and DEX mix', () => {
  const pools: PoolRecord[] = [
    makePool({ id: '1', reserveUsd: 2000, volume24hUsd: 500, dexId: 'pumpswap', dexName: 'PumpSwap', createdAt: '2026-12-07T12:00:00Z' }),
    makePool({ id: '2', reserveUsd: 1380, volume24hUsd: 0, dexId: 'pump-fun', dexName: 'Pump.fun', createdAt: '2026-12-07T12:15:00Z' }),
    makePool({ id: '3', reserveUsd: 1350, volume24hUsd: 0, dexId: 'pump-fun', dexName: 'Pump.fun', createdAt: '2026-12-07T12:30:00Z' }),
    makePool({ id: '4', reserveUsd: 500, volume24hUsd: 25, dexId: 'pump-fun', dexName: 'Pump.fun', createdAt: '2026-12-07T12:45:00Z' }),
  ];

  const summary = summarizeCohort(COHORT_SPECS[1], pools);
  assert.equal(summary.n, 4);
  assert.equal(summary.stillLiquidCount, 3);
  assert.equal(summary.stillLiquidPct, 75);
  assert.equal(summary.stillTradedCount, 2);
  assert.equal(summary.stillTradedPct, 50);
  assert.equal(summary.survivedCount, 1);
  assert.equal(summary.survivedPct, 25);
  assert.equal(summary.zombieLiquidCount, 2);
  assert.equal(summary.zombieLiquidPct, 50);
  assert.equal(summary.microTradedCount, 1);
  assert.equal(summary.sampleSpanMinutes, 45);
  assert.equal(summary.dexBreakdown[0].dexId, 'pump-fun');
  assert.equal(summary.dexBreakdown[0].count, 3);
});

test('computeSurvivalScore decomposes 4 capped components and flags zombie curves honestly', () => {
  const healthy = computeSurvivalScore({
    reserveUsd: 75_000,
    volume24hUsd: 15_000,
    top10Pct: 24.5,
    mintAuthority: 'no',
    freezeAuthority: 'no',
  });
  assert.equal(healthy.total, 100);
  assert.equal(healthy.tier, 'Healthy');
  assert.equal(healthy.components.length, 4);
  assert.equal(healthy.disclaimer, SCORE_DISCLAIMER);

  const zombie = computeSurvivalScore({
    reserveUsd: 1_380,
    volume24hUsd: 0,
    top10Pct: 92.4,
    mintAuthority: 'no',
    freezeAuthority: 'no',
  });
  assert.equal(zombie.total, 32);
  assert.equal(zombie.tier, 'Zombie');
  assert.equal(zombie.components.find((c) => c.id === 'volume')?.points, 0);
  assert.equal(zombie.components.find((c) => c.id === 'holders')?.points, 0);

  const fragile = computeSurvivalScore({
    reserveUsd: 120,
    volume24hUsd: 0,
    top10Pct: 95,
    mintAuthority: 'yes',
    freezeAuthority: 'yes',
  });
  assert.equal(fragile.total, 0);
  assert.equal(fragile.tier, 'Fragile');
});

test('deriveRiskFlags emits plain-English warnings for zombie curves, concentration, and authorities', () => {
  const zombieFlags = deriveRiskFlags({
    reserveUsd: 1450,
    volume24hUsd: 0,
    dexId: 'pump-fun',
    top10Pct: 90.2,
    mintAuthority: 'yes',
    freezeAuthority: 'no',
  });
  const ids = zombieFlags.map((f) => f.id);
  assert.ok(ids.includes('zombie-reserve'));
  assert.ok(ids.includes('no-trades-24h'));
  assert.ok(ids.includes('top10-extreme'));
  assert.ok(ids.includes('mint-active'));

  const healthyFlags = deriveRiskFlags({
    reserveUsd: 25_000,
    volume24hUsd: 5_000,
    dexId: 'pumpswap',
    top10Pct: 28,
    mintAuthority: 'no',
    freezeAuthority: 'no',
  });
  const hIds = healthyFlags.map((f) => f.id);
  assert.ok(hIds.includes('active-flow'));
  assert.ok(hIds.includes('authority-renounced'));
  assert.ok(hIds.includes('migrated-amm'));
  assert.ok(hIds.includes('top10-dispersed'));
});

test('generateSnapshotInsights and pickFeaturedComparison stay synced with cohort snapshot', () => {
  const c0Pools = [makePool({ id: 'c0-1', address: 'A111111111111111111111111111111111111111111', cohortId: '0-1d', reserveUsd: 5000, volume24hUsd: 800, dexId: 'pump-fun' })];
  const c7Pools = [
    makePool({ id: 'c7-z', address: 'Z777777777777777777777777777777777777777777', cohortId: '7d', reserveUsd: 1420, volume24hUsd: 0, dexId: 'pump-fun' }),
    makePool({ id: 'c7-s', address: 'S777777777777777777777777777777777777777777', cohortId: '7d', reserveUsd: 18000, volume24hUsd: 4200, dexId: 'pumpswap', dexName: 'PumpSwap' }),
  ];
  const c14Pools = [makePool({ id: 'c14-1', address: 'B111111111111111111111111111111111111111111', cohortId: '14d', reserveUsd: 1200, volume24hUsd: 50, dexId: 'pump-fun' })];
  const c30Pools = [makePool({ id: 'c30-1', address: 'C111111111111111111111111111111111111111111', cohortId: '30d', reserveUsd: 10000, volume24hUsd: 900, dexId: 'pumpswap', dexName: 'PumpSwap' })];

  const cohorts = [
    summarizeCohort(COHORT_SPECS[0], c0Pools),
    summarizeCohort(COHORT_SPECS[1], c7Pools),
    summarizeCohort(COHORT_SPECS[2], c14Pools),
    summarizeCohort(COHORT_SPECS[3], c30Pools),
  ];
  const allPools = [...c0Pools, ...c7Pools, ...c14Pools, ...c30Pools];

  const insights = generateSnapshotInsights(cohorts);
  assert.equal(insights.length, 3);
  assert.match(insights[0].headline, /50% of 7d pools \(1\/2\)/);

  const featured = pickFeaturedComparison(allPools);
  assert.equal(featured.survivorAddress, 'S777777777777777777777777777777777777777777');
  assert.equal(featured.zombieAddress, 'Z777777777777777777777777777777777777777777');
});

test('buildXThread injects exact live state metrics, <=280 chars per post, and CoinGecko attribution', () => {
  const c0Pools = [makePool({ cohortId: '0-1d', reserveUsd: 5000, volume24hUsd: 800, dexId: 'pump-fun' })];
  const c7Pools = [
    makePool({ cohortId: '7d', reserveUsd: 1400, volume24hUsd: 0, dexId: 'pump-fun' }),
    makePool({ cohortId: '7d', reserveUsd: 3000, volume24hUsd: 200, dexId: 'pumpswap' }),
  ];
  const c14Pools = [makePool({ cohortId: '14d', reserveUsd: 1200, volume24hUsd: 50, dexId: 'pump-fun' })];
  const c30Pools = [makePool({ cohortId: '30d', reserveUsd: 10000, volume24hUsd: 900, dexId: 'pumpswap' })];

  const cohorts = [
    summarizeCohort(COHORT_SPECS[0], c0Pools),
    summarizeCohort(COHORT_SPECS[1], c7Pools),
    summarizeCohort(COHORT_SPECS[2], c14Pools),
    summarizeCohort(COHORT_SPECS[3], c30Pools),
  ];
  const allPools = [...c0Pools, ...c7Pools, ...c14Pools, ...c30Pools];
  const thread = buildXThread({
    fetchedAt: '2026-12-14T00:15:00.000Z',
    totalSampled: 5,
    cohorts,
    overall: summarizeOverall(allPools),
  });

  assert.equal(thread.length, 5);
  for (const post of thread) {
    assert.ok(post.text.length <= 280, `Post ${post.index} exceeded 280 chars: ${post.text.length}`);
  }
  assert.match(thread[0].text, /Most Solana launches look liquid\. Few still trade\./);
  assert.match(thread[0].text, /n=5/);
  assert.match(thread[0].text, /0–1d survived: 100% \(1\/1\)/);
  assert.match(thread[1].text, /50% \(1\/2\) are zombie bonding curves/);
  assert.match(thread[2].text, /pumpswap: 0% -> 100%/);
  assert.match(thread[4].text, /Powered by CoinGecko/i);
});

test('normalizeTop10Pct caps >100% bonding-curve/LP overlap and prevents >100% text in score and risk flags', () => {
  const capped = normalizeTop10Pct(202.0338, 200);
  assert.equal(capped.pct, 100);
  assert.equal(capped.wasCapped, true);
  assert.equal(capped.rawPct, 202.03);

  const score = computeSurvivalScore({
    reserveUsd: 1401,
    volume24hUsd: 0,
    dexId: 'pump-fun',
    top10Pct: 202.0338,
    mintAuthority: 'no',
    freezeAuthority: 'no',
  });
  const holderComp = score.components.find((c) => c.id === 'holders');
  assert.ok(holderComp);
  assert.equal(holderComp.points, 0);
  assert.doesNotMatch(holderComp.detail, /202/);
  assert.match(holderComp.detail, /100\.0% cap/);

  const flags = deriveRiskFlags({
    reserveUsd: 1401,
    volume24hUsd: 0,
    dexId: 'pump-fun',
    top10Pct: 202.0338,
    mintAuthority: 'no',
    freezeAuthority: 'no',
  });
  const top10Flag = flags.find((f) => f.id === 'top10-extreme');
  assert.ok(top10Flag);
  assert.doesNotMatch(top10Flag.label, /202/);
  assert.match(top10Flag.label, /100% cap · curve\/LP/);
});
