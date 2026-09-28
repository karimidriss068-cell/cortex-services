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
 */

import { config, higgsfield } from "@higgsfield/client/v2";
import type { V2Response } from "@higgsfield/client/v2";

const MODEL = "bytedance/seedance-2.5/text-to-video";

async function main() {
  if (!process.env.HF_CREDENTIALS) {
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
  config({ credentials: process.env.HF_CREDENTIALS });

  console.log(`Submitting ${MODEL} request...`);

  let result: V2Response;
  try {
    result = await higgsfield.subscribe(MODEL, {
      input: {
        prompt: "A cinematic scene at sunset",
        duration: 5,
        resolution: "720p",
        aspect_ratio: "16:9",
      },
      withPolling: true,
    });
  } catch (err) {
    console.error("Request failed before completion:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
    return;
  }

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
    case "queued":
    case "in_progress":
      // subscribe() with withPolling should not return here, but handle
      // it defensively rather than claiming success.
      console.error(
        `Request did not finish (status: ${result.status}). Check status manually at: ${result.status_url}`
      );
      process.exitCode = 1;
      return;
    default:
      console.error("Unrecognized status. Raw response:", JSON.stringify(result, null, 2));
      process.exitCode = 1;
      return;
  }
}

main();
