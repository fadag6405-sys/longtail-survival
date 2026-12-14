import { NextRequest, NextResponse } from 'next/server';
import { getDashboardSnapshot } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const rawPages = Number(req.nextUrl.searchParams.get('pages') ?? '5');
    const pagesPerCohort = [5, 8, 10].includes(rawPages) ? rawPages : 5;
    const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';

    const snapshot = await getDashboardSnapshot({ pagesPerCohort, forceRefresh });
    return NextResponse.json(snapshot, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load CoinGecko cohort snapshot';
    return NextResponse.json({ error: message }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
