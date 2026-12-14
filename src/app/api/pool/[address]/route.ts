import { NextRequest, NextResponse } from 'next/server';
import { getPoolDetail } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, context: { params: Promise<{ address: string }> }) {
  try {
    const { address } = await context.params;
    const detail = await getPoolDetail(address);
    return NextResponse.json(detail, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load pool detail';
    const status = message.includes('Invalid') ? 400 : 502;
    return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
}
