'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { PoolDrilldownDetail } from '@/lib/coingecko';
import type { PoolRecord } from '@/lib/types';

interface Props {
  pool: PoolRecord | null;
  onClose: () => void;
}

function fmtUsd(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(2)}k`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  if (v === 0) return '$0.00';
  return `$${v.toPrecision(4)}`;
}

export function PoolDrilldownDrawer({ pool, onClose }: Props) {
  const [loaded, setLoaded] = useState<{ address: string; detail: PoolDrilldownDetail | null } | null>(null);
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);

  useEffect(() => {
    if (!pool) return;
    let cancelled = false;
    const targetAddr = pool.address;

    fetch(`/api/pool/${encodeURIComponent(targetAddr)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PoolDrilldownDetail | null) => {
        if (!cancelled) setLoaded({ address: targetAddr, detail: data });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ address: targetAddr, detail: null });
      });

    return () => {
      cancelled = true;
    };
  }, [pool]);

  if (!pool) return null;

  const isCurrent = loaded?.address === pool.address;
  const loading = !isCurrent;
  const detail = isCurrent ? loaded.detail : null;

  const buyRatio = pool.tx24h > 0 ? Math.round((pool.buys24h / pool.tx24h) * 100) : 50;

  const copyText = (val: string) => {
    navigator.clipboard.writeText(val).catch(() => {});
    setCopiedAddr(val);
    setTimeout(() => setCopiedAddr(null), 1500);
  };

  const candles = detail?.ohlcvHourly ?? [];
  const closes = candles.map((c) => c.close);
  const minClose = closes.length > 0 ? Math.min(...closes) : 0;
  const maxClose = closes.length > 0 ? Math.max(...closes) : 1;
  const range = Math.max(1e-12, maxClose - minClose);

  const svgPoints = closes
    .map((c, i) => {
      const x = closes.length === 1 ? 150 : (i / (closes.length - 1)) * 300;
      const y = 70 - ((c - minClose) / range) * 56;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-[#252c37] bg-[#0e1217] p-6">
        <div className="flex items-start justify-between border-b border-[#252c37] pb-4">
          <div>
            <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#e86a42]">
              Token Drill-Down · Cohort {pool.cohortId}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-[#ece8df]">{pool.name}</h3>
            <p className="mt-0.5 text-xs text-[#98a2b3]">
              {pool.baseName} · DEX: <span className="font-mono-num text-[#ece8df]">{pool.dexName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drill-down"
            className="cursor-pointer rounded border border-[#252c37] p-1.5 text-[#98a2b3] hover:border-[#343d4b] hover:text-[#ece8df]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded border border-[#252c37] bg-[#12161c] p-3">
            <div className="text-[11px] text-[#98a2b3]">Liquidity Rule (&gt;= $1,000)</div>
            <div className="mt-1 font-mono-num text-base font-semibold text-[#ece8df]">
              {fmtUsd(pool.reserveUsd)}{' '}
              <span className={`text-xs ${pool.stillLiquid ? 'text-[#2dc98a]' : 'text-[#e05d6f]'}`}>
                ({pool.stillLiquid ? 'PASS' : 'FAIL'})
              </span>
            </div>
          </div>
          <div className="rounded border border-[#252c37] bg-[#12161c] p-3">
            <div className="text-[11px] text-[#98a2b3]">24h Volume Rule (&gt; $0)</div>
            <div className="mt-1 font-mono-num text-base font-semibold text-[#ece8df]">
              {fmtUsd(pool.volume24hUsd)}{' '}
              <span className={`text-xs ${pool.stillTraded ? 'text-[#2dc98a]' : 'text-[#e3b341]'}`}>
                ({pool.stillTraded ? 'PASS' : 'ZERO'})
              </span>
            </div>
          </div>
          <div className="rounded border border-[#252c37] bg-[#12161c] p-3">
            <div className="text-[11px] text-[#98a2b3]">Token Price / FDV</div>
            <div className="mt-1 font-mono-num text-sm font-semibold text-[#ece8df]">
              {fmtUsd(pool.priceUsd)} · {fmtUsd(pool.fdvUsd)}
            </div>
          </div>
          <div className="rounded border border-[#252c37] bg-[#12161c] p-3">
            <div className="text-[11px] text-[#98a2b3]">Pool Age</div>
            <div className="mt-1 font-mono-num text-sm font-semibold text-[#ece8df]">
              {pool.ageHours.toFixed(1)}h ({(pool.ageHours / 24).toFixed(1)}d)
            </div>
          </div>
        </div>

        <div className="mt-4 rounded border border-[#252c37] bg-[#12161c] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#ece8df]">24h Transaction Split ({pool.tx24h} total)</span>
            <span className="font-mono-num text-[#98a2b3]">
              <span className="text-[#2dc98a]">{pool.buys24h} Buys</span> /{' '}
              <span className="text-[#e05d6f]">{pool.sells24h} Sells</span>
            </span>
          </div>
          <div className="mt-2 flex h-2 w-full overflow-hidden rounded-sm bg-[#1a2029]">
            <div className="bg-[#2dc98a]" style={{ width: `${pool.tx24h > 0 ? buyRatio : 0}%` }} />
            <div className="bg-[#e05d6f]" style={{ width: `${pool.tx24h > 0 ? 100 - buyRatio : 0}%` }} />
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {[
              ['5m', pool.priceChangeM5],
              ['1h', pool.priceChangeH1],
              ['6h', pool.priceChangeH6],
              ['24h', pool.priceChangeH24],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded bg-[#0e1217] py-1.5">
                <div className="text-[10px] text-[#98a2b3]">{label}</div>
                <div
                  className={`font-mono-num text-xs font-medium ${
                    typeof val === 'number' && val > 0
                      ? 'text-[#2dc98a]'
                      : typeof val === 'number' && val < 0
                        ? 'text-[#e05d6f]'
                        : 'text-[#98a2b3]'
                  }`}
                >
                  {typeof val === 'number' ? `${val > 0 ? '+' : ''}${val.toFixed(1)}%` : '—'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded border border-[#252c37] bg-[#12161c] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#ece8df]">24h Hourly Price Trajectory</span>
            {detail?.lockedLiquidityPct !== null && detail?.lockedLiquidityPct !== undefined && (
              <span className="font-mono-num text-[11px] text-[#98a2b3]">
                Locked LP: {detail.lockedLiquidityPct}%
              </span>
            )}
          </div>
          <div className="mt-3">
            {loading ? (
              <div className="flex h-20 items-center justify-center font-mono-num text-xs text-[#98a2b3]">
                Fetching hourly OHLCV via CoinGecko server proxy...
              </div>
            ) : closes.length >= 2 ? (
              <svg viewBox="0 0 300 80" className="h-20 w-full">
                <polyline fill="none" stroke="#e86a42" strokeWidth="2" points={svgPoints} />
              </svg>
            ) : (
              <div className="flex h-20 items-center justify-center text-xs text-[#98a2b3]">
                No recent hourly candles (0-trade or dormant pool).
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-2 rounded border border-[#252c37] bg-[#12161c] p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#98a2b3]">Pool Address:</span>
            <button
              type="button"
              onClick={() => copyText(pool.address)}
              className="inline-flex cursor-pointer items-center gap-1.5 font-mono-num text-[#ece8df] hover:text-[#e86a42]"
            >
              {pool.address.slice(0, 10)}...{pool.address.slice(-6)}
              {copiedAddr === pool.address ? <Check className="h-3.5 w-3.5 text-[#2dc98a]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
          {pool.baseAddress && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#98a2b3]">Token Mint:</span>
              <button
                type="button"
                onClick={() => copyText(pool.baseAddress ?? '')}
                className="inline-flex cursor-pointer items-center gap-1.5 font-mono-num text-[#ece8df] hover:text-[#e86a42]"
              >
                {pool.baseAddress.slice(0, 10)}...{pool.baseAddress.slice(-6)}
                {copiedAddr === pool.baseAddress ? <Check className="h-3.5 w-3.5 text-[#2dc98a]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[#98a2b3]">Created UTC:</span>
            <span className="font-mono-num text-[#ece8df]">{pool.createdAt}</span>
          </div>
          <div className="pt-2">
            <a
              href={`https://www.geckoterminal.com/solana/pools/${pool.address}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#e86a42] hover:underline"
            >
              Inspect on GeckoTerminal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
