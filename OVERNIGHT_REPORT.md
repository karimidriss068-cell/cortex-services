# Overnight report — `overnight-redesign`

Running log of what was done, decisions made without asking, and anything
still open. Performance numbers live in [audit/report.md](audit/report.md).

## Standing rules for this run

- Headless only. No browser windows or apps are opened (`npm run audit`
  and `npm run audit:real` are both headless; `--headed` is manual-only).
  After every audit, check that no Playwright browser or `next start`
  server is still running.
- Don't touch `/book`, `BOOKING_URL`, or the GHL embed.
- Keep Playfair Display + Geist. Skip Google Stitch.

## Log

### 1. Re-took the performance baseline

- Done on AC power: the idle frame rate is 60fps and the earlier 30fps cap
  is gone. See [audit/report.md](audit/report.md#step-1--baseline-2026-09-28-ac-power--runs01-baselinemd).
- **Decision:** `pmset` still reports `lowpowermode 1` (macOS may be set to
  "Low Power Mode: Always"). It no longer caps frames on AC power, so I
  left system settings alone rather than change them.
- **Decision:** the audit now writes raw runs to `audit/runs/` (default
  `audit/latest.md`). `audit/report.md` is the curated before/after log, so
  a casual `npm run audit` can't overwrite the history.

### 2. The ~233ms hero frame

- Reproduced in one batch (633ms / 167ms / 150ms at y≈290), then 0 times
  in about 60 further attempts. LoAF shows no script or style/layout time
  in those frames. **Cause not identified, and no fix applied.** Details in
  [audit/report.md](audit/report.md#step-2--the-233ms-first-scroll-frame-at-the-top-of-the-hero).
