'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { XThreadPost } from '@/lib/types';

interface Props {
  posts: XThreadPost[];
  fetchedAt: string;
  totalSampled: number;
}

export function XThreadPanel({ posts, fetchedAt, totalSampled }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleCopy(id: string, text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    });
  }

  const fullThreadText = posts.map((p) => `${p.index}/${posts.length}\n${p.text}`).join('\n\n---\n\n');

  return (
    <section id="thread" className="rounded-lg border border-[#232B36] bg-[#151B24] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#232B36] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.16em]">
            <span className="rounded bg-[#1B2330] px-1.5 py-0.5 font-semibold text-[#FACC15]">05A</span>
            <span className="text-[#7E8B9E]">SHAREABLE X THREAD · SYNCED TO LIVE SNAPSHOT</span>
          </div>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#F3F6FA] sm:text-2xl">
            Copy-ready 5-post research thread (every stat matches live tables)
          </h2>
          <p className="mt-1 font-mono-num text-[11px] text-[#7E8B9E]">
            Generated from n={totalSampled} pools · {fetchedAt.replace('T', ' ').slice(0, 16)} UTC
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('all', fullThreadText)}
          className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded border border-[#00C896]/50 bg-[#00C896]/15 px-3.5 py-2 font-mono-num text-xs font-semibold text-[#00C896] transition hover:bg-[#00C896] hover:text-[#0A0E14]"
        >
          {copiedId === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedId === 'all' ? 'Copied Full Thread' : 'Copy Full 5-Post Thread'}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {posts.map((post) => {
          const isCopied = copiedId === `post-${post.index}`;
          const withinLimit = post.text.length <= 280;
          return (
            <article
              key={post.index}
              className="flex flex-col justify-between rounded-md border border-[#232B36] bg-[#11161D] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-[#232B36] pb-2">
                  <span className="font-mono-num text-[11px] font-semibold text-[#F3F6FA]">{post.title}</span>
                  <span
                    className={`font-mono-num text-[10px] ${withinLimit ? 'text-[#00C896]' : 'text-[#F6465D]'}`}
                  >
                    {post.text.length}/280
                  </span>
                </div>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#C4CDD8]">
                  {post.text}
                </pre>
              </div>

              <div className="mt-3.5 flex justify-end border-t border-[#232B36] pt-2.5">
                <button
                  type="button"
                  onClick={() => handleCopy(`post-${post.index}`, post.text)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#232B36] bg-[#151B24] px-2.5 py-1 font-mono-num text-[11px] text-[#C4CDD8] transition hover:border-[#00C896] hover:text-[#00C896]"
                >
                  {isCopied ? <Check className="h-3 w-3 text-[#00C896]" /> : <Copy className="h-3 w-3" />}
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
