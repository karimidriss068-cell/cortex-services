// Regenerates the hero loop videos + poster from public/videos/hero-background.mp4.
// Requires ffmpeg/ffprobe on PATH. Run with: npm run build:hero-loops
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const SRC = "public/videos/hero-background.mp4";
const FADE_SECONDS = 1;
const EDGE_FADE_SECONDS = 0.15;

if (!existsSync(SRC)) {
  console.error(`Missing ${SRC} — drop the source clip there first.`);
  process.exit(1);
}

function ffprobe(args) {
  return execFileSync("ffprobe", args, { encoding: "utf8" }).trim();
}

function ffmpeg(args) {
  execFileSync("ffmpeg", ["-y", ...args], { stdio: "inherit" });
}

const rawFps = ffprobe(["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", SRC]);
const [fpsNum, fpsDen] = rawFps.split("/").map(Number);
const fps = fpsNum / (fpsDen || 1);
const durationSeconds = parseFloat(ffprobe(["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", SRC]));
const totalFrames = Math.round(durationSeconds * fps);
const fadeFrames = Math.round(FADE_SECONDS * fps);

const midStart = fadeFrames;
const midEnd = totalFrames - fadeFrames;

console.log(`Source: ${durationSeconds.toFixed(3)}s @ ${fps}fps (${totalFrames} frames)`);

// 1. Crossfade loop: blend the last `fade` seconds into the first `fade`
// seconds so the seam is invisible when it repeats.
const crossfadeDuration = (midEnd - midStart) / fps + FADE_SECONDS;
ffmpeg([
  "-i", SRC,
  "-filter_complex",
  `[0:v]trim=start_frame=${midStart}:end_frame=${midEnd},setpts=PTS-STARTPTS[mid];` +
    `[0:v]trim=start_frame=${midEnd}:end_frame=${totalFrames},setpts=PTS-STARTPTS[tail];` +
    `[0:v]trim=start_frame=0:end_frame=${fadeFrames},setpts=PTS-STARTPTS[head];` +
    `[tail][head]xfade=transition=fade:duration=${FADE_SECONDS}:offset=0[trans];` +
    `[mid][trans]concat=n=2:v=1:a=0,fade=t=in:st=0:d=${EDGE_FADE_SECONDS},fade=t=out:st=${crossfadeDuration - EDGE_FADE_SECONDS}:d=${EDGE_FADE_SECONDS}[outv]`,
  "-map", "[outv]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "24",
  "-pix_fmt", "yuv420p", "-movflags", "+faststart",
  "public/videos/hero-loop-crossfade.mp4",
]);

// 2. Boomerang loop: forward, then reverse (dropping the duplicated frame
// at the turnaround).
const boomerangDuration = (totalFrames + (totalFrames - 1)) / fps;
ffmpeg([
  "-i", SRC,
  "-filter_complex",
  `[0:v]split[fwd][rev0];` +
    `[rev0]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[rev];` +
    `[fwd][rev]concat=n=2:v=1:a=0,fade=t=in:st=0:d=${EDGE_FADE_SECONDS},fade=t=out:st=${boomerangDuration - EDGE_FADE_SECONDS}:d=${EDGE_FADE_SECONDS}[outv]`,
  "-map", "[outv]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "27",
  "-pix_fmt", "yuv420p", "-movflags", "+faststart",
  "public/videos/hero-loop-boomerang.mp4",
]);

// 3. WebM (VP9) versions of both, for browsers that prefer it.
ffmpeg(["-i", "public/videos/hero-loop-crossfade.mp4", "-an", "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-pix_fmt", "yuv420p", "-row-mt", "1", "public/videos/hero-loop-crossfade.webm"]);
ffmpeg(["-i", "public/videos/hero-loop-boomerang.mp4", "-an", "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-pix_fmt", "yuv420p", "-row-mt", "1", "public/videos/hero-loop-boomerang.webm"]);

// 4. Poster frame, from an early moment in the source clip.
ffmpeg(["-ss", "0.5", "-i", SRC, "-frames:v", "1", "-q:v", "3", "public/videos/hero-poster.jpg"]);

console.log("Done. Regenerated hero-loop-{crossfade,boomerang}.{mp4,webm} and hero-poster.jpg.");
