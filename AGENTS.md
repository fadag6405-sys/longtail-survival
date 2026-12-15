# LongTail Survival — Carbon Audit & Rescue Plan

- **Repository:** `https://github.com/fadag6405-sys/longtail-survival` (public, `master`, audited baseline commit: `25cff37`)
- **Track:** Superteam × CoinGecko **Long Tail — Analytics, Data & Media** ($6,250 prize pool)
- **Official Deadline:** 16 Dec 2026 06:59 WIB (15 Dec 23:59 UTC) · **Internal Target:** 15 Dec 2026 22:00 WIB
- **Model Workflow:**
  - **Audit & Final QA:** Gemini 4 Carbon (High)
  - **Main Implementation, UI/Dataviz Polish, Screenshots, README/Demo Prep:** Gemini 4 Neon (High)
  - **Light Micro-Fixes After QA:** Gemini 4 Hydrogen (Medium)
  - **Mode:** Single agent only — **NO subagents, NO background tasks, NO automations, NO Orchestrator.**

---

## 1. Product Thesis & Locked Definitions

- **Core Question:** *"Do Solana launches live past day 7?"* — How many Solana DEX token pools stay liquid and actively traded across **0–1d, 7d, 14d, and 30d** age cohorts?
- **Locked Definitions:**
  - **Still Liquid:** `reserve_in_usd >= $1,000`
  - **Still Traded:** `volume_usd.h24 > $0`
  - **Survived (Primary):** `reserve_in_usd >= $1,000 AND volume_usd.h24 > $0`
  - **Zombie Curve:** `reserve_in_usd >= $1,000 AND volume_usd.h24 == $0`
  - **Active Flow (Sensitivity):** `reserve_in_usd >= $1,000 AND volume_usd.h24 >= $100`
- **Winning Core Insight — Virtual Reserve Illusion:** Abandoned Pump.fun bonding curves keep reporting `~$1,200–$1,500` in virtual reserves after 24h trading volume drops to `$0`. Liquidity alone overstates survival (e.g., 56% of sampled 7d pools hold `>=$1k` reserve with `$0` volume).

---

## 2. Carbon Audit Findings on Baseline (`25cff37`)

### A. Endpoint Truthfulness & Data Layer Gaps (`src/lib/coingecko.ts`, `src/lib/survival.ts`)
1. **Unimplemented `token/info` & `top_holders` Calls:**
   - Submission copy, brief (§3 Fitur 2, §5), and demo outline state that Drill-Down uses **CoinGecko onchain megafilter, token info, top holders, and OHLCV**.
   - In `25cff37`, `getPoolDetail()` only calls `/onchain/networks/solana/pools/{address}` and `/ohlcv/hour`. It does **not** yet call:
     - `GET /onchain/networks/solana/tokens/{mint}/info` (verified HTTP 200 on Analyst plan: `gt_score`, `gt_score_details`, `mint_authority`, `freeze_authority`, `holders.count`, `holders.distribution_percentage.top_10`, `developer_holding_percentage`).
     - `GET /onchain/networks/solana/tokens/{mint}/top_holders?holders=10` (*Analyst-exclusive*, verified HTTP 200: `holders[]` with `rank`, `address`, `percentage`, `value`).
2. **Missing Project Score Decomposition, Risk Flags & Mandatory Disclaimer:**
   - Must add transparent 0–100 Survival Health decomposition (4 capped components: Liquidity Depth, 24h Trade Flow, Holder Distribution, Authority Safety), plain-English flags (`Zombie Reserve`, `No Trades 24h`, `Top-10 Concentration >80%`, `Authority Active`, `Migrated AMM`), and exact UI notice:
     > *"Score by LongTail Survival, not a CoinGecko field. Not financial advice."*
3. **CoinGecko Proxy Edge Cases:**
   - Limit upstream concurrency (`max 6` parallel requests + `8s` timeout + 1 retry on `429`/`5xx`) instead of firing 20–40 simultaneous requests in `Promise.all`.
   - Extract fallback `baseAddress` by stripping `solana_` from `relationships.base_token.data.id` when `included` metadata omits `attributes.address`.
   - Add `180s` server-side TTL cache for `getPoolDetail()`.

### B. Security Hygiene Gaps
- `.env` is gitignored, `.env.example` is empty (`COINGECKO_API_KEY=`), and `0` key leaks exist in `25cff37`.
- **Hardening fix:** Sanitize `fetchCgJson()` and API route error responses (`src/lib/coingecko.ts:85`, `src/app/api/**`) so upstream response bodies are never echoed to client JSON.

### C. UI / Data-Viz Anti-Slop Gaps
1. **Palette Drift:** Replace terracotta/cream/rose (`#e86a42`, `#ece8df`, `#e05d6f`) with locked dark charcoal editorial tokens:
   - Canvas `#0A0E14`–`#11161D`, Panel `#151B24`, Border `1px #232B36`
   - Survived Emerald `#00C896`, Zombie Amber `#FFB224`, Fragile/Dead Muted Red `#F6465D`, Annotation-only Yellow `#FACC15` (zero pink/magenta/violet, zero gradient blobs).
2. **5-Second Above-the-Fold Hierarchy (`1280×720`):**
   - Extra-bold `44–56px` hero headline: **`Most Solana launches look liquid. Few still trade.`**
   - Dominant `56–68px` tabular-mono **Day-7 Survived %** vs **Day-7 Zombie Rate %**, sample `n`, snapshot UTC time, live/cached badge, CoinGecko attribution, and 3 auto-generated live insights.
3. **Visual Proof Upgrades:**
   - **01 Survival Funnel:** Horizontal funnel bars (`Recharts` / precision SVG) with in-bar counts, `% of cohort`, and step-to-step drop-off (`Liquid -> Traded` zombie cliff).
   - **02 100-Dot Cohort Unit Chart:** `10×10` (`n=100`) interactive pool dots per cohort (`0–1d`, `7d`, `14d`, `30d`) colored Survived / Zombie / Fragile-Dead; click opens Drill-Down.
   - **03 Cohort Matrix:** Prints `%` + `(count/n)` in every cell, median reserve (`p25–p75`), DEX shift (`pump-fun` -> `pumpswap`/AMMs), window-compression footnote, and `390px` mobile card stack.
   - **04 Explorer & Drill-Down Sheet:** 1-click *"Compare Proof: Survivor vs 7d Zombie"* quick-picks, accessible Radix Sheet drawer, Top-10 Holder bar, Mint/Freeze badges, GT Score, hourly OHLCV sparkline, GeckoTerminal + Solscan links, mobile card stack.

### D. Deploy, README & Demo Gaps
1. **Live Deploy:** Pending user manual import on Vercel with server-side `COINGECKO_API_KEY`.
2. **README.md:** Needs exact headings `## How CoinGecko API is used` and `## How Solana is used`, hero screenshot + live URL at top, locked cohort findings table, and limitations/disclaimer.
3. **Demo Script (`docs/demo-video-script.md`):** Upgrade to `2:30–2:50` walkthrough script & shotlist designed to be recorded from the live deployed URL.

---

## 3. Reference ATM Mapping & Anti-Copy Boundaries

- **Dune (#1) & DeFiLlama (#4):** Numbered modules (`01`–`05`), explicit alive/zombie/dead definitions, dominant Day-7 hero metric + timestamp + `n` credibility. *Do not copy:* Dune SQL/branding/skulls or DeFiLlama TVL chrome.
- **spotlesssoul (#2) & cargo-pacho (#3):** Auto-generated snapshot insights (3 bullets), transparent 4-part score decomposition, plain-English risk flags, live/stale badge, Solscan + GeckoTerminal links. *Do not copy:* code, momentum formula, thresholds verbatim, or fictional demo mode.
- **The Pudding (#5) & Flourish (#6):** Concrete Virtual Reserve Illusion arc + 100-dot unit chart per cohort + step drop-off annotation. *Do not copy:* Pudding prose style or Flourish scrolly templates.
- **Plotly (#7) & Apex shadcn (#8):** Semantic cohort matrix with `% + count` in every cell + funnel drop-off from previous step and top. *Do not copy:* rainbow heatmaps, radial gauges, or paid template assets.
- **Bubblemaps (#9) & Arkham (#10):** Concentration visual bar & clean entity/status badges in drill-down. *Do not copy:* proprietary entity attributions or holder graph claims without data.

---

## 4. Exact Files to Touch

1. `package.json` — Add `recharts`, `zod`, `@radix-ui/react-dialog`, `@radix-ui/react-tooltip` (open-source MIT/ISC only).
2. `src/lib/types.ts` — Types for token security info, top holders, score breakdown, risk flags, and generated insights.
3. `src/lib/survival.ts` — `computeSurvivalScore()`, `deriveRiskFlags()`, `generateSnapshotInsights()`, featured Survivor/Zombie selector.
4. `src/lib/coingecko.ts` — Concurrency throttle (`max 6`), Zod schemas, sanitized errors, `baseAddress` fallback, `180s` drill-down cache, `/tokens/{mint}/info` + `/tokens/{mint}/top_holders` integration.
5. `src/lib/x-thread.ts` — 5 live-synced posts (`<= 280` chars each) aligned with updated Day-7 & Zombie framing.
6. `src/app/api/cohorts/route.ts` & `src/app/api/pool/[address]/route.ts` — Sanitized error handling & optional `mint` param resolution.
7. `src/app/globals.css` & `src/app/layout.tsx` — Dark charcoal editorial tokens & typography rules.
8. `src/components/DashboardClient.tsx` — `1280×720` above-the-fold hero, generated insights strip, numbered sections `01`–`05`.
9. `src/components/SurvivalFunnel.tsx` & `src/components/CohortDotMatrix.tsx` — Recharts/SVG funnel drop-off + 100-dot unit chart per cohort.
10. `src/components/CohortTable.tsx` — Cohort matrix (`% + count`) + mobile card stack (`390px`).
11. `src/components/PoolExplorer.tsx` & `src/components/PoolDrilldownDrawer.tsx` — Survivor vs Zombie quick-compare, Radix Sheet drawer, Top-10 Holders, GT Score, Mint/Freeze badges, OHLCV sparkline, score decomposition, risk flags, disclaimer.
12. `src/components/XThreadPanel.tsx` & `src/components/MethodologySection.tsx` — Palette polish & prominent bias/caveat framing.
13. `test/survival.test.ts`, `README.md`, `docs/demo-video-script.md`, `docs/screenshots/*.png`.

---

## 5. Execution Stages, Exact Test Commands & Final Report Format

### Sequential Foreground Test Commands (Windows PowerShell)
Always run sequentially in the foreground (never parallel, never background daemons left running; use `npm.cmd` on Windows PowerShell 5.1):
1. `npm.cmd test` — Node 24 native test runner on `test/survival.test.ts` (must pass all assertions including `<=280` char X thread).
2. `npm.cmd run typecheck` — `tsc --noEmit` (0 errors).
3. `npm.cmd run lint` — `eslint .` (0 errors, 0 warnings).
4. `npm.cmd run build` — `next build` (clean production build).
5. **Foreground API Smoke Test:** Start production build (`next start -p 3199`), verify `GET /api/health`, `GET /api/cohorts?pages=5`, and `GET /api/pool/<address>?mint=<mint>` (confirming non-empty cohorts, `tokenInfo`, `topHolders`, `score`, `riskFlags`, and `ohlcv`), verify SSR HTML contains zero secret prefixes, then terminate server cleanly.
6. **Browser Visual QA:** Capture Playwright screenshots at `1280x720`, `1440x900`, and `390x844` into `docs/screenshots/`, verifying `0` console errors, `0` failed requests, and `0` horizontal overflow (`scrollWidth <= innerWidth`).
7. **Key-Leak Scan:** Grep `src/`, `test/`, `docs/`, `README.md`, `.env.example`, `AGENTS.md`, `.agents/`, `.next/`, and git staged diff for `CG-` and `NEXT_PUBLIC_COINGECKO` (`0` matches).

### Execution Stages (Champion Polish & Branding Package)
1. **Stage 1 (Done — `b141761`):** Data/API upgrades (`token/info` + `top_holders` + throttling + Zod + sanitized errors + `180s` drill-down cache + score/flags + generated insights) and initial dark charcoal UI/dataviz. Live on `https://longtail-survival.vercel.app/`.
2. **Stage 2 (Champion UI/UX Polish — Neon High):**
   - Bundle offline-safe `@fontsource-variable/inter-tight`, `@fontsource-variable/inter`, `@fontsource/jetbrains-mono`; align `#94A3B8` muted ink; add `prefers-reduced-motion`-safe motion primitives (`bar-wipe`, `dot-fade`, `drawer-slide`).
   - Hero 5-second test (`1280×720`): single-row sticky navbar even on `CACHED`/`STALE CACHE`, `56–62px` tabular Day-7 metrics with single-run count-up, dual proof CTAs (`Zombie` + `Survivor`), upfront non-census caveat chip, refresh skeleton pulse, error Retry button.
   - Precision editorial SVG/div Survival Funnel (`01`): all 4 locked stages (`Sampled` → `Liquid >=$1k` → `Traded >$0` → `Survived`) + `Active >=$100` sensitivity bar, direct `% (count/n)` labels (fixes tied-`pct` bug), yellow `LIQUID -> TRADED CLIFF` bracket annotation, hover tooltip, `280ms` bar wipe.
   - 100-Dot Unit Field (`02`): square legend matching `10×10` grid, `% + count` strip, hover scale, subtle stagger entrance, Figure 02 cross-sectional caveat caption.
   - Cohort Survival Matrix (`03`): Figure 03 header, `7d CORE CLIFF` row highlight, proportional Survived/Zombie micro-bars, `390px` mobile card stack showing Liquid/Traded/Survived/Zombie/Active with zero overflow.
   - Explorer & Drill-Down Drawer (`04`): sticky header 1-click `Proof A (Survivor) ↔ Proof B (7d Zombie)` switcher, layout-matched dark loading skeleton, error Retry button, smooth `220ms` slide-in animation, 1-candle OHLCV flat-line fix + price gridlines, Explorer `Reset Filters` empty state, exact disclaimer (`Score by LongTail Survival, not a CoinGecko field. Not financial advice.`).
   - X Thread (`05A`) & Methodology (`05B`): emerald `Copied` state, `Copy Snapshot JSON` verification button, compact 5-endpoint audit table.
3. **Stage 3 (QA Freeze — Sequential Foreground):** Run `npm.cmd test`, `typecheck`, `lint`, `build`, local API smoke, acceptance screenshots (`1280×720`, `1440×900`, `390×844`), console/overflow check, key-leak grep (`0` hits).
4. **Stage 4 (GitHub Push & Live Deploy Verification):** Push clean `master` (never `.env`/API key); verify Vercel production equals final commit and `Ready` (or pause for manual user redeploy); verify live polished hero + `/api/health` (`hasApiKey: true`).
5. **Stage 5 (Final Branding Package — Post-Live Verification Only):** Capture canonical live screenshots, generate dark-charcoal cover preview image, record & assemble `<= 3 min` narrated demo video from live URL, update `README.md` (`n=400`, live URL, demo link, required CoinGecko/Solana headings), write X build-in-public draft + synced 5-post thread, run Carbon final QA + `<= 350`-char submission checklist. Never submit to Superteam.

### Required Final Report Format
Every stage completion / final report to the user must be concise (diff summary, no full file dumps) and include:
- **Changed Files** (bulleted list with concise diff summary)
- **Test & Verification Results** (exact pass/fail counts for `test`, `typecheck`, `lint`, `build`, API smoke with `n` + UTC timestamp, browser console/overflow audit, key-leak grep)
- **Screenshot Paths** (clickable `file://` links for `1280x720`, `1440x900`, `390x844`)
- **README Status** (headings, findings sync, screenshots, `[LIVE_VERCEL_URL]` placeholder)
- **Demo Script Status** (`2:30–2:50` live-URL shotlist coverage)
- **Remaining Risks** (honest data/rate-limit/deployment caveats)
- **Exact Vercel Deploy Steps** (env var name `COINGECKO_API_KEY` only — never key value)
- **Submission Description Draft** (`<= 350` chars, 100% backed by verified features)
