# LongTail Survival: Demo Video Script (target 2:40, hard cap 2:50)

Record from the **live Vercel URL** at 1440×900 (browser zoom 100%, dark OS theme). Click **Refresh** once before recording. Read the hero numbers aloud as they appear on screen. **Do not read numbers from this script**, because live data drifts. `[n]`, `[X%]` and similar are placeholders for the on-screen values.

> Before recording: open `/api/health` in a separate tab, confirm `hasApiKey: true`, then close the tab. Never show it or `.env` on camera.

| Time | Shot (screen action) | Voiceover |
|---|---|---|
| 0:00–0:12 | Hero, held still. Cursor rests on the headline. | "Most Solana launches look liquid. Few still trade. LongTail Survival measures that, using live CoinGecko onchain data." |
| 0:12–0:25 | Hover Day-7 Survived, then Day-7 Zombie, then the n/timestamp badge. | "In this snapshot of [n] indexed Solana pools, only [X%] of 7-day-old pools still have liquidity *and* trading. [Y%] are zombies: they still show a thousand dollars or more of reserve, but zero volume." |
| 0:25–0:40 | Scroll to the 3 insight cards and point to *Virtual Reserve Illusion*. | "That's the Virtual Reserve Illusion. Abandoned Pump.fun bonding curves keep reporting about $1.2–1.5k in virtual reserve after trading dies, so liquidity alone overcounts survivors." |
| 0:40–1:00 | Section 01 funnel with the 7d tab active. Then click 0–1d → 7d → 30d. | "The funnel goes sampled, liquid, traded, survived. The yellow annotation marks the big drop: liquid to traded. Day 0 to 1 mostly trades. By day 7, trading collapses." |
| 1:00–1:15 | Section 02, the 100-dot chart. Sweep across the cohorts. | "Every dot is one real pool. Emerald survived, amber zombie, red fragile. Day 7 is mostly amber." |
| 1:15–1:25 | Section 03 matrix. Point to the 30d asterisk footnote. | "Every cell shows percent and count. Thirty-day survival looks higher, but that's indexer pruning: dead curves drop out. We flag it instead of hiding it." |
| 1:25–1:50 | Section 04: click **Proof B (7d zombie)**. The drawer opens. Scroll through the reserve vs $0 volume, flat OHLCV, score and risk flags. | "Here's a zombie. About $1.4k reserve, zero 24h volume, a flat hourly chart. The score breaks down into liquidity, volume, holders and authorities, and the flags explain why in plain English." |
| 1:50–2:10 | Close the drawer and click **Proof A (survivor)**. Show mint/freeze *Renounced*, the top-10 holder bar, top holders with the LP tag, the sparkline and the Solscan link. | "Compare a survivor. Mint and freeze authority renounced, top-10 holders around [Z%], real hourly flow. Each pool links to GeckoTerminal and Solscan so anyone can verify on-chain." |
| 2:10–2:25 | Section 05A X thread. Click **Copy** on the hook post. | "The X thread is built from the same snapshot state, so every number matches the dashboard. Copy and post." |
| 2:25–2:40 | Section 05B methodology. Slow scroll. | "Methodology is up front: about 100 pools per cohort from the CoinGecko megafilter. Not a census. Window compression and survivorship bias are disclosed. The score is ours, not a CoinGecko field, and it isn't financial advice." |
| 2:40–2:50 | Return to the hero and fade out. | "LongTail Survival: liquidity is easy to fake, trading isn't. Built on the CoinGecko API, for Solana." |

## Shot checklist

- [ ] Hero numbers, n and UTC timestamp are clearly readable.
- [ ] The funnel drop-off annotation is visible.
- [ ] Both drill-downs (zombie and survivor) are shown, with holders, authorities and OHLCV.
- [ ] The X thread copy is shown.
- [ ] The methodology/bias caveat is shown.
- [ ] No `.env`, API key, terminal or Vercel env page appears on screen.
- [ ] Total length is ≤ 2:50.

## Notes

- `docs/demo/longtail-survival-demo.mp4` is a **stale pre-polish draft** (61s, old UI). Re-record from the live URL and upload to YouTube/Loom as unlisted. Do not submit the old file.
- If CoinGecko rate-limits during recording (the badge shows CACHED or an error), wait about 60s and click Refresh.
