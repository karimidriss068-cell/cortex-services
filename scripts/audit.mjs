// Builds and serves the production site, then audits every known page.
//
// Everything runs HEADLESS by default — no browser window ever opens. Pass
// --headed yourself to watch a run; automated sessions/loops must never
// use it.
//
// Two modes:
//
//   npm run audit        Screenshots each page at desktop (1440px) and
//                        mobile (390px) widths at several scroll positions
//                        (for design review), then a quick wheel-scroll
//                        frame check. Not a scroll-performance measurement —
//                        use audit:real for that.
//
//   npm run audit:real   Scroll-performance measurement. Chromium's new
//                        headless mode (full browser, real GPU compositing —
//                        not the software-rendered headless shell), autoplay
//                        allowed and the hero video verified to be actually
//                        playing, and a steady, constant-speed scroll gesture
//                        synthesized by the browser itself (CDP
//                        Input.synthesizeScrollGesture, so it goes through
//                        the real input pipeline and Lenis). Frame times are
//                        measured with requestAnimationFrame in the page;
//                        Long Animation Frame entries attribute slow frames
//                        to scripts. Two passes per viewport (cold, then
//                        warm). Mobile runs with touch input and 4x CPU
//                        throttling to approximate a phone. The report
//                        explains what this can and cannot tell us.
//
// Options: --out=path (default audit/latest.md; audit/report.md is the
//          curated before/after log, raw runs are kept in audit/runs/),
//          --skip-build,
//          --pages=/,/book, --headed (manual use only)
//
// The browser and the `next start` server are always shut down when the
// run ends, including on failure or Ctrl-C.
import { chromium } from "playwright";
import { spawn, execSync, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = 4790;
const BASE_URL = `http://localhost:${PORT}`;
const JANK_THRESHOLD_MS = 50;
const SCROLL_DURATION_MS = 4000;
const SCREENSHOT_STEPS = [0, 0.33, 0.66, 1];

// Extend as new pages are added during the redesign.
const DEFAULT_PAGES = ["/", "/book"];

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const REAL = flag("real");
const HEADED = flag("headed");
const SKIP_BUILD = flag("skip-build");
const OUT_PATH = option("out") ?? "audit/latest.md";
const PAGES = option("pages")?.split(",") ?? DEFAULT_PAGES;

// Real-mode scroll settings.
const REAL_SCROLL_SPEED = { desktop: 1200, mobile: 900 }; // px/s, constant
const MOBILE_CPU_THROTTLE = 4;

// channel "chromium" = the full Chromium build in its new headless mode,
// which composites on the real GPU (Metal on macOS). Without it Playwright
// uses chromium-headless-shell, which renders with SwiftShader (software).
function launchBrowser() {
  return chromium.launch({
    channel: "chromium",
    headless: !HEADED,
    args: [
      "--autoplay-policy=no-user-gesture-required",
      "--ignore-gpu-blocklist",
      "--enable-gpu-rasterization",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
    ],
  });
}

// macOS Low Power Mode caps frame delivery at 30Hz system-wide (no Chromium
// flag lifts it), which makes every frame look like a 33ms frame. Read-only
// check so the report can say when that's happening.
function powerState() {
  if (os.platform() !== "darwin") return null;
  try {
    const batt = execFileSync("pmset", ["-g", "batt"], { encoding: "utf8" });
    const settings = execFileSync("pmset", ["-g"], { encoding: "utf8" });
    return {
      onBattery: batt.includes("'Battery Power'"),
      lowPowerMode: /lowpowermode\s+1/.test(settings),
    };
  } catch {
    return null;
  }
}

let activeBrowser = null;
let activeServer = null;

async function cleanup() {
  await activeBrowser?.close().catch(() => {});
  activeBrowser = null;
  if (activeServer && activeServer.exitCode === null) {
    const exited = new Promise((resolve) => activeServer.once("exit", resolve));
    activeServer.kill("SIGTERM");
    await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))]);
    if (activeServer.exitCode === null) activeServer.kill("SIGKILL");
  }
  activeServer = null;
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    cleanup().finally(() => process.exit(130));
  });
}

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = async () => {
      try {
        const res = await fetch(url);
        if (res.ok || res.status < 500) return resolve();
      } catch {
        // not up yet
      }
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`Server did not respond within ${timeoutMs}ms`));
      }
      setTimeout(attempt, 300);
    };
    attempt();
  });
}

// ---------------------------------------------------------------------------
// Headless mode (screenshots + quick frame check)
// ---------------------------------------------------------------------------

async function screenshotPage(page, pagePath, viewport) {
  const slug = pagePath === "/" ? "home" : pagePath.replace(/\//g, "");
  const shots = [];

  const scrollHeight = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight
  );

  for (const step of SCREENSHOT_STEPS) {
    const y = Math.max(0, Math.round(scrollHeight * step));
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(250);
    const filename = `${slug}-${viewport.name}-${Math.round(step * 100)}pct.png`;
    const filepath = path.join("audit/screenshots", filename);
    await page.screenshot({ path: filepath });
    shots.push(filename);
  }

  return shots;
}

async function measureJankHeadless(page) {
  // Uses real wheel events (page.mouse.wheel), not window.scrollTo —
  // Lenis only intercepts wheel/touch input.
  await page.mouse.move(720, 450);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  await page.evaluate(() => {
    window.__frameLog = [];
    let last = performance.now();
    function tick() {
      const now = performance.now();
      window.__frameLog.push({ delta: now - last, scrollY: window.scrollY });
      last = now;
      window.__frameLoopId = requestAnimationFrame(tick);
    }
    window.__frameLoopId = requestAnimationFrame(tick);
  });

  const scrollHeight = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight
  );
  const tickMs = 16;
  const ticks = Math.max(1, Math.round(SCROLL_DURATION_MS / tickMs));
  const deltaPerTick = scrollHeight / ticks;

  for (let i = 0; i < ticks; i++) {
    await page.mouse.wheel(0, deltaPerTick);
    await page.waitForTimeout(tickMs);
  }

  await page.waitForTimeout(300);

  const frameLog = await page.evaluate(() => {
    cancelAnimationFrame(window.__frameLoopId);
    return window.__frameLog;
  });

  return frameLog
    .filter((f) => f.delta > JANK_THRESHOLD_MS)
    .map((f) => ({ deltaMs: Math.round(f.delta), scrollY: f.scrollY }));
}

async function runHeadless(report) {
  mkdirSync("audit/screenshots", { recursive: true });
  const browser = (activeBrowser = await launchBrowser());

  for (const pagePath of PAGES) {
    report.push(`## ${pagePath}`, ``);

    for (const viewport of VIEWPORTS) {
      const page = await browser.newPage({
        viewport: { width: viewport.width, height: viewport.height },
      });
      await page.goto(`${BASE_URL}${pagePath}`, { waitUntil: "networkidle" });

      const shots = await screenshotPage(page, pagePath, viewport);
      report.push(`**${viewport.name} (${viewport.width}px)** screenshots: ${shots.join(", ")}`);

      const jankFrames = await measureJankHeadless(page);
      if (jankFrames.length === 0) {
        report.push(`- No frames over ${JANK_THRESHOLD_MS}ms during a ${SCROLL_DURATION_MS}ms scroll (headless — not a perf measurement; see audit:real).`);
      } else {
        report.push(`- ${jankFrames.length} frame(s) over ${JANK_THRESHOLD_MS}ms:`);
        for (const f of jankFrames) report.push(`  - ${f.deltaMs}ms at scrollY=${f.scrollY}`);
      }
      report.push(``);
      await page.close();
    }
  }
}

// ---------------------------------------------------------------------------
// Real mode (headed, GPU, video playing, steady scroll, rAF frame timing)
// ---------------------------------------------------------------------------

async function gpuInfo(page) {
  return page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) return "no WebGL context";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
}

async function waitForVideoPlaying(page, timeoutMs = 12000) {
  const hasVideo = await page.evaluate(() => !!document.querySelector("video"));
  if (!hasVideo) return { present: false };
  try {
    await page.waitForFunction(
      () => {
        const v = document.querySelector("video");
        return v && !v.paused && v.readyState >= 3 && v.currentTime > 0.2;
      },
      null,
      { timeout: timeoutMs }
    );
  } catch {
    // fall through — reported as not playing
  }
  return page.evaluate(() => {
    const v = document.querySelector("video");
    return {
      present: true,
      playing: !v.paused && v.readyState >= 3,
      currentTime: v.currentTime,
      src: v.currentSrc.split("/").pop(),
    };
  });
}

// Top of each top-level block in document coordinates, so frames can be
// attributed to the chapter that was on screen when they were slow.
async function sectionMap(page) {
  return page.evaluate(() => {
    const blocks = [...document.querySelectorAll("main > *, body > div > footer, footer")];
    const seen = new Set();
    return blocks
      .filter((el) => (seen.has(el) ? false : (seen.add(el), true)))
      .map((el) => {
        const target = el.matches("section, footer") ? el : el.querySelector("section") ?? el;
        const label =
          target.getAttribute("data-chapter") ||
          target.id ||
          target.tagName.toLowerCase();
        return { label, top: el.getBoundingClientRect().top + window.scrollY };
      })
      .sort((a, b) => a.top - b.top);
  });
}

function sectionAt(sections, y) {
  let label = sections[0]?.label ?? "?";
  for (const s of sections) if (s.top <= y) label = s.label;
  return label;
}

async function startFrameLog(page) {
  await page.evaluate(() => {
    window.__frameLog = [];
    window.__loaf = [];
    try {
      window.__loafObserver = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__loaf.push({
            start: e.startTime,
            duration: e.duration,
            blocking: e.blockingDuration,
            renderStart: e.renderStart,
            styleAndLayoutStart: e.styleAndLayoutStart,
            scripts: (e.scripts || []).map((s) => ({
              invoker: s.invoker,
              source: (s.sourceURL || "").split("/").pop(),
              fn: s.sourceFunctionName,
              duration: s.duration,
            })),
          });
        }
      });
      window.__loafObserver.observe({ type: "long-animation-frame", buffered: false });
    } catch {
      // LoAF not supported — frame times still recorded
    }
    let last = performance.now();
    function tick(now) {
      window.__frameLog.push({ t: now, delta: now - last, scrollY: window.scrollY });
      last = now;
      window.__frameLoopId = requestAnimationFrame(tick);
    }
    window.__frameLoopId = requestAnimationFrame((now) => {
      last = now;
      window.__frameLoopId = requestAnimationFrame(tick);
    });
  });
}

async function stopFrameLog(page) {
  return page.evaluate(() => {
    cancelAnimationFrame(window.__frameLoopId);
    window.__loafObserver?.disconnect();
    return { frames: window.__frameLog, loaf: window.__loaf };
  });
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))];
}

function summarize(frames, sections, viewportHeight) {
  const deltas = frames.map((f) => f.delta).sort((a, b) => a - b);
  const median = percentile(deltas, 0.5);
  // A frame "dropped" if it took noticeably longer than one refresh
  // interval (the median is the display's refresh interval on an idle
  // frame loop; 1.5x tolerates timer noise).
  const droppedThreshold = median * 1.5;
  const dropped = frames.filter((f) => f.delta > droppedThreshold);
  const long = frames.filter((f) => f.delta > JANK_THRESHOLD_MS);

  const bySection = {};
  for (const f of dropped) {
    const label = sectionAt(sections, f.scrollY + viewportHeight / 2);
    bySection[label] ??= { dropped: 0, worst: 0 };
    bySection[label].dropped += 1;
    bySection[label].worst = Math.max(bySection[label].worst, f.delta);
  }

  return {
    count: frames.length,
    median,
    p95: percentile(deltas, 0.95),
    p99: percentile(deltas, 0.99),
    max: deltas[deltas.length - 1] ?? 0,
    droppedThreshold,
    dropped: dropped.length,
    droppedPct: frames.length ? (dropped.length / frames.length) * 100 : 0,
    long: long.map((f) => ({
      deltaMs: Math.round(f.delta),
      scrollY: Math.round(f.scrollY),
      section: sectionAt(sections, f.scrollY + viewportHeight / 2),
    })),
    bySection,
  };
}

function summarizeLoaf(loaf) {
  const byScript = {};
  for (const entry of loaf) {
    for (const s of entry.scripts) {
      const key = `${s.invoker || "?"}${s.source ? ` (${s.source})` : ""}`;
      byScript[key] ??= { count: 0, total: 0 };
      byScript[key].count += 1;
      byScript[key].total += s.duration;
    }
  }
  const styleLayout = loaf.reduce(
    (sum, e) => sum + (e.styleAndLayoutStart ? e.start + e.duration - e.styleAndLayoutStart : 0),
    0
  );
  return {
    entries: loaf.length,
    styleLayoutMs: styleLayout,
    top: Object.entries(byScript)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5),
  };
}

const fmt = (n) => n.toFixed(1);

async function realPass(page, cdp, viewport, sections, direction = "down") {
  const scrollable = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight
  );
  const video0 = await page.evaluate(() => document.querySelector("video")?.currentTime ?? null);

  const metrics0 = await mainThreadMetrics(cdp);
  await startFrameLog(page);
  await cdp.send("Input.synthesizeScrollGesture", {
    x: Math.round(viewport.width / 2),
    y: Math.round(viewport.height / 2),
    yDistance: direction === "down" ? -scrollable : scrollable,
    speed: REAL_SCROLL_SPEED[viewport.name],
    gestureSourceType: viewport.name === "mobile" ? "touch" : "mouse",
    preventFling: true,
  });
  // Let Lenis's smoothing settle (scrollY stops changing) so trailing
  // frames are included and the next pass starts from rest.
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        const y = window.scrollY;
        setTimeout(() => resolve(window.scrollY === y), 400);
      }),
    null,
    { timeout: 8000, polling: 100 }
  ).catch(() => {});
  const { frames, loaf } = await stopFrameLog(page);
  const metrics1 = await mainThreadMetrics(cdp);
  const video1 = await page.evaluate(() => document.querySelector("video")?.currentTime ?? null);
  const reachedY = await page.evaluate(() => Math.round(window.scrollY));

  return {
    scrollable,
    reachedY,
    videoAdvanced: video0 === null ? null : video1 !== video0,
    stats: summarize(frames, sections, viewport.height),
    loaf: summarizeLoaf(loaf),
    work: Object.fromEntries(
      Object.keys(metrics1).map((k) => [k, metrics1[k] - metrics0[k]])
    ),
  };
}

// Main-thread cost counters from Chromium itself — far more sensitive than
// frame intervals when the page is already hitting every frame (a fix
// that halves per-frame style work won't move a 16.7ms median).
async function mainThreadMetrics(cdp) {
  const { metrics } = await cdp.send("Performance.getMetrics");
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return {
    taskMs: m.TaskDuration * 1000,
    scriptMs: m.ScriptDuration * 1000,
    styleMs: m.RecalcStyleDuration * 1000,
    styleCount: m.RecalcStyleCount,
    layoutMs: m.LayoutDuration * 1000,
    layoutCount: m.LayoutCount,
  };
}

function reportPass(report, name, pass) {
  const s = pass.stats;
  report.push(
    `| ${name} | ${s.count} | ${fmt(s.median)} | ${fmt(s.p95)} | ${fmt(s.p99)} | ${fmt(s.max)} | ${s.dropped} (${fmt(s.droppedPct)}%) | ${s.long.length} | ` +
      `${Math.round(pass.work.taskMs)} | ${Math.round(pass.work.scriptMs)} | ${Math.round(pass.work.styleMs)} / ${pass.work.styleCount} | ${Math.round(pass.work.layoutMs)} / ${pass.work.layoutCount} |`
  );
}

function reportPassDetail(report, name, pass) {
  const s = pass.stats;
  if (pass.scrollable <= 0) {
    report.push(`**${name}** — page doesn't scroll at this viewport (fits in one screen); frame times are idle frames.`, ``);
    return;
  }
  report.push(`**${name}** — scrolled to ${pass.reachedY}/${pass.scrollable}px` +
    (pass.videoAdvanced === null ? "" : `, hero video ${pass.videoAdvanced ? "kept playing" : "did NOT advance"} during the pass`) + `.`);
  const sectionRows = Object.entries(s.bySection).sort((a, b) => b[1].dropped - a[1].dropped);
  if (sectionRows.length) {
    report.push(`- Dropped frames by section on screen: ` +
      sectionRows.map(([label, v]) => `${label} ${v.dropped} (worst ${Math.round(v.worst)}ms)`).join(", "));
  } else {
    report.push(`- No dropped frames.`);
  }
  if (s.long.length) {
    report.push(`- Frames over ${JANK_THRESHOLD_MS}ms: ` +
      s.long.map((f) => `${f.deltaMs}ms @ y=${f.scrollY} (${f.section})`).join("; "));
  }
  if (pass.loaf.entries) {
    report.push(`- Long animation frames (>50ms, LoAF API): ${pass.loaf.entries}; ` +
      `~${Math.round(pass.loaf.styleLayoutMs)}ms of them in style/layout. Top script time: ` +
      (pass.loaf.top.length
        ? pass.loaf.top.map(([k, v]) => `${k} ${Math.round(v.total)}ms/${v.count}x`).join("; ")
        : "none attributed"));
  }
  report.push(``);
}

async function runReal(report) {
  const browser = (activeBrowser = await launchBrowser());
  const power = powerState();
  const idleMedian = await measureIdleRefresh(browser);
  const capped = idleMedian > 25;

  report.push(
    `Mode: **real** — ${HEADED ? "headed" : "headless (new headless mode)"} Chromium ${browser.version()}, ` +
      `autoplay allowed, ` +
      `steady synthesized scroll (desktop: mouse wheel @ ${REAL_SCROLL_SPEED.desktop}px/s; ` +
      `mobile: touch @ ${REAL_SCROLL_SPEED.mobile}px/s with ${MOBILE_CPU_THROTTLE}x CPU throttling). ` +
      `Host: ${os.cpus()[0]?.model ?? "?"}, ${os.platform()} ${os.release()}.`,
    ``,
    `Columns: frame intervals measured with requestAnimationFrame during the scroll. ` +
      `"Dropped" = frames longer than 1.5x the median (the display refresh interval). ` +
      `Cold = first scroll after load; warm = scrolling back up the same page. ` +
      `The last four columns are Chromium's own main-thread counters (CDP Performance.getMetrics) ` +
      `accumulated during the pass — the sensitive signal when frame intervals are already flat.`,
    ``,
    `Machine state: ` +
      (power
        ? `${power.onBattery ? "on battery" : "on AC power"}, Low Power Mode ${power.lowPowerMode ? "**ON**" : "off"}. `
        : "") +
      `Idle frame interval before scrolling: ${fmt(idleMedian)}ms (~${Math.round(1000 / idleMedian)}fps).`,
    ``
  );
  if (capped) {
    report.push(
      `> **Warning — frame rate is capped at ~${Math.round(1000 / idleMedian)}fps on this run.** ` +
        `An idle page should tick at 60fps or faster; this one doesn't even before scrolling starts. ` +
        (power?.lowPowerMode
          ? `macOS Low Power Mode is on, which caps frame delivery system-wide (no Chromium flag lifts it). `
          : `Something on the host is throttling frame delivery. `) +
        `Every frame below is quantized to that interval, so small hitches are hidden and ` +
        `"dropped" counts are understated. Re-run on AC power with Low Power Mode off before trusting these numbers.`,
      ``
    );
  }
  report.push(...HEADLESS_CAVEATS, ``);

  for (const pagePath of PAGES) {
    report.push(`## ${pagePath}`, ``);

    for (const viewport of VIEWPORTS) {
      try {
        await realViewport(browser, report, pagePath, viewport);
      } catch (err) {
        report.push(`### ${viewport.name} (${viewport.width}px)`, ``, `**Run failed:** ${String(err.message).split("\n")[0]}`, ``);
        console.log(`[real] ${pagePath} @ ${viewport.name}: FAILED — ${err.message.split("\n")[0]}`);
      }
    }
  }
}

async function measureIdleRefresh(browser) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(
      () =>
        new Promise((resolve) => {
          const deltas = [];
          let last = null;
          const tick = (now) => {
            if (last !== null) deltas.push(now - last);
            last = now;
            if (deltas.length < 90) requestAnimationFrame(tick);
            else resolve(deltas.sort((a, b) => a - b)[45]);
          };
          requestAnimationFrame(tick);
        })
    );
  } finally {
    await page.close();
  }
}

const HEADLESS_CAVEATS = [
  `### What this measurement can and cannot tell us`,
  ``,
  `**Can:** main-thread frame cost while the page actually scrolls — script, style, layout and paint ` +
    `work done per frame by GSAP/ScrollTrigger/Lenis and React, measured by requestAnimationFrame ` +
    `intervals, with Long Animation Frame entries naming the scripts behind slow frames. It runs on the ` +
    `real GPU (the renderer string below should say Metal, not SwiftShader), with the hero video ` +
    `genuinely decoding and playing, and with a constant-speed scroll gesture that goes through ` +
    `Chromium's real input pipeline and Lenis. So regressions in our own animation code (per-frame ` +
    `repaints, layout thrash, React re-renders during scroll, expensive pins) show up here, and ` +
    `before/after comparisons of the same page on the same machine state are meaningful.`,
  ``,
  `**Cannot:** it is not what a visitor sees on screen. Headless has no real display, so frames are ` +
    `paced by Chromium's internal timer rather than the monitor's vsync (no 120Hz ProMotion, no ` +
    `display-link hitches), and nothing is presented to a window server. Compositor-thread and GPU ` +
    `presentation stalls (e.g. a video frame or large blurred layer missing its present deadline) are ` +
    `largely invisible to requestAnimationFrame. CPU throttling approximates a slower phone's main ` +
    `thread but not its GPU, thermals or Safari's engine — iOS Safari is untested. And host power state ` +
    `leaks in: macOS Low Power Mode caps even headless frame delivery at 30fps. Treat a clean result ` +
    `here as "our code isn't the bottleneck", not "it's smooth on every device"; confirming the latter ` +
    `still needs a real-device check (Chrome DevTools Performance panel on a phone, or Safari Web Inspector).`,
];

async function realViewport(browser, report, pagePath, viewport) {
  const mobile = viewport.name === "mobile";
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : {}),
  });
  try {
    await measureViewport(context, report, pagePath, viewport, mobile);
  } finally {
    await context.close();
  }
}

async function measureViewport(context, report, pagePath, viewport, mobile) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable", { timeDomain: "timeTicks" });

  await page.goto(`${BASE_URL}${pagePath}`, { waitUntil: "networkidle" });
  // Loader overlay + intro reveal.
  await page.waitForTimeout(2500);
  const video = await waitForVideoPlaying(page);
  const gpu = await gpuInfo(page);
  await waitForFonts(page);
  const sections = await sectionMap(page);

  if (mobile) await cdp.send("Emulation.setCPUThrottlingRate", { rate: MOBILE_CPU_THROTTLE });

  const cold = await realPass(page, cdp, viewport, sections, "down");
  const warm = await realPass(page, cdp, viewport, sections, "up");

  if (mobile) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  report.push(
    `### ${viewport.name} (${viewport.width}px)${mobile ? ` — touch, ${MOBILE_CPU_THROTTLE}x CPU throttle` : ""}`,
    ``,
    `GPU renderer: \`${gpu}\`. Hero video: ` +
      (!video.present
        ? "none on this page."
        : video.playing
          ? `playing (\`${video.src}\`, t=${fmt(video.currentTime)}s at start).`
          : `**NOT playing** (t=${fmt(video.currentTime ?? 0)}s) — results don't include video decode load.`),
    ``,
    `| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >${JANK_THRESHOLD_MS}ms | Main-thread task ms | Script ms | Style ms / count | Layout ms / count |`,
    `|---|---|---|---|---|---|---|---|---|---|---|---|`
  );
  reportPass(report, "cold (down)", cold);
  reportPass(report, "warm (up)", warm);
  report.push(``);
  reportPassDetail(report, "cold (down)", cold);
  reportPassDetail(report, "warm (up)", warm);

  const w = (p) => `task=${Math.round(p.work.taskMs)} style=${Math.round(p.work.styleMs)}/${p.work.styleCount} layout=${Math.round(p.work.layoutMs)}/${p.work.layoutCount}`;
  console.log(
    `[real] ${pagePath} @ ${viewport.name}: median=${fmt(cold.stats.median)} ` +
      `cold dropped=${cold.stats.dropped} max=${fmt(cold.stats.max)} ${w(cold)} | ` +
      `warm dropped=${warm.stats.dropped} max=${fmt(warm.stats.max)} ${w(warm)}`
  );
}

async function waitForFonts(page) {
  await page.evaluate(() => document.fonts?.ready.then(() => true));
}

// ---------------------------------------------------------------------------

async function run() {
  mkdirSync(path.dirname(OUT_PATH), { recursive: true });

  if (!SKIP_BUILD) {
    console.log("Building...");
    execSync("npm run build", { stdio: "inherit" });
  }

  console.log(`Starting server on port ${PORT}...`);
  const nextBin = path.join(process.cwd(), "node_modules/next/dist/bin/next");
  activeServer = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], {
    stdio: "inherit",
  });

  const report = [];
  report.push(`# Audit report`, ``, `Generated: ${new Date().toISOString()}`, ``);

  try {
    await waitForServer(BASE_URL);
    if (REAL) await runReal(report);
    else await runHeadless(report);
  } finally {
    await cleanup();
    writeFileSync(OUT_PATH, report.join("\n"));
    console.log(`\nReport written to ${OUT_PATH}`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
