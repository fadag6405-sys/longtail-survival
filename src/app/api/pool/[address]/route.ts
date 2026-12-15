import { NextRequest, NextResponse } from 'next/server';
import { getPoolDetail } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

function sanitizeDetailError(err: unknown): { message: string; status: number } {
  if (err instanceof Error) {
    if (err.message.includes('Invalid')) return { message: 'Invalid Solana pool address.', status: 400 };
    if (err.message.includes('not found')) return { message: 'Pool not found on CoinGecko Onchain.', status: 404 };
    if (err.message.includes('rate-limited')) return { message: 'CoinGecko API temporarily rate-limited. Retry shortly.', status: 429 };
    if (err.message.includes('not set')) return { message: 'Server CoinGecko configuration is missing.', status: 500 };
  }
  return { message: 'Failed to load pool drill-down data.', status: 502 };
}

export async function GET(req: NextRequest, context: { params: Promise<{ address: string }> }) {
  try {
    const { address } = await context.params;
    const mintHint = req.nextUrl.searchParams.get('mint');
    const detail = await getPoolDetail(address, mintHint);
    return NextResponse.json(detail, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const { message, status } = sanitizeDetailError(err);
    return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
}
