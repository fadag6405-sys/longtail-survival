import { NextRequest, NextResponse } from 'next/server';
import { getDashboardSnapshot } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

function sanitizeClientError(err: unknown): string {
  if (err instanceof Error) {
    if (err.message.includes('rate-limited')) return 'CoinGecko API temporarily rate-limited. Retry in a few seconds.';
    if (err.message.includes('authorization')) return 'Upstream API authorization error.';
    if (err.message.includes('not set')) return 'Server CoinGecko configuration is missing.';
    if (err.message.includes('timed out')) return 'CoinGecko upstream timed out.';
  }
  return 'Failed to load CoinGecko cohort snapshot.';
}

export async function GET(req: NextRequest) {
  try {
    const rawPages = Number(req.nextUrl.searchParams.get('pages') ?? '5');
    const pagesPerCohort = [5, 8, 10].includes(rawPages) ? rawPages : 5;
    const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';

    const snapshot = await getDashboardSnapshot({ pagesPerCohort, forceRefresh });
    return NextResponse.json(snapshot, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { error: sanitizeClientError(err) },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
