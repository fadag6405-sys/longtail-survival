import assert from 'node:assert/strict';
import test from 'node:test';
import { COHORT_SPECS, LOCKED_DEFINITION, classifyPool, percentile, summarizeCohort, summarizeOverall } from '../src/lib/survival.ts';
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
    baseAddress: overrides.baseAddress ?? null,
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

test('buildXThread injects exact live state metrics and CoinGecko attribution', () => {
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
  assert.match(thread[0].text, /n=5/);
  assert.match(thread[0].text, /0–1d survived: 100% \(1\/1\)/);
  assert.match(thread[1].text, /50% \(1\/2\) are zombie bonding curves/);
  assert.match(thread[2].text, /pumpswap: 0% -> 100%/);
  assert.match(thread[4].text, /Powered by CoinGecko/i);
});
