/**
 * Generic Higgsfield job runner, following scripts/higgsfield-seedance-example.ts:
 * logs request_id + status URL immediately after submitting, polls with
 * visible status changes, never relies on silent default polling.
 *
 *   node --env-file=.env.local --import tsx scripts/higgsfield-generate.ts \
 *     --job scripts/higgsfield-jobs/hero-candidate-a.json --out public/videos/hero-candidate-a.mp4 [--go]
 *
 * Job file: { "model": "<api model id>", "input": { ... } }. WITHOUT --go this
 * only prints the exact payload and exits — a billable request is only made
 * with --go. HF_CREDENTIALS is read from the environment and never printed.
 * Any cost/price/credit-looking field in the final response is echoed so
 * spend can be logged in OVERNIGHT_REPORT.md.
 */
import { config, higgsfield } from "@higgsfield/client/v2";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const API_BASE = "https://api.higgsfield.ai";
const POLL_INTERVAL_MS = 5_000;
const MAX_POLL_MS = 15 * 60_000;
const DONE = new Set(["completed", "failed", "nsfw"]);

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

function findUrls(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string" && /^https?:\/\//.test(value)) out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => findUrls(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => findUrls(v, out));
  return out;
}

function findCostFields(value: unknown, prefix = "", out: string[] = []): string[] {
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (/cost|price|credit|usd|charge|billing/i.test(k)) out.push(`${p} = ${JSON.stringify(v)}`);
      findCostFields(v, p, out);
    }
  }
  return out;
}

async function poll(statusUrl: string, credentials: string) {
  const url = statusUrl.startsWith("http") ? statusUrl : `${API_BASE}${statusUrl}`;
  const start = Date.now();
  let last = "";
  let consecutiveErrors = 0;
  for (;;) {
    const elapsed = Date.now() - start;
    if (elapsed > MAX_POLL_MS) throw new Error(`Gave up after ${Math.round(elapsed / 1000)}s; job may still be running. Status URL: ${url}`);
    // A billable job keeps running server-side regardless of our poll loop,
    // so a transient network blip here must not blow away visibility into
    // an in-flight, already-paid-for request — retry a few times before
    // giving up (the error message still carries the status URL either way).
    let data: { status: string };
    try {
      const res = await fetch(url, { headers: { Authorization: `Key ${credentials}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      data = (await res.json()) as { status: string };
      consecutiveErrors = 0;
    } catch (err) {
      consecutiveErrors++;
      if (consecutiveErrors > 5) {
        throw new Error(
          `Status check failed ${consecutiveErrors}x in a row (${err instanceof Error ? err.message : err}). ` +
            `The job may still be running — check manually: ${url}`
        );
      }
      console.log(`  [${Math.round(elapsed / 1000)}s] status check failed (${err instanceof Error ? err.message : err}), retrying...`);
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      continue;
    }
    if (data.status !== last) {
      console.log(`  [${Math.round(elapsed / 1000)}s] status: ${data.status}`);
      last = data.status;
    }
    if (DONE.has(data.status)) return data;
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

async function main() {
  const jobPath = arg("job");
  const out = arg("out");
  if (!jobPath || !out) {
    console.error("Usage: --job <job.json> --out <output path> [--go]");
    process.exitCode = 1;
    return;
  }
  const job = JSON.parse(readFileSync(jobPath, "utf8")) as { model: string; input: Record<string, unknown> };
  console.log("Payload:\n" + JSON.stringify(job, null, 2));

  if (!process.argv.includes("--go")) {
    console.log("\nDry run (no --go): nothing submitted, nothing billed.");
    return;
  }
  const credentials = process.env.HF_CREDENTIALS;
  if (!credentials) {
    console.error("HF_CREDENTIALS is not set (run with --env-file=.env.local).");
    process.exitCode = 1;
    return;
  }
  config({ credentials });

  console.log(`\nSubmitting ${job.model} (BILLABLE)...`);
  const initial = (await higgsfield.subscribe(job.model, { input: job.input, withPolling: false })) as unknown as {
    status: string; request_id: string; status_url: string; cancel_url: string;
  };
  console.log(`Submitted. request_id: ${initial.request_id}`);
  console.log(`Status URL: ${initial.status_url}`);
  console.log(`Cancel URL: ${initial.cancel_url}`);

  const result = DONE.has(initial.status) ? initial : await poll(initial.status_url, credentials);
  if ((result as { status: string }).status !== "completed") {
    console.error(`Ended with status ${(result as { status: string }).status}. Raw response:\n${JSON.stringify(result, null, 2)}`);
    process.exitCode = 1;
    return;
  }

  const cost = findCostFields(result);
  console.log(cost.length ? `Cost-like fields in response:\n  ${cost.join("\n  ")}` : "No cost/price/credit field in the response (log the estimate instead).");
  console.log("Response keys:", Object.keys(result as object).join(", "));

  const urls = findUrls(result).filter((u) => !/status|cancel/.test(u));
  console.log("Output URLs:\n  " + urls.join("\n  "));
  const ext = path.extname(out).toLowerCase();
  const target = urls.find((u) => u.split("?")[0].toLowerCase().endsWith(ext)) ?? urls[0];
  if (!target) {
    console.error("No output URL found; raw response:\n" + JSON.stringify(result, null, 2));
    process.exitCode = 1;
    return;
  }
  const file = await fetch(target);
  if (!file.ok) throw new Error(`Download failed: HTTP ${file.status}`);
  const buf = Buffer.from(await file.arrayBuffer());
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, buf);
  console.log(`Saved ${out} (${(buf.length / 1024 / 1024).toFixed(2)} MB) from ${target.split("?")[0]}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
