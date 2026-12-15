# LongTail Survival — Final Superteam Submission Checklist

- **Bounty:** Superteam × CoinGecko — *Long Tail: Analytics, Data & Media*
- **Official Deadline:** 16 Dec 2026 06:59 WIB (`2026-12-15 23:59 UTC`)
- **Live URL:** https://longtail-survival.vercel.app/
- **Public GitHub Repo:** https://github.com/fadag6405-sys/longtail-survival
- **Verified Production Commit (Final Bug-Fix & Polish):** `1912b24` (`Vercel: Ready`)
- **Synced Cover / Screenshots / README Snapshot:** `2026-12-15 23:12 UTC` (`n=400`, 100 pools/cohort)

---

## Submission Description (`284 / 350` chars — Copy-Ready)

```text
LongTail Survival: a Solana data dashboard measuring how many token pools stay liquid and traded after 1, 7, 14 and 30 days, using CoinGecko onchain megafilter, token info, top holders and OHLCV. Includes survival funnel, 100-dot cohort chart, token drill-down and shareable X thread.
```

---

## Deliverable Verification Checklist

- [x] **Live deployed URL works:** https://longtail-survival.vercel.app/ (`Vercel: Ready` on commit `1912b24`)
- [x] **Health check clean:** `GET /api/health` returns `{"ok": true, "hasApiKey": true}`, zero secrets exposed
- [x] **Hero 5-second test (`1280×720`):** Single-row `47px` dark-glass navbar, geometric `LongTailMark` SVG, grid void depth (`#070B12`), bundled `Inter Tight` + `Inter` + `JetBrains Mono`, Day-7 Survived vs Zombie contrast frame + interactive 10×10 hero unit field + Motion cohort pill, live proof chips, `n=400`, UTC timestamp, non-census benchmark chip, dual proof CTAs, CoinGecko attribution, 3 insights — zero pink/gradient blobs
- [x] **Figure 01 Funnel:** `Sampled → Still Liquid → Still Traded → Survived` + `Active >=$100` sensitivity bar, direct `% (count/n)`, inline yellow zombie cliff bracket, smooth CSS width transitions (zero remount flash, zero `-0 pp` bug)
- [x] **Figure 02 100-Dot Unit Field:** 4×100 interactive squares, square legend, `% (count)` strip, cross-sectional caption
- [x] **Figure 03 Cohort Matrix:** `% + (count/n)`, proportional micro-bars, median reserve/volume, DEX shift, yellow bias footnote, mobile `390px` card stack with zero overflow
- [x] **Figure 04 Explorer & Drill-Down:** 1-click Proof A (Survivor) ↔ Proof B (7d Zombie) switcher inside drawer with idle pre-warm + client cache (`219ms` instant switch, zero skeleton flash), 4-part Survival Score + GT Score, plain-English flags, SPL Mint/Freeze/Dev Holding, Top-10 concentration bar capped cleanly at `100%` for bonding-curve/LP overlap (never displays `>100%`), 24h hourly OHLCV, GeckoTerminal & Solscan links, exact disclaimer
- [x] **05A X Thread & 05B Methodology:** Copy-ready 5-post thread (`<=280` chars each), `Copy Snapshot JSON`, 5-endpoint CoinGecko server-proxy audit table
- [x] **12 Canonical Live Screenshots:** `docs/screenshots/` all synchronized to `2026-12-15 23:12 UTC` (`hero-1280x720.png`, `funnel-1440x900.png`, `dot-matrix-1440x900.png`, `cohort-matrix-1440x900.png`, `drilldown-zombie-1440x900.png`, `drilldown-survivor-1440x900.png`, `drilldown-survivor-holders-ohlcv-1440x900.png`, `x-thread-1440x900.png`, `methodology-1440x900.png`, `mobile-hero-390x844.png`, `mobile-matrix-390x844.png`, `mobile-drawer-390x844.png`)
- [x] **Preview / Cover Image:** `docs/cover-longtail-survival.png` (`1600×900`, launch poster hierarchy with official Solana SVG, Proof A/B bar, 10×10 unit field, `2 Alive · 42 Zombie · 56 Fragile`, `-42 pp CLIFF`, zero pink)
- [x] **Narrated Motion Demo Video (`<= 3 min`):** `docs/demo/longtail-survival-demo.mp4` (`1920×1080`, `30 fps`, `2:42.5`, `45.2 MB`, `bt709`, Google AI Studio expressive VO + Spotify Pedalboard broadcast DSP + Mixkit BGM sidechain ducking + Pro WAV SFX at `-14.1 LUFS`, `-1.2 dBTP`, GSAP + Rough.js Polarity Flip + macro-zoomed live `23:12 UTC` UI walkthrough + non-overlapping captions, `check.py` `ok: true, failed: 0`)
- [x] **README Final:** Cover image, live URL, `n=400` (`23:12 UTC`) findings table, canonical screenshots, exact headings `## How CoinGecko API is used` and `## How Solana is used`, methodology, disclaimer, attribution
- [x] **X Launch Drafts:** `docs/x-launch-drafts.md` (build-in-public post tagging `@SuperteamDAO` & `@coingecko` + synced 5-post thread at `23:12 UTC`)
- [x] **Security & Quality Gates:** `npm test` (8/8), `typecheck`, `lint`, `build`, API smoke, zero console/overflow errors, zero `-0 pp`, zero `>100%` Top-10, zero key leaks across repo, static bundles, live HTML, and screenshots

---

## Remaining Manual Steps (You Execute)

1. **Review & approve deliverables** (`docs/cover-longtail-survival.png`, `docs/demo/longtail-survival-demo.mp4`, `docs/screenshots/`, `README.md`, `docs/x-launch-drafts.md`).
2. **Upload demo video** (`docs/demo/longtail-survival-demo.mp4`) as Unlisted on YouTube or Loom and replace `[DEMO_VIDEO_URL]` in `README.md` with your live video link (then commit & push `README.md`).
3. **Submit manually on Superteam Earn:** paste live URL (`https://longtail-survival.vercel.app/`), public repo (`https://github.com/fadag6405-sys/longtail-survival`), demo video URL, cover image (`docs/cover-longtail-survival.png`), and the 284-char description above.
4. **Post X build-in-public draft / 5-post thread** from `docs/x-launch-drafts.md` tagging `@coingecko` and `@SuperteamDAO`.
