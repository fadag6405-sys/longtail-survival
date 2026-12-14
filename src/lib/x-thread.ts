import type { CohortSummary, DashboardSnapshot, XThreadPost } from './types';

function fmtUsd(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}k`;
  return `$${val.toFixed(0)}`;
}

function dexShare(c: CohortSummary, match: string): number {
  const found = c.dexBreakdown.find((d) => d.dexId === match);
  return found ? found.pct : 0;
}

export function buildXThread(
  snapshot: Pick<DashboardSnapshot, 'fetchedAt' | 'totalSampled' | 'cohorts' | 'overall'>,
): XThreadPost[] {
  const c0 = snapshot.cohorts.find((c) => c.id === '0-1d');
  const c7 = snapshot.cohorts.find((c) => c.id === '7d');
  const c14 = snapshot.cohorts.find((c) => c.id === '14d');
  const c30 = snapshot.cohorts.find((c) => c.id === '30d');

  const tsUtc = snapshot.fetchedAt.replace('T', ' ').slice(0, 16) + ' UTC';
  const totalN = snapshot.totalSampled;

  const p0 = c0 ? `${c0.survivedPct}% (${c0.survivedCount}/${c0.n})` : 'N/A';
  const p7 = c7 ? `${c7.survivedPct}% (${c7.survivedCount}/${c7.n})` : 'N/A';
  const p14 = c14 ? `${c14.survivedPct}% (${c14.survivedCount}/${c14.n})` : 'N/A';
  const p30 = c30 ? `${c30.survivedPct}% (${c30.survivedCount}/${c30.n})` : 'N/A';

  const zombie7 = c7 ? `${c7.zombieLiquidPct}% (${c7.zombieLiquidCount}/${c7.n})` : 'N/A';
  const liq7 = c7 ? `${c7.stillLiquidPct}%` : 'N/A';
  const vol7 = c7 ? `${c7.stillTradedPct}%` : 'N/A';

  const pump0 = c0 ? dexShare(c0, 'pump-fun') : 0;
  const pump30 = c30 ? dexShare(c30, 'pump-fun') : 0;
  const swap0 = c0 ? dexShare(c0, 'pumpswap') : 0;
  const swap30 = c30 ? dexShare(c30, 'pumpswap') : 0;
  const med30 = c30 ? fmtUsd(c30.medianReserveUsd) : '$0';
  const active7 = c7 ? `${c7.activeSurvivedPct}%` : 'N/A';

  return [
    {
      index: 1,
      title: '1/5 Live Cohort Hook',
      text: `Most Solana pools look "liquid" long after trading dies.\n\nn=${totalN} pools via @coingecko Megafilter (${tsUtc}):\n• 0–1d survived: ${p0}\n• 7d: ${p7}\n• 14d: ${p14}\n• 30d: ${p30}\n\nWhat reserve metrics hide:`,
    },
    {
      index: 2,
      title: '2/5 Virtual Reserve Illusion',
      text: `Survival = Reserve >= $1,000 AND 24h Vol > $0.\n\nIn 7d (n=${c7?.n ?? 0}):\n• ${liq7} show >= $1k reserve\n• Only ${vol7} saw ANY 24h volume\n• ${zombie7} are zombie bonding curves ($0 traded)\n• Active (>=$100/d): ${active7}`,
    },
    {
      index: 3,
      title: '3/5 Survivorship Bias (30d > 7d)',
      text: `Why does 30d survival (${p30}, med ${med30}) exceed 7d?\n\nDead curves drop out while migrated AMMs stay indexed:\n• pump-fun: ${pump0}% (0–1d) -> ${pump30}% (30d)\n• pumpswap: ${swap0}% -> ${swap30}%`,
    },
    {
      index: 4,
      title: '4/5 Sampling Span Reality',
      text: `sort=pool_created_at_desc compresses newer windows:\n• 0–1d spans ~${c0?.sampleSpanMinutes ?? 0}m\n• 7d spans ~${c7?.sampleSpanMinutes ?? 0}m\n• 14d spans ~${c14?.sampleSpanMinutes ?? 0}m\n• 30d spans ~${c30?.sampleSpanMinutes ?? 0}m\n\nIndexed pool benchmark, NOT a launchpad census.`,
    },
    {
      index: 5,
      title: '5/5 Explore Live Data',
      text: `Explore LongTail Survival:\n• 4-stage attrition funnel\n• Cohort percentiles & DEX mix\n• Live token drill-down & hourly flow\n\nSnapshot: ${tsUtc} | n=${totalN} pools\nPowered by CoinGecko Analyst API`,
    },
  ];
}
