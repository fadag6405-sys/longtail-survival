# LongTail Survival

**Most Solana launches look liquid. Few still trade.**

LongTail Survival measures how many Solana token pools are still liquid **and** still traded 1, 7, 14 and 30 days after launch. It uses live data from the CoinGecko Onchain API.

- **Live demo:** https://longtail-survival.vercel.app/
- **Demo video (≤3 min):** `[DEMO_VIDEO_URL]` *(script ready at [docs/demo-video-script.md](docs/demo-video-script.md))*
- **Built for:** Superteam × CoinGecko *Long Tail: Analytics, Data & Media*
- **Data:** [CoinGecko API](https://www.coingecko.com/en/api) / [GeckoTerminal](https://www.geckoterminal.com)

![LongTail Survival hero](docs/screenshots/01-hero-1280x720.png)

## Thesis: the Virtual Reserve Illusion

Many launch dashboards count a pool as alive if it reports liquidity. On Solana, abandoned Pump.fun bonding curves keep reporting about **$1.2k–$1.5k in virtual reserve** after trading has stopped. They look liquid but show **$0 in 24h volume**. LongTail Survival separates "looks liquid" from "still trades".

### Locked definitions

| Status | Rule |
|---|---|
| Still Liquid | `reserve_in_usd >= $1,000` |
| Still Traded | `volume_usd.h24 > $0` |
| **Survived** | Still Liquid **AND** Still Traded |
| **Zombie** | `reserve_in_usd >= $1,000` **AND** `volume_usd.h24 == $0` |
| Active (sensitivity) | `reserve_in_usd >= $1,000` **AND** `volume_usd.h24 >= $100` |
| Fragile / Dead | `reserve_in_usd < $1,000` |

## Findings (sample snapshot)

> Snapshot taken **2026-12-15 09:19 UTC**: **n = 399** indexed Solana pools, about 100 per age cohort. The live app refetches on refresh, so numbers drift between snapshots. Every view in the app shows its own `n` and UTC timestamp.

| Cohort | n | Liquid | Traded | **Survived** | **Zombie** | Active ≥$100 | Median reserve | Median 24h vol |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0–1d | 99 | 50.5% | 100% | 50.5% (50) | 0% (0) | 36.4% | $1,139 | $246 |
| **7d** | 100 | 58% | 16% | **3% (3)** | **55% (55)** | 0% | $1,247 | $0 |
| 14d | 100 | 83% | 28% | 23% (23) | 60% (60) | 11% | $1,892 | $0 |
| 30d* | 100 | 87% | 27% | 20% (20) | 67% (67) | 7% | $2,016 | $0 |

- **Day 7 is the cliff:** 58% of 7-day pools clear the $1k reserve bar, but only 3% still trade. That is a 55-point gap made up of idle bonding curves.
- **No real activity at day 7:** no 7-day pool cleared $100 of 24h volume, and the median 7-day pool shows $1,247 reserve against $0 volume.
- **Older cohorts look healthier, but this is a bias:** 30d survival (20%) is higher than 7d (3%) because dead curves get pruned from the index. Migrated AMM pools (PumpSwap, Raydium, Meteora) stay indexed. *30d is marked with an asterisk for this reason.*

![Survival funnel](docs/screenshots/02-funnel-1440x900.png)
![100-dot unit chart](docs/screenshots/02b-unit-dots-1440x900.png)

## Product tour

1. **Hero:** Day-7 Survived vs Day-7 Zombie, sample n, snapshot time, and 3 insights generated from the data.
2. **01 Survival funnel:** Sampled → Liquid → Traded → Survived, with the drop-off at each step.
3. **02 100-dot unit chart:** each dot is one real pool. Click any dot to open its on-chain drill-down.
4. **03 Cohort matrix:** percent plus count for every metric, median reserve/volume and the main DEX venues.
5. **04 Pool explorer and drill-down:** compare *Proof A* (a survivor) with *Proof B* (a 7-day zombie). The drawer shows:
   - mint/freeze authority and dev holding
   - a top-10 holder concentration bar and the top-5 holders
   - GeckoTerminal score
   - a 24h hourly OHLCV sparkline
   - the survival-score breakdown and risk flags in plain English
6. **05A X thread:** a 5-post thread built from the same snapshot state. Every post is ≤280 characters and can be copied.
7. **05B Methodology and bias:** definitions, windows, caveats.

![Drill-down: zombie](docs/screenshots/04-drilldown-zombie-1440x900.png)
![Drill-down: holders and OHLCV](docs/screenshots/05b-drilldown-holders-ohlcv-1440x900.png)

## How CoinGecko API is used

All calls go to the CoinGecko **Onchain (GeckoTerminal) API, Analyst plan** and run **server-side only**. The key is read from `COINGECKO_API_KEY` in `src/lib/coingecko.ts` and is never exposed to the client bundle (no `NEXT_PUBLIC_` variable).

| Endpoint | Used for |
|---|---|
| `GET /onchain/pools/megafilter` | Cohort sampling: `networks=solana`, `sort=pool_created_at_desc`, with pool-age windows of 0–24h, 156–180h (7d), 324–348h (14d) and 696–744h (30d). Reads `reserve_in_usd`, `volume_usd.h24`, transactions, DEX and base token. |
| `GET /onchain/networks/solana/pools/{address}` | Pool detail for the drill-down. |
| `GET /onchain/networks/solana/tokens/{mint}/info` | Mint/freeze authority, holder count, top-10 distribution, dev holding, GT score, honeypot flag. |
| `GET /onchain/networks/solana/tokens/{mint}/top_holders` | Top-10 holder list for the concentration bar (LP/bonding-curve holders are labelled). |
| `GET /onchain/networks/solana/pools/{address}/ohlcv/hour` | 24 hourly candles for the price/flow sparkline. |

Reliability safeguards:

- All responses are Zod-validated.
- Requests are throttled (at most 6 concurrent), with an 8s timeout and one retry on 429/5xx.
- Drill-downs are cached for 180s and identical in-flight requests are deduplicated.
- Errors are sanitized (400/404/429/502) and never echo upstream payloads or keys.

## How Solana is used

- **Scope:** Solana is the only network analysed. Pools come from **Pump.fun** bonding curves, **PumpSwap**, **Meteora** (DLMM/DAMM) and **Raydium** (AMM/CLMM), as returned by the indexer.
- **Venue shift:** the cohort matrix tracks how the DEX mix changes with age. In the sample, Pump.fun is 71.7% at 0–1d vs 72% at 30d, and PumpSwap is 11.1% vs 15%.
- **SPL token authorities:** mint authority and freeze authority are shown as on-chain risk flags; renounced authorities are safer.
- **Holder concentration:** top holders of the SPL mint, with LP/bonding-curve accounts flagged so they are not mistaken for whales.
- **Verification links:** every pool links to GeckoTerminal, and every token links to **Solscan** so anyone can check the data on-chain.

## Survival score (not a CoinGecko field)

The drill-down score runs from 0 to 100:

- liquidity: up to 30
- 24h volume: up to 30
- holder distribution: up to 20
- mint/freeze authority: up to 20

It maps to labels such as *Healthy* or *Zombie*. *Score by LongTail Survival, not a CoinGecko field. Not financial advice.*

## Methodology & limitations

- **Not a census.** This is an indexed sample of about 100 pools per cohort from the CoinGecko megafilter. It does not cover every Solana launchpad.
- **Survivorship / indexer pruning.** Dead curves drop out of the index over time, which inflates 14d/30d survival.
- **Window compression.** Sorting by `pool_created_at_desc` fills 0–1d in minutes but 30d over hours. The time span is shown for each cohort.
- **Virtual reserves.** Bonding-curve reserves are partly virtual. This is why "Survived" requires both reserve and real 24h volume.
- **Snapshot drift.** Live numbers change with each fetch. The figures above come from the 09:19 UTC snapshot.

## Local setup

```bash
cp .env.example .env        # then set COINGECKO_API_KEY in .env (gitignored)
npm install
npm run dev                 # http://localhost:3000
```

Checks:

```bash
npm test            # 7 unit tests (survival rules, score, flags, X-thread length)
npm run typecheck
npm run lint
npm run build
```

Health check: `GET /api/health` returns `hasApiKey: true|false` and never the key itself.

## Tech stack

Next.js (App Router, server components), TypeScript, Tailwind CSS, Radix UI (Dialog, Tooltip), Recharts, Lucide, Zod and the Node test runner. QA screenshots were taken with Playwright.

## Attribution

Data provided by **[CoinGecko](https://www.coingecko.com/en/api)** via the CoinGecko Onchain API (GeckoTerminal). Token and pool links point to [GeckoTerminal](https://www.geckoterminal.com) and [Solscan](https://solscan.io). LongTail Survival is not affiliated with CoinGecko or Solana. Nothing here is financial advice.
