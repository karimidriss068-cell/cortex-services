`hero-background.mp4` is the raw source clip. The site doesn't play it
directly — it plays a seamless loop generated from it:

- `hero-loop-crossfade.mp4` / `.webm` — the last second blends into the
  first second, so the loop has no visible jump cut. Used by default.
- `hero-loop-boomerang.mp4` / `.webm` — plays forward, then in reverse.
- `hero-poster.jpg` — poster frame, extracted from the source clip.

Regenerate all of the above from `hero-background.mp4` with:

```
npm run build:hero-loops
```

(requires `ffmpeg`/`ffprobe` on PATH — see
[scripts/build-hero-loops.mjs](../../scripts/build-hero-loops.mjs)).

Switch which loop the hero plays via `HERO_VIDEO_LOOP` in
[src/lib/constants.ts](../../src/lib/constants.ts).
