// Confirms the "every demo number is labeled SAMPLE" rule from
// docs/REDESIGN_BRIEF.md. Headless. For every text node in <main> on each
// page that contains a dollar amount, percentage, multiplier, hours, days,
// invoice or patient count, walks up 6 ancestors looking for "sample",
// "placeholder" or "illustrat" in their text; prints any figure with no
// label nearby. The industries page is checked on both tabs. Lenient by
// design (a label anywhere in a nearby container counts), so it finds
// forgotten bands, not badly-placed badges. Needs a production build
// (`npm run build`) first. Usage: npm run check:samples
import { chromium } from "playwright";
import { spawn } from "node:child_process";
const ROOT = process.cwd();
const PORT = 4791;
const server = spawn(process.execPath, [`${ROOT}/node_modules/next/dist/bin/next`, "start", "-p", String(PORT)], { cwd: ROOT, stdio: "ignore" });
let browser;
try {
  for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${PORT}`); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  browser = await chromium.launch({ channel: "chromium", headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  for (const path of ["/", "/how-it-works", "/industries", "/book"]) {
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${PORT}${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const runOnce = async (label) => {
      const res = await page.evaluate(() => {
        const re = /(\$\s?[\d,]+|\b\d+(\.\d+)?\s?(%|x\b|hrs|days?|invoices?|patients?))/i;
        const out = [];
        const walker = document.createTreeWalker(document.querySelector("main") || document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          const t = n.textContent.trim();
          if (!t || !re.test(t)) continue;
          const el = n.parentElement;
          if (el.closest("script,style,noscript,[aria-hidden='true']")) continue;
          // climb up to 5 ancestors looking for "sample" in their text
          let a = el, found = false;
          for (let i = 0; i < 6 && a; i++, a = a.parentElement) {
            if (/sample|placeholder|illustrat/i.test(a.textContent || "")) { found = true; break; }
            if (a.tagName === "MAIN") break;
          }
          if (!found) out.push(t.slice(0, 90));
        }
        return out;
      });
      return res;
    };
    let unl = await runOnce("");
    if (path === "/industries") {
      await page.locator('button[aria-pressed="false"]').first().click();
      await page.waitForTimeout(1200);
      unl = [...new Set([...unl, ...(await runOnce(""))])];
    }
    console.log(`\n${path}: ${unl.length} un-labeled figure(s)`);
    unl.slice(0, 15).forEach((u) => console.log("   -", u));
    await page.close();
  }
} finally { await browser?.close(); server.kill(); }
