# LongTail Survival

**Most Solana launches look liquid. Few still trade.**

![LongTail Survival cover](docs/cover-longtail-survival.png)

LongTail Survival measures how many Solana token pools stay both liquid **and** actively traded 1, 7, 14, and 30 days after launch, exposing the **Virtual Reserve Illusion** using live data from the CoinGecko Onchain API.

- **Live demo:** https://longtail-survival.vercel.app/
- **Demo video (≤3 min):** `[DEMO_VIDEO_URL]` *(recorded from live production URL; local master at [docs/demo/longtail-survival-demo.mp4](docs/demo/longtail-survival-demo.mp4) and shotlist at [docs/demo-video-script.md](docs/demo-video-script.md))*
- **Built for:** Superteam × CoinGecko *Long Tail: Analytics, Data & Media*
- **Data:** [CoinGecko API](https://www.coingecko.com/en/api) / [GeckoTerminal](https://www.geckoterminal.com)

---

## Thesis: the Virtual Reserve Illusion

Many launch dashboards count a token pool as "alive" if it reports liquidity. On Solana, abandoned Pump.fun bonding curves continue reporting roughly **$1.2k–$1.5k in virtual reserve** long after trading stops — showing **$0 in 24h volume**. LongTail Survival separates *"looks liquid"* from *"still trades"* and backs every cohort ratio with live on-chain token drill-downs.

### Locked definitions

| Status | Rule |
|---|---|
| Still Liquid | `reserve_in_usd >= $1,000` |
| Still Traded | `volume_usd.h24 > $0` |
| **Survived (Primary)** | Still Liquid **AND** Still Traded |
| **Zombie Curve** | `reserve_in_usd >= $1,000` **AND** `volume_usd.h24 == $0` |
| Active Flow (Sensitivity) | `reserve_in_usd >= $1,000` **AND** `volume_usd.h24 >= $100` |
| Fragile / Dead | `reserve_in_usd < $1,000` |

---

## Findings (live snapshot: `n=400`, `2026-12-15 17:45 UTC`)

> **Snapshot label:** `2026-12-15 17:45 UTC` · **`n = 400`** CoinGecko-indexed Solana pools (`100` per age cohort), captured live from `https://longtail-survival.vercel.app/` alongside the demo film and cover poster. Because the live app refetches from CoinGecko on refresh, numbers move between snapshots (UI tour screenshots below show `17:35 UTC`); every view, cover graphic, and X-thread post prints its own `n` and UTC timestamp.

| Cohort | Span | n | Liquid ≥$1k | Traded >$0 | **Survived** | **Zombie ($0)** | Active ≥$100 | Med Reserve | Med 24h Vol | Top Venues |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0–1d | ~2m | 100 | 65% (65) | 100% (100) | 65% (65) | 0% (0) | 44% (44) | $1,272 | $222 | Pump.fun 82% · PumpSwap 7% |
| **7d (Core)** | ~2m | 100 | 52% (52) | 14% (14) | **13% (13)** | **39% (39)** | **0% (0)** | **$1,057** | **$0** | Pump.fun 87% · PumpSwap 8% |
| 14d | ~2h 49m | 100 | 85% (85) | 28% (28) | 25% (25) | 60% (60) | 3% (3) | $1,340 | $0 | Pump.fun 40% · PumpSwap 28% |
| 30d* | ~2h 52m | 100 | 85% (85) | 37% (37) | 27% (27) | 58% (58) | 11% (11) | $2,370 | $0 | Pump.fun 60% · PumpSwap 20% |

- **Day 7 exposes a −39 pp Virtual Reserve Illusion:** 52% of sampled 7-day pools clear the `$1,000` reserve floor, yet only 13% still trade (`39/100` are idle `$0`-volume zombie curves).
- **Zero meaningful Day-7 flow:** `0%` (`0/100`) of 7-day pools cleared `$100` in 24h trading volume, and the median 7-day pool sits at `$1,057` reserve against `$0` volume.
- **Why 30d* looks higher than 7d (Indexer Pruning Bias):** 30-day survival (`27%`) exceeds Day 7 (`13%`) because dead Pump.fun curves drop out of active indexes over time while migrated AMMs (PumpSwap climbs `7% → 20%`, peaking `28%` at `14d`) stay listed. *30d is flagged with an asterisk (`*`) across the entire product.*

---

## Product tour

1. **Above-the-Fold Hero (`1280×720`):** Extra-bold thesis, Day-7 Survived vs Day-7 Zombie contrast frame, `n=400`, UTC timestamp, upfront non-census benchmark chip, dual 1-click Proof CTAs (`7d Zombie` & `Survivor`), and 3 auto-generated live insights.
2. **Figure 01 — Survival Funnel:** Precision horizontal step drop-off across `Sampled → Still Liquid → Still Traded → Survived` plus `Active >=$100` sensitivity bar, direct `% (count/n)` labels, and an inline yellow zombie cliff bracket.
3. **Figure 02 — 100-Dot Unit Field:** Cross-sectional `10×10` pool blocks where every square is one real Solana pool (emerald Survived, amber Zombie, outlined Micro-traded, muted red Dead). Click any square to audit on-chain.
4. **Figure 03 — Cohort Survival Matrix:** Percent plus exact count in every cell, proportional micro-bars, median reserve (p25–p75), median 24h volume, venue shift, and responsive `390px` mobile cards.
5. **Figure 04 — Pool Explorer & On-Chain Drill-Down Drawer:** 1-click comparison between *Proof A (Active Survivor)* and *Proof B (7d Zombie Curve)* with an in-drawer switcher showing:
   - LongTail Survival Score (`0–100`, 4 transparent components) alongside CoinGecko GT Score
   - Plain-English risk flags (`Zombie Reserve`, `No Trades 24h`, `Active Flow`, `Dispersed Holders`, `Mint & Freeze Renounced`)
   - SPL Mint Authority, Freeze Authority, Dev Holding, and holder count
   - Top-10 holder concentration bar + Top-5 holders (LP/curve accounts labelled)
   - 24h hourly OHLCV sparkline (including flat-line historical rendering for zero-volume curves)
   - Direct GeckoTerminal and Solscan verification links
6. **05A — Live Synced X Thread & Snapshot JSON:** Copy-ready 5-post research thread (every post `<= 280` chars) plus 1-click `Copy Snapshot JSON` directly from the same live snapshot state.
7. **05B — Methodology, Survivorship Bias & API Audit:** Locked definitions, upfront non-census & pruning disclosure, 5-endpoint server-proxy audit table, and attribution.

![Hero above the fold](docs/screenshots/hero-1280x720.png)
![Figure 01 Survival Funnel](docs/screenshots/funnel-1440x900.png)
![Figure 02 100-Dot Unit Field](docs/screenshots/dot-matrix-1440x900.png)
![Figure 03 Cohort Matrix](docs/screenshots/cohort-matrix-1440x900.png)
![Drill-down Proof B: 7d Zombie](docs/screenshots/drilldown-zombie-1440x900.png)
![Drill-down Proof A: Survivor Holders and OHLCV](docs/screenshots/drilldown-survivor-holders-ohlcv-1440x900.png)
![Mobile Hero 390x844](docs/screenshots/mobile-hero-390x844.png)

---

## How CoinGecko API is used

All CoinGecko requests target the **CoinGecko Onchain (GeckoTerminal) API (Analyst plan)** and execute **strictly server-side** inside Next.js API routes and Server Components (`src/lib/coingecko.ts`). The key is read from `process.env.COINGECKO_API_KEY` only and never touches client bundles (no `NEXT_PUBLIC_` variable).

| Endpoint | Used for |
|---|---|
| `GET /onchain/pools/megafilter` | Disjoint cohort sampling (`networks=solana`, `sort=pool_created_at_desc`) across age windows `0–24h`, `156–180h` (7d), `324–348h` (14d), and `696–744h` (30d). Reads `reserve_in_usd`, `volume_usd.h24`, 24h buy/sell counts, DEX venue, and base token mint. |
| `GET /onchain/networks/solana/pools/{address}` | Live pool detail for the on-chain drill-down drawer. |
| `GET /onchain/networks/solana/tokens/{mint}/info` | SPL mint/freeze authority status, holder count, top-10 supply distribution, developer holding %, GeckoTerminal GT score, and honeypot metadata. |
| `GET /onchain/networks/solana/tokens/{mint}/top_holders` | Analyst-plan top-10 holder list for the concentration bar and top-5 table (with LP/curve labels preserved). |
| `GET /onchain/networks/solana/pools/{address}/ohlcv/hour` | Up to 24 hourly OHLCV candles for the price and flow sparkline. |

Production reliability & security safeguards:
- Every upstream response is validated with **Zod**.
- Outbound concurrency is throttled (`max 6` concurrent requests) with an `8s` timeout and one retry on `429`/`5xx`.
- Snapshot and drill-down responses use a **180s server-side TTL cache** with in-flight request deduplication.
- Upstream error payloads are sanitized (`400`/`404`/`429`/`502`) so raw upstream bodies or keys are never returned to the browser.

## How Solana is used

- **Solana-native DEX cohort scope:** Analyzes live Solana token pools across **Pump.fun** bonding curves, **PumpSwap**, **Meteora** (DLMM/DAMM/DBC), and **Raydium** (AMM/CLMM) as indexed on-chain.
- **Venue migration tracking:** Quantifies the shift from bonding curves to migrated AMMs across pool age (in the `17:45 UTC` snapshot: Pump.fun `82%` at `0–1d` → `60%` at `30d`, while PumpSwap rises `7% → 20%`).
- **SPL token authority auditing:** Surfaces on-chain SPL **Mint Authority** and **Freeze Authority** status (`Renounced` vs `ACTIVE`) as explicit risk flags in every pool drill-down.
- **SPL holder concentration:** Inspects top SPL token accounts and flags LP/bonding-curve vaults (`LP` badge) so liquidity pools are not mistaken for whale wallets.
- **Direct on-chain verification:** Every audited pool links directly to its **GeckoTerminal** pool page and **Solscan** SPL token/account pages.

---

## Survival score (not a CoinGecko field)

The drill-down Survival Health Score (`0–100`) decomposes transparently into four capped components:
- **Liquidity Depth:** up to `30` pts
- **24h Trade Flow:** up to `30` pts
- **Holder Spread:** up to `20` pts
- **Authority Safety (SPL Mint/Freeze):** up to `20` pts

Tiers map to *Healthy*, *Watch*, *Zombie*, or *Fragile*.
> **Disclaimer:** *Score by LongTail Survival, not a CoinGecko field. Not financial advice.*

---

## Methodology & limitations

- **Observed benchmark, not a census:** Figures reflect `n=400` CoinGecko-indexed Solana pools (`100`/cohort at default; configurable up to `800`), not every Solana launchpad mint ever deployed.
- **Survivorship / indexer pruning bias:** Dead bonding curves drop out of active DEX indexes over time while migrated AMMs remain listed, inflating `14d`/`30d` survival relative to `7d`.
- **Sampling window compression:** Sorting by `pool_created_at_desc` fills `n=100` in minutes for `0–1d`/`7d` (`~2m`) versus hours for `14d`/`30d` (`~169m`/`~172m`). Each cohort prints its exact span.
- **Cross-sectional cohorts:** Each `10×10` block is an independent age slice, not longitudinal tracking of the same 100 tokens.
- **Virtual bonding-curve reserves:** Pump.fun bonding curves report virtual liquidity even with zero trades — the exact reason `Survived` requires both `reserve >= $1,000` and `24h volume > $0`.

---

## Local setup & checks

```bash
cp .env.example .env        # set COINGECKO_API_KEY in .env (gitignored, never NEXT_PUBLIC_)
npm install
npm run dev                 # http://localhost:3000
```

Verification suite:

```bash
npm test            # 7 unit tests (survival rules, score, flags, insights, X-thread <=280 chars)
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # next build
```

Health check: `GET /api/health` returns `{"ok": true, "hasApiKey": true|false, "timestamp": "..."}` and never exposes the key.

---

## Tech stack

Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4, Radix UI (Dialog, Tooltip), Motion, Lucide, Fontsource (`Inter Tight`, `Inter`, `JetBrains Mono`), Zod, Node native test runner, Playwright, and FFmpeg.

## Attribution

Data provided by **[CoinGecko](https://www.coingecko.com/en/api)** via the CoinGecko Onchain API (GeckoTerminal). External verification links point to [GeckoTerminal](https://www.geckoterminal.com) and [Solscan](https://solscan.io). LongTail Survival is an independent open-source project and is not affiliated with CoinGecko or Solana. *Score by LongTail Survival, not a CoinGecko field. Not financial advice.*
