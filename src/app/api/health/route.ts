import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const hasApiKey = Boolean(process.env.COINGECKO_API_KEY?.trim());
  return NextResponse.json(
    {
      ok: hasApiKey,
      hasApiKey,
      timestamp: new Date().toISOString(),
    },
    { status: hasApiKey ? 200 : 500, headers: { 'Cache-Control': 'no-store' } },
  );
}
