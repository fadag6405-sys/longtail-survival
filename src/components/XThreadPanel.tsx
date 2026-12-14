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
  const [copiedId, setCopiedId] = useState<number | 'all' | null>(null);

  const copyPost = (id: number, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const copyAll = () => {
    const joined = posts.map((p) => p.text).join('\n\n---\n\n');
    navigator.clipboard.writeText(joined).catch(() => {});
    setCopiedId('all');
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <section className="rounded-lg border border-[#252c37] bg-[#12161c] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#252c37] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#e86a42]">
            Media &amp; Distribution Engine
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#ece8df]">
            Copy X Thread (Live State Synced · n={totalSampled})
          </h2>
          <p className="mt-0.5 text-xs text-[#98a2b3]">
            Generated deterministically from current snapshot ({fetchedAt.replace('T', ' ').slice(0, 19)} UTC). Every stat matches the tables above.
          </p>
        </div>

        <button
          type="button"
          onClick={copyAll}
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded bg-[#e86a42] px-3.5 py-2 text-xs font-semibold text-[#0b0d10] transition hover:bg-[#f07b55]"
        >
          {copiedId === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedId === 'all' ? 'Copied All 5 Posts' : 'Copy X Thread'}
        </button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <article key={post.index} className="flex flex-col justify-between rounded border border-[#252c37] bg-[#0e1217] p-4">
            <div>
              <div className="flex items-center justify-between border-b border-[#1e242e] pb-2">
                <span className="font-mono-num text-xs font-semibold text-[#ece8df]">{post.title}</span>
                <span
                  className={`font-mono-num text-[11px] ${
                    post.text.length > 280 ? 'text-[#e3b341]' : 'text-[#98a2b3]'
                  }`}
                >
                  {post.text.length}/280
                </span>
              </div>
              <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-[#d7d2c8]">{post.text}</p>
            </div>
            <div className="mt-3 flex justify-end border-t border-[#1e242e] pt-2.5">
              <button
                type="button"
                onClick={() => copyPost(post.index, post.text)}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#252c37] bg-[#12161c] px-2.5 py-1 text-[11px] font-medium text-[#ece8df] hover:border-[#343d4b]"
              >
                {copiedId === post.index ? (
                  <>
                    <Check className="h-3 w-3 text-[#2dc98a]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy Post {post.index}
                  </>
                )}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
