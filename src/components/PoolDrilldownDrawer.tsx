'use client';

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { SCORE_DISCLAIMER } from '@/lib/survival';
import type { OhlcvCandle, PoolDrilldownDetail, PoolRecord, RiskFlag } from '@/lib/types';

interface Props {
  pool: PoolRecord | null;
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
  if (tier === 'Watch') return 'border-[#FACC15]/45 bg-[#FACC15]/12 text-[#FACC15]';
  if (tier === 'Zombie') return 'border-[#FFB224]/45 bg-[#FFB224]/15 text-[#FFB224]';
  return 'border-[#F6465D]/45 bg-[#F6465D]/15 text-[#F6465D]';
}

function flagStyle(sev: RiskFlag['severity']): string {
  if (sev === 'positive') return 'border-[#00C896]/35 bg-[#00C896]/10 text-[#00C896]';
  if (sev === 'warning') return 'border-[#FFB224]/35 bg-[#FFB224]/10 text-[#FFB224]';
  if (sev === 'danger') return 'border-[#F6465D]/35 bg-[#F6465D]/10 text-[#F6465D]';
  return 'border-[#313C4B] bg-[#151B24] text-[#C4CDD8]';
}

function OhlcvSparkline({ candles }: { candles: OhlcvCandle[] }) {
  if (candles.length === 0) {
    return (
      <div className="rounded border border-[#232B36] bg-[#0A0E14] px-3.5 py-4 text-xs text-[#7E8B9E]">
        No hourly OHLCV candles returned for the last 24h (consistent with an inactive or zero-volume bonding curve).
      </div>
    );
  }

  const closes = candles.map((c) => c.close);
  const minP = Math.min(...closes);
  const maxP = Math.max(...closes);
  const span = maxP - minP || Math.max(maxP * 0.05, 1e-12);
  const totalCandleVol = candles.reduce((acc, c) => acc + c.volumeUsd, 0);

  const w = 440;
  const h = 88;
  const padX = 6;
  const padY = 8;

  const pts = candles.map((c, idx) => {
    const x = candles.length === 1 ? w / 2 : padX + (idx / (candles.length - 1)) * (w - padX * 2);
    const y = padY + (1 - (c.close - minP) / span) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const isUp = closes[closes.length - 1] >= closes[0];
  const stroke = isUp ? '#00C896' : '#F6465D';
  const areaPoints = `${pts[0].split(',')[0]},${h - padY} ${pts.join(' ')} ${pts[pts.length - 1].split(',')[0]},${h - padY}`;

  return (
    <div className="rounded border border-[#232B36] bg-[#0A0E14] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono-num text-[11px] text-[#7E8B9E]">
        <span>{candles.length} hourly candles</span>
        <span>
          Range: <span className="text-[#C4CDD8]">{fmtPrice(minP)}</span> –{' '}
          <span className="text-[#C4CDD8]">{fmtPrice(maxP)}</span>
        </span>
        <span>
          Vol sum: <span className="text-[#F3F6FA]">{fmtUsd(totalCandleVol)}</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[88px] w-full overflow-visible" role="img" aria-label="24-hour price sparkline">
        <polygon points={areaPoints} fill={stroke} fillOpacity={0.12} />
        <polyline fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" points={pts.join(' ')} />
      </svg>
    </div>
  );
}

export function PoolDrilldownDrawer({ pool, onClose }: Props) {
  const [loaded, setLoaded] = useState<{
    address: string;
    detail: PoolDrilldownDetail | null;
    error: string | null;
  } | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);

  useEffect(() => {
    if (!pool) return;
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
          setLoaded({ address: pool.address, detail: data, error: null });
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLoaded({
            address: pool.address,
            detail: null,
            error: err instanceof Error ? err.message : 'Unable to load pool drill-down',
          });
        }
      });

    return () => controller.abort();
  }, [pool]);

  const isCurrent = Boolean(pool && loaded?.address === pool.address);
  const loading = Boolean(pool) && !isCurrent;
  const detail = isCurrent ? (loaded?.detail ?? null) : null;
  const error = isCurrent ? (loaded?.error ?? null) : null;

  function copyAddress(text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 1500);
    });
  }

  const sumTopHolders =
    detail && detail.topHolders.length > 0
      ? Number(Math.min(100, detail.topHolders.reduce((acc, h) => acc + h.percentage, 0)).toFixed(2))
      : null;
  const effectiveTop10 = detail?.tokenInfo?.top10Pct ?? sumTopHolders;
  const top10BarColor =
    effectiveTop10 === null
      ? '#4B586B'
      : effectiveTop10 >= 80
        ? '#F6465D'
        : effectiveTop10 >= 50
          ? '#FFB224'
          : '#00C896';

  return (
    <Dialog.Root open={Boolean(pool)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[#0A0E14]/80 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed top-0 right-0 z-50 flex h-full w-full max-w-[560px] flex-col border-l border-[#232B36] bg-[#11161D] text-[#F3F6FA] shadow-2xl focus:outline-none">
          {pool && (
            <>
              {/* Sticky Sheet Header */}
              <div className="flex items-start justify-between gap-3 border-b border-[#232B36] bg-[#151B24] px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                    <span className="rounded bg-[#1B2330] px-1.5 py-0.5 text-[#FACC15]">{pool.cohortId}</span>
                    <span>{pool.dexName}</span>
                    <span>·</span>
                    <span>{pool.ageHours}h old</span>
                  </div>
                  <Dialog.Title className="mt-1 truncate text-lg font-bold tracking-tight text-[#F3F6FA]">
                    {pool.baseSymbol} / {pool.quoteSymbol}{' '}
                    <span className="text-sm font-normal text-[#7E8B9E]">({pool.baseName})</span>
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 flex flex-wrap items-center gap-2 font-mono-num text-[11px] text-[#7E8B9E]">
                    <span>Pool: {shortAddr(pool.address)}</span>
                    <button
                      type="button"
                      onClick={() => copyAddress(pool.address)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#232B36] bg-[#11161D] px-1.5 py-0.5 text-[10px] text-[#C4CDD8] hover:border-[#00C896]"
                    >
                      {copiedAddr ? <Check className="h-3 w-3 text-[#00C896]" /> : <Copy className="h-3 w-3" />}
                      {copiedAddr ? 'Copied' : 'Copy'}
                    </button>
                  </Dialog.Description>
                </div>

                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close drill-down"
                    className="cursor-pointer rounded border border-[#232B36] bg-[#11161D] p-1.5 text-[#7E8B9E] transition hover:border-[#313C4B] hover:text-[#F3F6FA]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </Dialog.Close>
              </div>

              {/* Scrollable Sheet Body */}
              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {/* Locked Survival Rule Check */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md border border-[#232B36] bg-[#151B24] p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-[#7E8B9E]">
                      <span>Pool Reserve</span>
                      {pool.stillLiquid ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#00C896]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-[#F6465D]" />
                      )}
                    </div>
                    <div className="mt-1 font-mono-num text-xl font-bold text-[#F3F6FA]">{fmtUsd(pool.reserveUsd)}</div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#7E8B9E]">
                      {pool.stillLiquid ? 'Passes >= $1,000 floor' : 'Below $1,000 floor'}
                    </div>
                  </div>

                  <div className="rounded-md border border-[#232B36] bg-[#151B24] p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-[#7E8B9E]">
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
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#7E8B9E]">
                      {pool.buys24h} buys · {pool.sells24h} sells ({pool.tx24h} tx)
                    </div>
                  </div>
                </div>

                {/* Live Server Enrichment Loading / Error / Data */}
                {loading && (
                  <div className="flex items-center gap-2.5 rounded-md border border-[#232B36] bg-[#151B24] p-4 text-xs text-[#C4CDD8]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#00C896]" />
                    Fetching CoinGecko Token Info, Top-10 Holders, and 24h OHLCV...
                  </div>
                )}

                {error && (
                  <div className="rounded-md border border-[#F6465D]/40 bg-[#F6465D]/10 p-3.5 text-xs text-[#F6465D]">
                    {error}
                  </div>
                )}

                {detail && (
                  <>
                    {/* Transparent 4-Component Survival Health Score */}
                    <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                            LONGTAIL SURVIVAL SCORE (0–100)
                          </div>
                          <div className="mt-1 flex items-baseline gap-2.5">
                            <span className="font-mono-num text-3xl font-bold text-[#F3F6FA]">
                              {detail.score.total}
                              <span className="text-sm font-normal text-[#7E8B9E]">/100</span>
                            </span>
                            <span className={`rounded border px-2 py-0.5 font-mono-num text-[11px] font-semibold ${tierColor(detail.score.tier)}`}>
                              {detail.score.tier}
                            </span>
                          </div>
                        </div>
                        {detail.tokenInfo?.gtScore !== null && detail.tokenInfo?.gtScore !== undefined && (
                          <div className="text-right">
                            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                              CoinGecko GT Score
                            </div>
                            <div className="mt-1 font-mono-num text-xl font-bold text-[#C4CDD8]">
                              {detail.tokenInfo.gtScore.toFixed(1)}
                              <span className="text-xs font-normal text-[#7E8B9E]">/100</span>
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
                                <span className="font-medium text-[#C4CDD8]">{comp.label}</span>
                                <span className="font-mono-num text-[#F3F6FA]">
                                  {comp.points}/{comp.maxPoints}
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0A0E14]">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${ratio}%`,
                                    backgroundColor:
                                      ratio >= 70 ? '#00C896' : ratio >= 40 ? '#FFB224' : '#F6465D',
                                  }}
                                />
                              </div>
                              <div className="mt-0.5 text-[10px] text-[#7E8B9E]">{comp.detail}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3.5 rounded border border-[#FACC15]/30 bg-[#FACC15]/[0.07] px-3 py-2 text-[11px] font-medium text-[#FACC15]">
                        {detail.disclaimer || SCORE_DISCLAIMER}
                      </div>
                    </div>

                    {/* Plain-English Risk Flags */}
                    <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
                      <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                        PLAIN-ENGLISH RISK FLAGS
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {detail.riskFlags.map((flag) => (
                          <span
                            key={flag.id}
                            title={flag.detail}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono-num text-[11px] font-medium ${flagStyle(flag.severity)}`}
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
                      <ul className="mt-3 space-y-1 text-[11px] text-[#C4CDD8]">
                        {detail.riskFlags.slice(0, 4).map((flag) => (
                          <li key={`${flag.id}-desc`} className="leading-relaxed">
                            <span className="text-[#7E8B9E]">•</span> {flag.detail}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Mint / Freeze Authorities & Token Metadata */}
                    <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                          TOKEN SECURITY · /TOKENS/&#123;MINT&#125;/INFO
                        </span>
                        {detail.tokenInfo?.holdersCount !== null && detail.tokenInfo?.holdersCount !== undefined && (
                          <span className="font-mono-num text-[11px] text-[#C4CDD8]">
                            {Math.round(detail.tokenInfo.holdersCount).toLocaleString('en-US')} holders
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div className="rounded border border-[#232B36] bg-[#11161D] p-2.5">
                          <div className="text-[10px] text-[#7E8B9E]">Mint Authority</div>
                          <div
                            className={`mt-1 font-mono-num text-xs font-bold ${
                              detail.tokenInfo?.mintAuthority === 'no'
                                ? 'text-[#00C896]'
                                : detail.tokenInfo?.mintAuthority === 'yes'
                                  ? 'text-[#F6465D]'
                                  : 'text-[#7E8B9E]'
                            }`}
                          >
                            {detail.tokenInfo?.mintAuthority === 'no'
                              ? 'Renounced'
                              : detail.tokenInfo?.mintAuthority === 'yes'
                                ? 'ACTIVE'
                                : 'N/A'}
                          </div>
                        </div>

                        <div className="rounded border border-[#232B36] bg-[#11161D] p-2.5">
                          <div className="text-[10px] text-[#7E8B9E]">Freeze Authority</div>
                          <div
                            className={`mt-1 font-mono-num text-xs font-bold ${
                              detail.tokenInfo?.freezeAuthority === 'no'
                                ? 'text-[#00C896]'
                                : detail.tokenInfo?.freezeAuthority === 'yes'
                                  ? 'text-[#F6465D]'
                                  : 'text-[#7E8B9E]'
                            }`}
                          >
                            {detail.tokenInfo?.freezeAuthority === 'no'
                              ? 'Renounced'
                              : detail.tokenInfo?.freezeAuthority === 'yes'
                                ? 'ACTIVE'
                                : 'N/A'}
                          </div>
                        </div>

                        <div className="rounded border border-[#232B36] bg-[#11161D] p-2.5">
                          <div className="text-[10px] text-[#7E8B9E]">Dev Holding</div>
                          <div className="mt-1 font-mono-num text-xs font-bold text-[#F3F6FA]">
                            {detail.tokenInfo?.developerHoldingPct !== null &&
                            detail.tokenInfo?.developerHoldingPct !== undefined
                              ? `${detail.tokenInfo.developerHoldingPct.toFixed(2)}%`
                              : 'N/A'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Top-10 Holder Concentration Bar + Top Holders List */}
                    <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                          TOP-10 HOLDERS · /TOKENS/&#123;MINT&#125;/TOP_HOLDERS
                        </span>
                        <span className="font-mono-num text-xs font-bold" style={{ color: top10BarColor }}>
                          {effectiveTop10 !== null ? `${effectiveTop10.toFixed(1)}% Top-10` : 'Unavailable'}
                        </span>
                      </div>

                      {effectiveTop10 !== null && (
                        <div className="mt-2.5">
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0A0E14]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${Math.min(100, effectiveTop10)}%`, backgroundColor: top10BarColor }}
                            />
                          </div>
                          <div className="mt-1 flex justify-between font-mono-num text-[10px] text-[#7E8B9E]">
                            <span>0%</span>
                            <span>50% threshold</span>
                            <span>80% high risk</span>
                            <span>100%</span>
                          </div>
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
                                <span className="font-mono-num text-[10px] text-[#7E8B9E]">#{holder.rank}</span>
                                <a
                                  href={`https://solscan.io/account/${holder.address}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="truncate font-mono-num text-[11px] text-[#C4CDD8] hover:text-[#00C896]"
                                >
                                  {shortAddr(holder.address)}
                                </a>
                                {holder.label && (
                                  <span className="truncate rounded bg-[#1B2330] px-1.5 py-0.5 text-[10px] text-[#7E8B9E]">
                                    {holder.label}
                                  </span>
                                )}
                              </div>
                              <div className="shrink-0 text-right font-mono-num">
                                <span className="font-semibold text-[#F3F6FA]">{holder.percentage.toFixed(2)}%</span>
                                {holder.valueUsd !== null && (
                                  <span className="ml-2 text-[10px] text-[#7E8B9E]">{fmtUsd(holder.valueUsd)}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2.5 text-xs text-[#7E8B9E]">
                          Top-holder breakdown not yet indexed by CoinGecko for this mint.
                        </p>
                      )}
                    </div>

                    {/* Hourly OHLCV Sparkline */}
                    <div className="rounded-md border border-[#232B36] bg-[#151B24] p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#7E8B9E]">
                          24H PRICE &amp; FLOW · /OHLCV/HOUR
                        </span>
                        <span className="font-mono-num text-[11px] text-[#C4CDD8]">
                          Spot: {fmtPrice(pool.priceUsd)}
                        </span>
                      </div>
                      <OhlcvSparkline candles={detail.ohlcvHourly} />
                    </div>

                    {/* External Verification Links */}
                    <div className="flex flex-wrap gap-2.5 pb-2">
                      <a
                        href={detail.gtUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-[#313C4B] bg-[#151B24] px-3 py-2 font-mono-num text-xs font-medium text-[#F3F6FA] transition hover:border-[#00C896] hover:text-[#00C896]"
                      >
                        GeckoTerminal Pool <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={detail.solscanUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-[#313C4B] bg-[#151B24] px-3 py-2 font-mono-num text-xs font-medium text-[#F3F6FA] transition hover:border-[#00C896] hover:text-[#00C896]"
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
