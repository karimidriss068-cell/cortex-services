/**
 * Minimal example: generate a video with Higgsfield's Seedance 2.5
 * text-to-video model via the official @higgsfield/client SDK.
 *
 * Credentials:
 *   Reads HF_CREDENTIALS ("key-id:key-secret") from the process
 *   environment. This script never reads, prints, or logs that value.
 *   Run it with an env loader that injects the var at runtime, e.g.:
 *
 *     node --env-file=.env.local --import tsx scripts/higgsfield-seedance-example.ts
 *
 *   (also wired up as `npm run seedance:example`)
 *
 * This makes a real, billable generation request against the
 * Higgsfield API. It is not run automatically by any build step.
 *
 * Unlike subscribe()'s built-in polling (5 min default, silent until
 * it resolves or throws), this script prints the request_id and
 * status_url right after submission and logs status on every poll, so
 * a slow-but-healthy job is never indistinguishable from a stuck one,
 * and if it does time out you still have the ID to check manually.
 */

import { config, higgsfield } from "@higgsfield/client/v2";
import type { V2Response } from "@higgsfield/client/v2";

const MODEL = "bytedance/seedance-2.5/text-to-video";
const API_BASE = "https://api.higgsfield.ai";
const POLL_INTERVAL_MS = 5_000;
const MAX_POLL_MS = 15 * 60_000; // 15 minutes — Seedance can be slower than the SDK's 5-min default

async function pollStatus(statusUrl: string, credentials: string): Promise<V2Response> {
  const url = statusUrl.startsWith("http") ? statusUrl : `${API_BASE}${statusUrl}`;
  const start = Date.now();
  let lastLoggedStatus = "";

  while (true) {
    const elapsedMs = Date.now() - start;
    if (elapsedMs > MAX_POLL_MS) {
      throw new Error(
        `Gave up after ${Math.round(elapsedMs / 1000)}s of polling. The job may still be running server-side — ` +
          `check it manually with: curl -H "Authorization: Key $HF_CREDENTIALS" "${url}"`
      );
    }

    const res = await fetch(url, {
      headers: { Authorization: `Key ${credentials}` },
    });
    if (!res.ok) {
      throw new Error(`Status check failed: HTTP ${res.status} ${res.statusText}`);
    }
    const data = (await res.json()) as V2Response;

    if (data.status !== lastLoggedStatus) {
      console.log(`  [${Math.round(elapsedMs / 1000)}s] status: ${data.status}`);
      lastLoggedStatus = data.status;
    }

    if (data.status === "completed" || data.status === "failed" || data.status === "nsfw") {
      return data;
    }

    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

async function main() {
  const credentials = process.env.HF_CREDENTIALS;
  if (!credentials) {
    console.error(
      "HF_CREDENTIALS is not set. Add it to .env.local as " +
        "HF_CREDENTIALS=key-id:key-secret (that file is git-ignored) " +
        "and re-run with: node --env-file=.env.local --import tsx scripts/higgsfield-seedance-example.ts"
    );
    process.exitCode = 1;
    return;
  }

  // config() reads the credentials string but this script never
  // touches or logs it directly.
  config({ credentials });

  console.log(`Submitting ${MODEL} request...`);

  let initial: V2Response;
  try {
    // withPolling: false — we submit and get request_id/status_url back
    // immediately, then poll ourselves with full visibility below.
    initial = await higgsfield.subscribe(MODEL, {
      input: {
        prompt: "A cinematic scene at sunset",
        duration: 5,
        resolution: "720p",
        aspect_ratio: "16:9",
      },
      withPolling: false,
    });
  } catch (err) {
    console.error("Request failed before submission:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
    return;
  }

  console.log(`Submitted. request_id: ${initial.request_id}`);
  console.log(`Status URL: ${initial.status_url}`);
  console.log(`Cancel URL: ${initial.cancel_url}`);

  if (initial.status === "completed" || initial.status === "failed" || initial.status === "nsfw") {
    reportResult(initial);
    return;
  }

  let result: V2Response;
  try {
    result = await pollStatus(initial.status_url, credentials);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    console.error(`request_id was: ${initial.request_id} — check the Higgsfield dashboard for its outcome.`);
    process.exitCode = 1;
    return;
  }

  reportResult(result);
}

function reportResult(result: V2Response) {
  switch (result.status) {
    case "completed": {
      const url = result.video?.url;
      if (!url) {
        console.error(
          "Status is 'completed' but no video URL was returned. Raw response:",
          JSON.stringify(result, null, 2)
        );
        process.exitCode = 1;
        return;
      }
      console.log("Video generated successfully.");
      console.log("URL:", url);
      return;
    }
    case "nsfw":
      console.error("Request was blocked by content moderation (status: nsfw). No video was generated.");
      process.exitCode = 1;
      return;
    case "failed":
      console.error("Generation failed. Raw response:", JSON.stringify(result, null, 2));
      process.exitCode = 1;
      return;
    default:
      console.error("Unrecognized status. Raw response:", JSON.stringify(result, null, 2));
      process.exitCode = 1;
      return;
  }
}

main();
