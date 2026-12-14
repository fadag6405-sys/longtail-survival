# LongTail Survival — Demo Video Script & Production Guide (<= 3 Minutes)

- **Target Duration:** `68s` (`1m 08s`, well under the `3m 00s` limit)
- **Format:** `1920x1080` (`16:9`), `30 fps`, H.264 MP4 (`docs/demo/longtail-survival-demo.mp4`)
- **Primary Data Reference:** Live CoinGecko Analyst API snapshot (`n=400` Solana pools across `0–1d`, `7d`, `14d`, `30d` cohorts, `2026-12-14 00:25 UTC`)

---

## Shotlist & Narration Timeline

### Scene 1 (0:00 – 0:08) · Editorial Hook
- **Visual:** Obsidian terminal opening card (`#0b0d10` canvas, `#e86a42` terracotta title bar).
- **On-Screen Text:** `LongTail Survival — Most Solana pools look "liquid" long after trading dies.`
- **Voiceover:**
  "If you measure Solana token survival by liquidity alone, the numbers lie. Here is what live CoinGecko Onchain Megafilter data actually shows across 400 Solana pools."

### Scene 2 (0:08 – 0:22) · Hero Metrics & 4-Stage Survival Funnel (`dashboard-desktop.png`)
- **Visual:** Desktop screenshot of Hero KPI strip + Survival Funnel SVG (`All 4 Cohorts n=400`).
- **On-Screen Callout:** `73.3% Reserve >= $1k | Only 24.8% Survive (>= $1k AND 24h Vol > $0)`
- **Voiceover:**
  "Look at the top funnel across 400 sampled pools: 73.3% clear $1,000 in reported reserve. Yet once we filter for 24-hour volume above zero, only 24.8% survive overall—and in the 7-day cohort, 56% are zombie bonding curves holding virtual reserves with zero daily trades."

### Scene 3 (0:22 – 0:34) · Cohort Benchmarks & Explorer (`cohorts-explorer.png`)
- **Visual:** Desktop scroll onto Cohort Survival Table + Sampled Pool Drill-Down Table.
- **On-Screen Callout:** `0-1d: 65% | 7d: 0% | 14d: 18% | 30d: 16% (DEX mix shifts to PumpSwap/AMMs)`
- **Voiceover:**
  "In the cohort table, clicking any row filters the funnel and pool explorer immediately. You can watch Pump.fun bonding curves dominate launch day and then fall off by day 14 and day 30 as PumpSwap, Raydium, and Meteora pools persist."

### Scene 4 (0:34 – 0:46) · Token Drill-Down & Server Proxy (`drilldown-drawer.png`)
- **Visual:** Open Token Drill-Down drawer (`RPTO / SOL`, `Reserve $1.50k PASS`, `Vol $17.30 PASS`, `4 Buys / 1 Sells`).
- **On-Screen Callout:** `Server-side /api/pool/[address] · Zero API key exposure in client bundle`
- **Voiceover:**
  "Clicking any pool opens a live drill-down powered strictly by Next.js server routes—checking both survival rules, 24-hour buy-sell pressure, pool age, contract addresses, and hourly CoinGecko OHLCV trajectories without ever exposing our API key."

### Scene 5 (0:46 – 0:57) · Live State-Synced X Thread (`x-thread.png`)
- **Visual:** Copy X Thread panel (5 posts synced to `n=400`, `2026-12-14 00:25 UTC`).
- **On-Screen Callout:** `5-post analytical X thread computed directly from live snapshot state`
- **Voiceover:**
  "For media and distribution, the five-post X thread reads straight from the exact same live JSON state—zero hardcoded metrics, ready to copy post-by-post or as a complete thread."

### Scene 6 (0:57 – 1:08) · Methodology & Survivorship Bias (`methodology-bias.png`)
- **Visual:** Methodology & Survivorship Bias section + footer attribution (`Powered by CoinGecko`).
- **On-Screen Callout:** `Transparent n, UTC timestamp, DEX window spans & survivorship bias guardrails`
- **Voiceover:**
  "Finally, we lock our definition and document survivorship bias upfront: older cohorts compress fewer inactive curves, so 30-day survival ticks up relative to day 7. Always benchmark indexed cohorts—never claim a full launchpad census."
