import { DashboardClient } from '@/components/DashboardClient';
import { getDashboardSnapshot } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let initialSnapshot = null;
  let errorMsg: string | null = null;

  try {
    initialSnapshot = await getDashboardSnapshot({ pagesPerCohort: 5 });
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : 'Unable to reach CoinGecko Onchain API';
  }

  if (initialSnapshot) {
    return <DashboardClient initialSnapshot={initialSnapshot} />;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <div className="rounded-lg border border-[#e05d6f]/40 bg-[#12161c] p-6">
        <p className="font-mono-num text-xs uppercase tracking-widest text-[#e86a42]">LongTail Survival</p>
        <h1 className="mt-2 text-xl font-semibold text-[#ece8df]">Server Snapshot Unavailable</h1>
        <p className="mt-2 text-sm text-[#98a2b3]">{errorMsg}</p>
        <p className="mt-4 text-xs text-[#98a2b3]">
          Verify that <code className="text-[#ece8df]">COINGECKO_API_KEY</code> is configured in your server environment.
        </p>
      </div>
    </main>
  );
}
