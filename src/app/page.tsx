import { DashboardClient } from '@/components/DashboardClient';
import { getDashboardSnapshot } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let initialSnapshot = null;
  let errorMsg: string | null = null;

  try {
    initialSnapshot = await getDashboardSnapshot({ pagesPerCohort: 5 });
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : 'Unable to reach CoinGecko Onchain API.';
  }

  if (initialSnapshot) {
    return <DashboardClient initialSnapshot={initialSnapshot} />;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <div className="rounded-lg border border-[#F6465D]/40 bg-[#151B24] p-6">
        <p className="font-mono-num text-xs uppercase tracking-widest text-[#FACC15]">LongTail Survival</p>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-[#F8FAFC]">Server Snapshot Unavailable</h1>
        <p className="mt-2 text-sm text-[#CBD5E1]">{errorMsg}</p>
        <p className="mt-4 text-xs text-[#94A3B8]">
          Verify that <code className="font-mono-num text-[#F8FAFC]">COINGECKO_API_KEY</code> is configured in your
          server environment.
        </p>
      </div>
    </main>
  );
}
