# LongTail Survival — Workspace Standing Rules

These rules apply without exception to every agent session (`Carbon`, `Neon`, `Hydrogen`) working in `longtail-survival`.

## 1. Execution & Agent Mode
- **Single agent only.** Never spawn subagents, never use Orchestrator, never start background tasks, and never create scheduled automations/crons.
- Run all builds, tests, smoke checks, and Playwright screenshot scripts **sequentially in the foreground** to avoid port/RAM contention.
- Do **not** rebuild the project from zero; evolve the existing Next.js App Router + TypeScript + Tailwind repository surgically.

## 2. Zero-Leak Security & Boundary Rules
- **Never** read+print, echo, log, hardcode, commit, screenshot, or include any `COINGECKO_API_KEY` value in chat, reports, client bundles, or error payloads.
- `COINGECKO_API_KEY` must **only** be accessed on the server (`process.env.COINGECKO_API_KEY`), never prefixed with `NEXT_PUBLIC_`.
- Sanitize upstream HTTP error messages before returning JSON from `/api/**` routes so upstream debug bodies never reach the client.
- `.env` and `.env.*` (except empty `.env.example`) must remain gitignored. Run a key-leak grep across `src/`, `test/`, `docs/`, `README.md`, `.env.example`, and `.next/` before every git commit.
- **Never** submit to Superteam Earn and **never** deploy or authenticate using the user's accounts without explicit user action/approval.

## 3. Data Honesty & Methodology Guardrails
- **Locked Survival Definitions:**
  - `Still Liquid`: `reserve_in_usd >= $1,000`
  - `Still Traded`: `volume_usd.h24 > $0`
  - `Survived`: `Still Liquid AND Still Traded`
  - `Zombie Curve`: `reserve_in_usd >= $1,000 AND volume_usd.h24 == $0`
  - `Active Flow` (sensitivity): `reserve_in_usd >= $1,000 AND volume_usd.h24 >= $100`
- **Never claim a census** of all Solana tokens or launchpads. Always frame figures as an observed sample (`n` pools per age cohort) from CoinGecko Onchain Megafilter, displaying `n`, UTC fetch timestamp, `LIVE` vs `CACHED` status, and CoinGecko attribution on every data view.
- Disclose **Survivorship / Indexer Pruning Bias** (older dead curves drop out of active indexing while migrated AMMs like PumpSwap/Raydium/Meteora persist) and **Sampling Window Compression** (`sort=pool_created_at_desc` fills `n=100` in minutes for `0–1d` vs hours for `14d`/`30d`).
- Explicitly label custom scores and risk flags in UI and README:
  `Score by LongTail Survival, not a CoinGecko field. Not financial advice.`
- Never fabricate fallback numbers; cached fallback states must display their authentic `fetchedAt` timestamp.

## 4. Anti-Slop Visual & UX Bar (Champion Hybrid: DeFiLlama + Dune Launch Radar + RugClock/Pudding + Arkham)
- **Palette (Dark Charcoal Editorial — Zero Pink/Violet/Gradient Blobs):**
  - Background: `#0A0E14`–`#11161D` · Panel: `#151B24` · Surface Raised: `#1B2430` · Border: `1px #232B36`
  - Ink: `#F8FAFC` / `#F3F6FA` · Muted: `#94A3B8`
  - Survived: Emerald `#00C896` · Zombie: Amber `#FFB224` · Fragile/Dead: Muted Red `#F6465D` · Annotation-only: Yellow `#FACC15`
- **Typography:** Offline-bundled `Inter Tight` ExtraBold display headlines (`44–56px` hero title), `Inter` UI body, and `JetBrains Mono` tabular monospace numerals (`56–64px` hero metric, `font-variant-numeric: tabular-nums`) on every metric, table cell, and counter.
- **Motion:** Purposeful, `prefers-reduced-motion`-safe micro-interactions only (`180–360ms` ease-out): single-run hero count-up, funnel bar wipe, subtle dot stagger, smooth drawer slide-in, emerald copy confirmation, layout-matched dark skeletons. Zero bounce/glitch/confetti/glow.
- **Above-the-Fold (`1280×720`) & Mobile (`390×844`):**
  - Single-row sticky navbar at `1280px` even on `CACHED`/`STALE CACHE`.
  - Hero thesis (`"Most Solana launches look liquid. Few still trade."`), Day-7 Survived %, Day-7 Zombie %, sample `n`, snapshot UTC time, non-census caveat, CoinGecko attribution, dual proof CTAs, and 3 insights must read cleanly in 5 seconds without card collisions or clipped labels.
  - Zero horizontal overflow at `390px` mobile (tables adapt cleanly via full-metric mobile card stacks; drill-down sheet fits mobile viewport with 1-click Proof A/B switcher).

## 5. File Allowlist & Token-Saving Rules
- Only read and edit allowlisted project files unless blocked: `package.json`, `AGENTS.md`, `.agents/rules/longtail.md`, `src/lib/{types,survival,coingecko,x-thread}.ts`, `src/app/api/{cohorts,pool/[address]}/route.ts`, `src/app/{globals.css,layout.tsx,page.tsx}`, `src/components/{DashboardClient,SurvivalFunnel,CohortDotMatrix,CohortTable,PoolExplorer,PoolDrilldownDrawer,XThreadPanel,MethodologySection}.tsx`, `test/survival.test.ts`, `README.md`, `docs/demo-video-script.md`, `docs/screenshots/*.png`.
- Do not re-read the entire repository or dump full files in reports; summarize diffs concisely.

## 6. Required Verification Commands & Deliverables Checklist
- `README.md` must include exact headings `## How CoinGecko API is used` and `## How Solana is used`, setup steps, `.env.example`, methodology/limitations, locked findings with `n` + timestamp, CoinGecko attribution, `[LIVE_VERCEL_URL]` slot, and 2–4 embedded screenshots.
- Run sequentially in foreground (PowerShell 5.1 uses `npm.cmd`):
  1. `npm.cmd test`
  2. `npm.cmd run typecheck`
  3. `npm.cmd run lint`
  4. `npm.cmd run build`
  5. Foreground API smoke (`/api/health`, `/api/cohorts`, `/api/pool/[address]`)
  6. Playwright screenshots (`1280x720`, `1440x900`, `390x844`) with `0` console errors and `0` horizontal overflow
  7. Key-leak grep (`CG-`, `NEXT_PUBLIC_COINGECKO`) -> `0` hits across repo & `.next/`.
- Final report format must contain: **changed files, test results, screenshot paths, README status, demo status, remaining risks, exact Vercel deploy steps** (env var name `COINGECKO_API_KEY` only).
