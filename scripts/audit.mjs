// Builds and serves the production site, screenshots every known page at
// desktop (1440px) and mobile (390px) widths at several scroll positions,
// then scrolls each page steadily while recording frame times and reports
// any frame over JANK_THRESHOLD_MS.
//
// Usage: npm run audit [-- --out=audit/some-report.md]
import { chromium } from "playwright";
import { spawn, execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const PORT = 4790;
const BASE_URL = `http://localhost:${PORT}`;
const JANK_THRESHOLD_MS = 50;
const SCROLL_DURATION_MS = 4000;
const SCREENSHOT_STEPS = [0, 0.33, 0.66, 1];

// Extend as new pages are added during the redesign.
const PAGES = ["/", "/book"];

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const outArg = process.argv.find((a) => a.startsWith("--out="));
const OUT_PATH = outArg ? outArg.slice("--out=".length) : "audit/report.md";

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

async function measureJank(page) {
  // Uses real wheel events (page.mouse.wheel), not window.scrollTo —
  // Lenis only intercepts wheel/touch input, so a scrollTo-driven test
  // skips the exact code path (Lenis's rAF-interpolated scroll feeding
  // ScrollTrigger) where reported stutter actually happens.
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

async function run() {
  mkdirSync("audit/screenshots", { recursive: true });

  console.log("Building...");
  execSync("npm run build", { stdio: "inherit" });

  console.log(`Starting server on port ${PORT}...`);
  const nextBin = path.join(process.cwd(), "node_modules/next/dist/bin/next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], {
    stdio: "inherit",
  });

  const report = [];
  report.push(`# Audit report`);
  report.push(``);
  report.push(`Generated: ${new Date().toISOString()}`);
  report.push(``);

  try {
    await waitForServer(BASE_URL);

    const browser = await chromium.launch();

    for (const pagePath of PAGES) {
      report.push(`## ${pagePath}`);
      report.push(``);

      for (const viewport of VIEWPORTS) {
        const page = await browser.newPage({
          viewport: { width: viewport.width, height: viewport.height },
        });
        await page.goto(`${BASE_URL}${pagePath}`, { waitUntil: "networkidle" });

        const shots = await screenshotPage(page, pagePath, viewport);
        report.push(`**${viewport.name} (${viewport.width}px)** screenshots: ${shots.join(", ")}`);

        const jankFrames = await measureJank(page);
        if (jankFrames.length === 0) {
          report.push(`- No frames over ${JANK_THRESHOLD_MS}ms during a ${SCROLL_DURATION_MS}ms scroll.`);
        } else {
          report.push(`- ${jankFrames.length} frame(s) over ${JANK_THRESHOLD_MS}ms:`);
          for (const f of jankFrames) {
            report.push(`  - ${f.deltaMs}ms at scrollY=${f.scrollY}`);
          }
          console.log(`[JANK] ${pagePath} @ ${viewport.name}: ${jankFrames.length} frame(s) over ${JANK_THRESHOLD_MS}ms`);
          for (const f of jankFrames) {
            console.log(`  ${f.deltaMs}ms at scrollY=${f.scrollY}`);
          }
        }
        report.push(``);

        await page.close();
      }
    }

    await browser.close();
  } finally {
    server.kill();
  }

  writeFileSync(OUT_PATH, report.join("\n"));
  console.log(`\nReport written to ${OUT_PATH}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
