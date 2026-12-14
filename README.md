# LongTail Survival

Empirical Solana DEX pool cohort survival dashboard built for the Superteam **Long Tail Analytics, Data & Media** bounty, powered by the **CoinGecko Onchain API (Analyst Megafilter)**.

## Core Findings & Locked Survival Definition

Most Solana launch analyses equate reported liquidity with survival. Empirical inspection of live CoinGecko Megafilter pools reveals **the Virtual Reserve Illusion**: abandoned Pump.fun bonding curves retain ~$1,200–$1,500 in virtual reserve metrics long after trading volume drops to `$0`.

- **Still Liquid**: `reserve_in_usd >= $1,000`
- **Still Traded**: `volume_usd.h24 > $0`
- **Survived (Locked Baseline)**: `Still Liquid AND Still Traded`
- **Zombie Curve (Diagnostic)**: `reserve_in_usd >= $1,000 AND volume_usd.h24 == $0`
- **Active Flow Sensitivity**: `reserve_in_usd >= $1,000 AND volume_usd.h24 >= $100`

## Survivorship Bias & Scope Notes

- Uses CoinGecko `/onchain/pools/megafilter` (`networks=solana`, `sort=pool_created_at_desc`, no `no_honeypot` filter) across four cohort age windows: `0–1d` (`0–24h`), `7d` (`156–180h`), `14d` (`324–348h`), and `30d` (`696–744h`).
- Older cohorts (`14d`, `30d`) show higher apparent survival than `7d` due to **index composition & survivorship bias**: inactive bonding curves drop out of active indexer coverage while migrated AMMs (`pumpswap`, `raydium`, `meteora`) remain indexed, and `sort=pool_created_at_desc` fills `n` in minutes for `0–1d` vs hours for `30d`.
- This tool measures **indexed Solana DEX pool samples (`n` and UTC timestamp displayed explicitly)**—never a complete census of every Solana launchpad transaction.

## Architecture & Security

- **Server-Side Only CoinGecko Client (`src/lib/coingecko.ts`)**: Reads `COINGECKO_API_KEY` exclusively on the server via Next.js Server Components (`src/app/page.tsx`) and API routes (`/api/cohorts`, `/api/pool/[address]`, `/api/health`). Zero secrets enter client bundles.
- **State-Synced Media Engine (`src/lib/x-thread.ts`)**: Generates the 5-post X thread directly from the live `DashboardSnapshot` state displayed in the funnel, cohort table, and pool explorer.

## Local Setup

```bash
cp .env.example .env
# Set COINGECKO_API_KEY=<your_analyst_key> inside .env (gitignored)
npm install
npm run dev
```

## Verification Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

*Data powered by [CoinGecko](https://www.coingecko.com/en/api).*
