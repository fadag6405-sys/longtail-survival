'use client';

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { SCORE_DISCLAIMER, normalizeTop10Pct } from '@/lib/survival';
import type { OhlcvCandle, PoolDrilldownDetail, PoolRecord, RiskFlag } from '@/lib/types';

interface Props {
  pool: PoolRecord | null;
  featuredSurvivor?: PoolRecord | null;
  featuredZombie?: PoolRecord | null;
  onSelectPool?: (pool: PoolRecord) => void;
  onClose: () => void;
}

function fmtUsd(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(2)}k`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  if (v > 0) return `$${v.toFixed(4)}`;
  return '$0';
}

function fmtPrice(v: number | null): string {
  if (v === null || !Number.isFinite(v) || v <= 0) return '—';
  if (v >= 1) return `$${v.toFixed(4)}`;
  if (v >= 0.0001) return `$${v.toFixed(6)}`;
  return `$${v.toExponential(2)}`;
}

function shortAddr(addr: string): string {
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 5)}…${addr.slice(-4)}`;
}

function tierColor(tier: 'Healthy' | 'Watch' | 'Zombie' | 'Fragile'): string {
  if (tier === 'Healthy') return 'border-[#00C896]/45 bg-[#00C896]/15 text-[#00C896]';
  if (tier === 'Watch') return 'border-[#FFD21F]/45 bg-[#FFD21F]/12 text-[#FFD21F]';
  if (tier === 'Zombie') return 'border-[#FFB224]/45 bg-[#FFB224]/15 text-[#FFB224]';
  return 'border-[#F6465D]/45 bg-[#F6465D]/15 text-[#F6465D]';
}

function flagStyle(sev: RiskFlag['severity']): string {
  if (sev === 'positive') return 'border-[#00C896]/35 bg-[#00C896]/10 text-[#00C896]';
  if (sev === 'warning') return 'border-[#FFB224]/35 bg-[#FFB224]/10 text-[#FFB224]';
  if (sev === 'danger') return 'border-[#F6465D]/35 bg-[#F6465D]/10 text-[#F6465D]';
  return 'border-[#313C4B] bg-[#151B24] text-[#CBD5E1]';
}

function OhlcvSparkline({ candles, volume24hUsd }: { candles: OhlcvCandle[]; volume24hUsd: number }) {
  if (candles.length === 0) {
    return (
      <div className="rounded border border-[#232B36] bg-[#0A0E14] px-3.5 py-4 text-xs text-[#94A3B8]">
        No hourly OHLCV candles returned for the last 24h (consistent with an inactive or zero-volume bonding curve).
      </div>
    );
  }

  const w = 440;
  const h = 92;
  const padX = 8;
  const padY = 10;

  // Explicit flat-line rendering when only 1 candle exists (fixes invisible single-point polyline on 7d zombies)
  if (candles.length === 1) {
    const only = candles[0];
    const midY = h / 2;
    const isZero24h = volume24hUsd <= 0;
    return (
      <div className="rounded border border-[#232B36] bg-[#0A0E14] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono-num text-[11px] text-[#94A3B8]">
          <span className="text-[#FFB224]">
            {isZero24h ? '1 historical candle · $0 in last 24h' : '1 hourly candle · Flat / inactive curve'}
          </span>
          <span>
            Close: <span className="text-[#CBD5E1]">{fmtPrice(only.close)}</span>
          </span>
          <span>
            {isZero24h ? (
              <>
                Last candle: <span className="text-[#94A3B8]">{fmtUsd(only.volumeUsd)}</span>
              </>
            ) : (
              <>
                Vol: <span className="text-[#CBD5E1]">{fmtUsd(only.volumeUsd)}</span>
              </>
            )}
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[88px] w-full overflow-visible" role="img" aria-label="Flat 24-hour price sparkline">
          <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="#1B2430" strokeWidth={1} />
          <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#1B2430" strokeWidth={1} />
          <line
            x1={padX}
            y1={midY}
            x2={w - padX}
            y2={midY}
            stroke="#FFB224"
            strokeWidth={2}
            strokeDasharray="5 5"
          />
          <circle cx={w / 2} cy={midY} r={4.5} fill="#FFB224" stroke="#0A0E14" strokeWidth={2} />
        </svg>
      </div>
    );
  }

  const closes = candles.map((c) => c.close);
  const minP = Math.min(...closes);
  const maxP = Math.max(...closes);
  const isFlatSeries = Math.abs(maxP - minP) <= Math.max(maxP * 1e-9, 1e-18);
  const span = isFlatSeries ? 1 : maxP - minP;
  const totalCandleVol = candles.reduce((acc, c) => acc + c.volumeUsd, 0);

  const coords = candles.map((c, idx) => {
    const x = padX + (idx / (candles.length - 1)) * (w - padX * 2);
    const y = isFlatSeries ? h / 2 : padY + (1 - (c.close - minP) / span) * (h - padY * 2);
    return { x, y };
  });

  const pts = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  const isUp = closes[closes.length - 1] >= closes[0];
  const stroke = isFlatSeries ? '#FFB224' : isUp ? '#00C896' : '#F6465D';
  const lastPt = coords[coords.length - 1];
  const areaPoints = `${coords[0].x.toFixed(1)},${h - padY} ${pts.join(' ')} ${lastPt.x.toFixed(1)},${h - padY}`;

  return (
    <div className="rounded border border-[#232B36] bg-[#0A0E14] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono-num text-[11px] text-[#94A3B8]">
        <span>{candles.length} hourly candles</span>
        <span>
          Range: <span className="text-[#CBD5E1]">{fmtPrice(minP)}</span> –{' '}
          <span className="text-[#CBD5E1]">{fmtPrice(maxP)}</span>
        </span>
        <span>
          Vol sum: <span className="text-[#F8FAFC]">{fmtUsd(totalCandleVol)}</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[88px] w-full overflow-visible" role="img" aria-label="24-hour price sparkline">
        <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="#1B2430" strokeWidth={1} />
        <line x1={padX} y1={h / 2} x2={w - padX} y2={h / 2} stroke="#1B2430" strokeWidth={1} strokeDasharray="3 4" />
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#1B2430" strokeWidth={1} />
        <polygon points={areaPoints} fill={stroke} fillOpacity={0.12} />
        <polyline fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" points={pts.join(' ')} />
        <circle cx={lastPt.x} cy={lastPt.y} r={3.5} fill={stroke} stroke="#0A0E14" strokeWidth={1.5} />
      </svg>
    </div>
  );
}

function DrawerSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading live on-chain audit">
      <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="skeleton-bar h-3 w-36 rounded" />
            <div className="skeleton-bar h-8 w-28 rounded" />
          </div>
          <div className="space-y-2 text-right">
            <div className="skeleton-bar ml-auto h-3 w-24 rounded" />
            <div className="skeleton-bar ml-auto h-6 w-16 rounded" />
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <div className="skeleton-bar h-2.5 w-28 rounded" />
                <div className="skeleton-bar h-2.5 w-10 rounded" />
              </div>
              <div className="skeleton-bar h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
        <div className="skeleton-bar h-3 w-32 rounded" />
        <div className="mt-3 flex flex-wrap gap-2">
          <div className="skeleton-bar h-6 w-28 rounded" />
          <div className="skeleton-bar h-6 w-24 rounded" />
          <div className="skeleton-bar h-6 w-36 rounded" />
        </div>
      </div>

      <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
        <div className="skeleton-bar h-3 w-44 rounded" />
        <div className="skeleton-bar mt-3 h-24 w-full rounded" />
      </div>
    </div>
  );
}

export function PoolDrilldownDrawer({
  pool,
  featuredSurvivor,
  featuredZombie,
  onSelectPool,
  onClose,
}: Props) {
  const [retryState, setRetryState] = useState<{ address: string; nonce: number }>({ address: '', nonce: 0 });
  const [cacheMap, setCacheMap] = useState<Record<string, PoolDrilldownDetail>>({});
  const [loaded, setLoaded] = useState<{
    key: string;
    detail: PoolDrilldownDetail | null;
    error: string | null;
  } | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const isRetryingCurrent = Boolean(pool && retryState.address === pool.address && retryState.nonce > 0);
  const cachedDetail = pool && !isRetryingCurrent ? (cacheMap[pool.address] ?? null) : null;
  const requestKey = pool ? `${pool.address}:${isRetryingCurrent ? retryState.nonce : 0}` : '';

  // Warm Proof B (7d Zombie) & Proof A (Survivor) sequentially on idle so drawer comparison switches instantly
  useEffect(() => {
    const targets = [featuredZombie, featuredSurvivor].filter((item): item is PoolRecord => Boolean(item));
    if (targets.length === 0) return;

    const controller = new AbortController();
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const warmSequential = async () => {
      for (const target of targets) {
        if (controller.signal.aborted) return;
        const qs = target.baseAddress ? `?mint=${encodeURIComponent(target.baseAddress)}` : '';
        try {
          const res = await fetch(`/api/pool/${target.address}${qs}`, { signal: controller.signal });
          if (!res.ok) continue;
          const data = (await res.json()) as PoolDrilldownDetail;
          if (!controller.signal.aborted) {
            setCacheMap((prev) => (prev[target.address] ? prev : { ...prev, [target.address]: data }));
          }
        } catch {
          // Silent best-effort pre-warm; active drawer fetch handles retries & error display
        }
        await new Promise((r) => setTimeout(r, 350));
      }
    };

    timerId = setTimeout(() => {
      void warmSequential();
    }, 500);

    return () => {
      if (timerId) clearTimeout(timerId);
      controller.abort();
    };
  }, [featuredSurvivor, featuredZombie]);

  useEffect(() => {
    if (!pool || cachedDetail) return;
    const controller = new AbortController();
    const qs = pool.baseAddress ? `?mint=${encodeURIComponent(pool.baseAddress)}` : '';

    fetch(`/api/pool/${pool.address}${qs}`, { signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `HTTP ${res.status}`);
        }
        return (await res.json()) as PoolDrilldownDetail;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setCacheMap((prev) => ({ ...prev, [pool.address]: data }));
          setLoaded({ key: requestKey, detail: data, error: null });
          setRetryState((prev) => (prev.address === pool.address ? { address: '', nonce: 0 } : prev));
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLoaded({
            key: requestKey,
            detail: null,
            error: err instanceof Error ? err.message : 'Unable to load pool drill-down',
          });
        }
      });

    return () => controller.abort();
  }, [pool, cachedDetail, requestKey]);

  const isCurrent = Boolean(pool && (cachedDetail || loaded?.key === requestKey));
  const loading = Boolean(pool) && !isCurrent;
  const detail = cachedDetail ?? (isCurrent ? (loaded?.detail ?? null) : null);
  const error = cachedDetail ? null : isCurrent ? (loaded?.error ?? null) : null;

  function copyAddress(text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 1500);
    });
  }

  const rawSumTopHolders =
    detail && detail.topHolders.length > 0
      ? Number(detail.topHolders.reduce((acc, h) => acc + h.percentage, 0).toFixed(2))
      : null;
  const normTop10 = normalizeTop10Pct(detail?.tokenInfo?.top10Pct, rawSumTopHolders);
  const effectiveTop10 = normTop10.pct;
  const wasCurveLpCap =
    normTop10.wasCapped ||
    Boolean(detail?.riskFlags.some((f) => f.id === 'top10-extreme' && f.label.includes('curve/LP'))) ||
    (rawSumTopHolders !== null && rawSumTopHolders > 100.5);
  const top10BarColor =
    effectiveTop10 === null
      ? '#475569'
      : effectiveTop10 >= 80
        ? '#F6465D'
        : effectiveTop10 >= 50
          ? '#FFB224'
          : '#00C896';

  const canSwitchProof = Boolean(onSelectPool && (featuredSurvivor || featuredZombie));

  return (
    <Dialog.Root open={Boolean(pool)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-overlay-in fixed inset-0 z-40 bg-[#070B12]/80 backdrop-blur-[3px]" />
        <Dialog.Content className="animate-drawer-in fixed top-0 right-0 z-50 flex h-full w-full max-w-[560px] flex-col border-l border-[#223149] bg-[#070B12] text-[#F4F7FB] shadow-2xl focus:outline-none">
          {pool && (
            <>
              {/* Sticky Sheet Header */}
              <div className="border-b border-[#223149] bg-[#0E1622] px-4 py-3.5 sm:px-5 sm:py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                      <span className="rounded-full border border-[#FFD21F]/35 bg-[#131E2E] px-2 py-0.5 font-semibold text-[#FFD21F]">
                        {pool.cohortId}
                      </span>
                      <span>{pool.dexName}</span>
                      <span>·</span>
                      <span>{pool.ageHours}h old</span>
                    </div>
                    <Dialog.Title className="font-display mt-1 truncate text-lg font-extrabold tracking-tight text-[#F4F7FB]">
                      {pool.baseSymbol} / {pool.quoteSymbol}{' '}
                      <span className="font-sans text-sm font-normal text-[#94A3B8]">({pool.baseName})</span>
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 flex flex-wrap items-center gap-2 font-mono-num text-[11px] text-[#94A3B8]">
                      <span>Pool: {shortAddr(pool.address)}</span>
                      <button
                        type="button"
                        onClick={() => copyAddress(pool.address)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition ${
                          copiedAddr
                            ? 'border-[#00C896]/60 bg-[#00C896]/15 text-[#00C896]'
                            : 'border-[#223149] bg-[#070B12] text-[#CBD5E1] hover:border-[#00C896]'
                        }`}
                      >
                        {copiedAddr ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedAddr ? 'Copied' : 'Copy'}
                      </button>
                    </Dialog.Description>
                  </div>

                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close drill-down"
                      className="cursor-pointer rounded-full border border-[#223149] bg-[#070B12] p-1.5 text-[#94A3B8] transition hover:border-[#2E4261] hover:text-[#F4F7FB]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </Dialog.Close>
                </div>

                {/* 1-Click Proof Comparison Switcher inside Drawer (Arkham investigation feel) */}
                {canSwitchProof && (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#223149] pt-2.5">
                    {featuredSurvivor && (
                      <button
                        type="button"
                        onClick={() => onSelectPool?.(featuredSurvivor)}
                        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono-num text-[11px] font-semibold transition ${
                          pool.address === featuredSurvivor.address
                            ? 'border-[#00C896] bg-[#00C896]/15 text-[#00C896]'
                            : 'border-[#223149] bg-[#070B12] text-[#CBD5E1] hover:border-[#00C896]/60 hover:text-[#00C896]'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Proof A · {featuredSurvivor.baseSymbol}</span>
                      </button>
                    )}
                    {featuredZombie && (
                      <button
                        type="button"
                        onClick={() => onSelectPool?.(featuredZombie)}
                        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono-num text-[11px] font-semibold transition ${
                          pool.address === featuredZombie.address
                            ? 'border-[#FFB224] bg-[#FFB224]/15 text-[#FFB224]'
                            : 'border-[#223149] bg-[#070B12] text-[#CBD5E1] hover:border-[#FFB224]/60 hover:text-[#FFB224]'
                        }`}
                      >
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Proof B · {featuredZombie.baseSymbol}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Scrollable Sheet Body */}
              <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
                {/* Locked Survival Rule Check */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="lt-inner-card rounded-[14px] border border-[#223149] p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span>Pool Reserve</span>
                      {pool.stillLiquid ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#00C896]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-[#F6465D]" />
                      )}
                    </div>
                    <div className="mt-1 font-mono-num text-xl font-bold text-[#F4F7FB]">{fmtUsd(pool.reserveUsd)}</div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#94A3B8]">
                      {pool.stillLiquid ? 'Passes >= $1,000 floor' : 'Below $1,000 floor'}
                    </div>
                  </div>

                  <div className="lt-inner-card rounded-[14px] border border-[#223149] p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span>24h Volume</span>
                      {pool.stillTraded ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#00C896]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-[#F6465D]" />
                      )}
                    </div>
                    <div
                      className={`mt-1 font-mono-num text-xl font-bold ${
                        pool.volume24hUsd > 0 ? 'text-[#00C896]' : 'text-[#F6465D]'
                      }`}
                    >
                      {fmtUsd(pool.volume24hUsd)}
                    </div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#94A3B8]">
                      {pool.buys24h} buys · {pool.sells24h} sells ({pool.tx24h} tx)
                    </div>
                  </div>
                </div>

                {/* Live Server Enrichment Loading Skeleton / Sanitized Error + Retry / Data */}
                {loading && <DrawerSkeleton />}

                {error && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#F6465D]/40 bg-[#F6465D]/10 p-3.5 text-xs text-[#F8FAFC]">
                    <span className="text-[#F6465D]">{error}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setRetryState((prev) => ({
                          address: pool.address,
                          nonce: prev.address === pool.address ? prev.nonce + 1 : 1,
                        }))
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#F6465D]/50 bg-[#151B24] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[#F8FAFC] transition hover:border-[#F8FAFC]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </button>
                  </div>
                )}

                {detail && (
                  <>
                    {/* Transparent 4-Component Survival Health Score */}
                    <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            LONGTAIL SURVIVAL SCORE (0–100)
                          </div>
                          <div className="mt-1 flex items-baseline gap-2.5">
                            <span className="font-mono-num text-3xl font-bold text-[#F4F7FB]">
                              {detail.score.total}
                              <span className="text-sm font-normal text-[#94A3B8]">/100</span>
                            </span>
                            <span className={`rounded-full border px-2.5 py-0.5 font-mono-num text-[11px] font-semibold ${tierColor(detail.score.tier)}`}>
                              {detail.score.tier}
                            </span>
                          </div>
                        </div>
                        {detail.tokenInfo?.gtScore !== null && detail.tokenInfo?.gtScore !== undefined && (
                          <div className="text-right">
                            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                              CoinGecko GT Score
                            </div>
                            <div className="mt-1 font-mono-num text-xl font-bold text-[#CBD5E1]">
                              {detail.tokenInfo.gtScore.toFixed(1)}
                              <span className="text-xs font-normal text-[#94A3B8]">/100</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 space-y-2.5">
                        {detail.score.components.map((comp) => {
                          const ratio = Math.round((comp.points / comp.maxPoints) * 100);
                          return (
                            <div key={comp.id}>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-medium text-[#CBD5E1]">{comp.label}</span>
                                <span className="font-mono-num text-[#F8FAFC]">
                                  {comp.points}/{comp.maxPoints}
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0A0E14]">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${ratio}%`,
                                    backgroundColor:
                                      ratio >= 70 ? '#00C896' : ratio >= 40 ? '#FFB224' : '#F6465D',
                                  }}
                                />
                              </div>
                              <div className="mt-0.5 text-[10px] text-[#94A3B8]">{comp.detail}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3.5 rounded-[10px] border border-[#FFD21F]/35 bg-[#FFD21F]/[0.07] px-3 py-2 text-[11px] font-medium text-[#FFD21F]">
                        {detail.disclaimer || SCORE_DISCLAIMER}
                      </div>
                    </div>

                    {/* Plain-English Risk Flags */}
                    <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
                      <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                        PLAIN-ENGLISH RISK FLAGS
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {detail.riskFlags.map((flag) => (
                          <span
                            key={flag.id}
                            title={flag.detail}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-num text-[11px] font-medium ${flagStyle(flag.severity)}`}
                          >
                            {flag.severity === 'positive' ? (
                              <ShieldCheck className="h-3 w-3" />
                            ) : flag.severity === 'warning' ? (
                              <AlertTriangle className="h-3 w-3" />
                            ) : (
                              <ShieldAlert className="h-3 w-3" />
                            )}
                            {flag.label}
                          </span>
                        ))}
                      </div>
                      <ul className="mt-3 space-y-1 text-[11px] text-[#CBD5E1]">
                        {detail.riskFlags.slice(0, 4).map((flag) => (
                          <li key={`${flag.id}-desc`} className="leading-relaxed">
                            <span className="text-[#94A3B8]">•</span> {flag.detail}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Mint / Freeze Authorities & Token Metadata */}
                    <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          TOKEN SECURITY · /TOKENS/&#123;MINT&#125;/INFO
                        </span>
                        {detail.tokenInfo?.holdersCount !== null && detail.tokenInfo?.holdersCount !== undefined && (
                          <span className="font-mono-num text-[11px] text-[#CBD5E1]">
                            {Math.round(detail.tokenInfo.holdersCount).toLocaleString('en-US')} holders
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div className="rounded-[10px] border border-[#223149] bg-[#070B12]/75 p-2.5">
                          <div className="text-[10px] text-[#94A3B8]">Mint Authority</div>
                          <div
                            className={`mt-1 font-mono-num text-xs font-bold ${
                              detail.tokenInfo?.mintAuthority === 'no'
                                ? 'text-[#00C896]'
                                : detail.tokenInfo?.mintAuthority === 'yes'
                                  ? 'text-[#F6465D]'
                                  : 'text-[#94A3B8]'
                            }`}
                          >
                            {detail.tokenInfo?.mintAuthority === 'no'
                              ? 'Renounced'
                              : detail.tokenInfo?.mintAuthority === 'yes'
                                ? 'ACTIVE'
                                : 'N/A'}
                          </div>
                        </div>

                        <div className="rounded-[10px] border border-[#223149] bg-[#070B12]/75 p-2.5">
                          <div className="text-[10px] text-[#94A3B8]">Freeze Authority</div>
                          <div
                            className={`mt-1 font-mono-num text-xs font-bold ${
                              detail.tokenInfo?.freezeAuthority === 'no'
                                ? 'text-[#00C896]'
                                : detail.tokenInfo?.freezeAuthority === 'yes'
                                  ? 'text-[#F6465D]'
                                  : 'text-[#94A3B8]'
                            }`}
                          >
                            {detail.tokenInfo?.freezeAuthority === 'no'
                              ? 'Renounced'
                              : detail.tokenInfo?.freezeAuthority === 'yes'
                                ? 'ACTIVE'
                                : 'N/A'}
                          </div>
                        </div>

                        <div className="rounded-[10px] border border-[#223149] bg-[#070B12]/75 p-2.5">
                          <div className="text-[10px] text-[#94A3B8]">Dev Holding</div>
                          <div className="mt-1 font-mono-num text-xs font-bold text-[#F4F7FB]">
                            {detail.tokenInfo?.developerHoldingPct !== null &&
                            detail.tokenInfo?.developerHoldingPct !== undefined
                              ? `${detail.tokenInfo.developerHoldingPct.toFixed(2)}%`
                              : 'N/A'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Top-10 Holder Concentration Bar + Top Holders List */}
                    <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          TOP-10 HOLDERS · /TOKENS/&#123;MINT&#125;/TOP_HOLDERS
                        </span>
                        <span className="font-mono-num text-xs font-bold" style={{ color: top10BarColor }}>
                          {effectiveTop10 !== null
                            ? wasCurveLpCap
                              ? `${effectiveTop10.toFixed(1)}% Top-10 · curve/LP cap`
                              : `${effectiveTop10.toFixed(1)}% Top-10`
                            : 'Unavailable'}
                        </span>
                      </div>

                      {effectiveTop10 !== null && (
                        <div className="mt-2.5">
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0A0E14]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, effectiveTop10)}%`, backgroundColor: top10BarColor }}
                            />
                          </div>
                          <div className="mt-1 flex justify-between font-mono-num text-[10px] text-[#94A3B8]">
                            <span>0%</span>
                            <span>50% threshold</span>
                            <span>80% high risk</span>
                            <span>100%</span>
                          </div>
                          {wasCurveLpCap && (
                            <p className="mt-1.5 font-mono-num text-[10px] text-[#FFB224]">
                              Capped at 100% — upstream distribution includes bonding-curve / LP vault supply overlap.
                            </p>
                          )}
                        </div>
                      )}

                      {detail.topHolders.length > 0 ? (
                        <div className="mt-3 divide-y divide-[#232B36] rounded border border-[#232B36] bg-[#11161D]">
                          {detail.topHolders.slice(0, 5).map((holder) => (
                            <div
                              key={`${holder.rank}-${holder.address}`}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="font-mono-num text-[10px] text-[#94A3B8]">#{holder.rank}</span>
                                <a
                                  href={`https://solscan.io/account/${holder.address}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="truncate font-mono-num text-[11px] text-[#CBD5E1] hover:text-[#00C896]"
                                >
                                  {shortAddr(holder.address)}
                                </a>
                                {holder.label && (
                                  <span className="truncate rounded bg-[#1B2430] px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                                    {holder.label}
                                  </span>
                                )}
                              </div>
                              <div className="shrink-0 text-right font-mono-num">
                                <span className="font-semibold text-[#F8FAFC]">
                                  {Math.min(100, holder.percentage).toFixed(2)}%
                                </span>
                                {holder.valueUsd !== null && (
                                  <span className="ml-2 text-[10px] text-[#94A3B8]">{fmtUsd(holder.valueUsd)}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2.5 text-xs text-[#94A3B8]">
                          Top-holder breakdown not yet indexed by CoinGecko for this mint.
                        </p>
                      )}
                    </div>

                    {/* Hourly OHLCV Sparkline */}
                    <div className="lt-inner-card rounded-[14px] border border-[#223149] p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          24H PRICE &amp; FLOW · /OHLCV/HOUR
                        </span>
                        <span className="font-mono-num text-[11px] text-[#CBD5E1]">
                          Spot: {fmtPrice(pool.priceUsd)}
                        </span>
                      </div>
                      <OhlcvSparkline candles={detail.ohlcvHourly} volume24hUsd={pool.volume24hUsd} />
                    </div>

                    {/* External Verification Links */}
                    <div className="flex flex-wrap gap-2.5 pb-2">
                      <a
                        href={detail.gtUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#2E4261] bg-[#0E1622] px-3 py-2 font-mono-num text-xs font-medium text-[#F4F7FB] transition hover:border-[#00C896] hover:text-[#00C896]"
                      >
                        GeckoTerminal Pool <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={detail.solscanUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#2E4261] bg-[#0E1622] px-3 py-2 font-mono-num text-xs font-medium text-[#F4F7FB] transition hover:border-[#00C896] hover:text-[#00C896]"
                      >
                        Solscan Token <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
