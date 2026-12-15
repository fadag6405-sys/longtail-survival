'use client';

import { useState } from 'react';
import { Braces, Check, Copy } from 'lucide-react';
import type { DashboardSnapshot } from '@/lib/types';

interface Props {
  snapshot: DashboardSnapshot;
}

export function XThreadPanel({ snapshot }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { xThread: posts, fetchedAt, totalSampled } = snapshot;

  function handleCopy(id: string, text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    });
  }

  const fullThreadText = posts.map((p) => `${p.index}/${posts.length}\n${p.text}`).join('\n\n---\n\n');

  const snapshotJson = JSON.stringify(
    {
      project: 'LongTail Survival',
      fetchedAt,
      sourceMode: snapshot.sourceMode,
      totalSampled,
      definitions: {
        stillLiquid: 'reserve_in_usd >= 1000',
        stillTraded: 'volume_usd.h24 > 0',
        survived: 'stillLiquid && stillTraded',
        zombieCurve: 'reserve_in_usd >= 1000 && volume_usd.h24 == 0',
        activeFlow: 'reserve_in_usd >= 1000 && volume_usd.h24 >= 100',
      },
      overall: snapshot.overall,
      cohorts: snapshot.cohorts.map((c) => ({
        id: c.id,
        n: c.n,
        stillLiquidPct: c.stillLiquidPct,
        stillTradedPct: c.stillTradedPct,
        survivedPct: c.survivedPct,
        survivedCount: c.survivedCount,
        zombieLiquidPct: c.zombieLiquidPct,
        zombieLiquidCount: c.zombieLiquidCount,
        activeSurvivedPct: c.activeSurvivedPct,
        medianReserveUsd: Number(c.medianReserveUsd.toFixed(2)),
        medianVolume24hUsd: Number(c.medianVolume24hUsd.toFixed(2)),
        sampleSpanMinutes: c.sampleSpanMinutes,
      })),
      attribution: 'Data powered by CoinGecko Onchain API (GeckoTerminal). Not financial advice.',
    },
    null,
    2,
  );

  return (
    <section id="thread" className="lt-glass-panel rounded-[20px] border border-[#223149] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#223149] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
            <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
              05A
            </span>
            <span className="text-[#94A3B8]">SHAREABLE X THREAD · SYNCED TO LIVE SNAPSHOT</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#00C896]/40 bg-[#00C896]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00C896]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00C896]" />
              SYNCED
            </span>
          </div>
          <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#F4F7FB] sm:text-2xl">
            Copy-ready 5-post research thread (every stat matches live tables)
          </h2>
          <p className="mt-1 font-mono-num text-[11px] text-[#94A3B8]">
            Generated from n={totalSampled} pools · {fetchedAt.replace('T', ' ').slice(0, 16)} UTC
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy('json', snapshotJson)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 font-mono-num text-xs font-medium transition ${
              copiedId === 'json'
                ? 'border-[#00C896] bg-[#00C896]/15 text-[#00C896]'
                : 'border-[#2E4261] bg-[#0E1622] text-[#CBD5E1] hover:border-[#00C896] hover:text-[#F4F7FB]'
            }`}
          >
            {copiedId === 'json' ? <Check className="h-3.5 w-3.5" /> : <Braces className="h-3.5 w-3.5" />}
            {copiedId === 'json' ? 'Copied JSON' : 'Copy Snapshot JSON'}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('all', fullThreadText)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 font-mono-num text-xs font-semibold transition ${
              copiedId === 'all'
                ? 'border-[#00C896] bg-[#00C896] text-[#070B12]'
                : 'border-[#00C896]/50 bg-[#00C896]/15 text-[#00C896] hover:bg-[#00C896] hover:text-[#070B12]'
            }`}
          >
            {copiedId === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedId === 'all' ? 'Copied Full Thread' : 'Copy Full 5-Post Thread'}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {posts.map((post) => {
          const isCopied = copiedId === `post-${post.index}`;
          const withinLimit = post.text.length <= 280;
          return (
            <article
              key={post.index}
              className={`lt-inner-card flex flex-col justify-between rounded-[14px] border p-4 transition ${
                isCopied ? 'border-[#00C896]/60 bg-[#00C896]/[0.06]' : 'border-[#223149]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-[#223149] pb-2">
                  <span className="font-mono-num text-[11px] font-semibold text-[#F4F7FB]">{post.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-num text-[10px] font-semibold ${
                      withinLimit
                        ? 'bg-[#00C896]/12 text-[#00C896]'
                        : 'bg-[#F6465D]/15 text-[#F6465D]'
                    }`}
                  >
                    {post.text.length}/280
                  </span>
                </div>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#CBD5E1]">
                  {post.text}
                </pre>
              </div>

              <div className="mt-3.5 flex justify-end border-t border-[#223149] pt-2.5">
                <button
                  type="button"
                  onClick={() => handleCopy(`post-${post.index}`, post.text)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono-num text-[11px] font-medium transition ${
                    isCopied
                      ? 'border-[#00C896] bg-[#00C896]/15 text-[#00C896]'
                      : 'border-[#223149] bg-[#131E2E] text-[#CBD5E1] hover:border-[#00C896] hover:text-[#00C896]'
                  }`}
                >
                  {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {isCopied ? 'Copied' : `Copy ${post.index}/5`}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
