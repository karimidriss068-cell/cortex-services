import { gsap } from "@/lib/gsap";
import SampleBadge from "./home/SampleBadge";

// PLACEHOLDER dollar amounts for the visual drift effect only — not real data.
const AMOUNTS = [
  "$4,280",
  "$11,950",
  "$2,430",
  "$18,400",
  "$6,700",
  "$9,150",
  "$3,860",
  "$14,200",
];

function Chips({ recovered }: { recovered: boolean }) {
  const items = [...AMOUNTS, ...AMOUNTS];
  return (
    <>
      {items.map((amount, i) => (
        <span
          key={i}
          className={`whitespace-nowrap rounded-full border px-4 py-1.5 font-mono text-xs sm:px-5 sm:py-2 sm:text-sm ${
            recovered ? "border-gold/35 bg-background text-gold" : "border-border bg-background text-[#b77f9c]"
          }`}
        >
          {amount}{" "}
          {/* fixed width so overdue/recovered chips are identical sizes and the
              stacked layers stay aligned through the crossfade */}
          <span className="ml-1 inline-block w-[9ch] text-left text-[10px] uppercase sm:text-xs">
            {recovered ? "recovered" : "overdue"}
          </span>
        </span>
      ))}
    </>
  );
}

// Each row renders the "overdue" chips with an identical "recovered" copy
// stacked exactly on top. The overdue→recovered flip is then a crossfade of
// that one layer's opacity (compositor-only), instead of re-coloring every
// chip on every scroll tick (style recalc + repaint of the whole band).
// The recovered layer is visible in markup — that's the reduced-motion
// (finished) state; the money-flow chapter rewinds it and drives the flip.
function MarqueeRow({ reverse = false }: { reverse?: boolean }) {
  return (
    <div className="flex overflow-hidden">
      <div data-marquee={reverse ? "reverse" : "forward"} className="relative flex shrink-0">
        <div className="flex shrink-0 gap-4 pr-4 sm:gap-6 sm:pr-6">
          <Chips recovered={false} />
        </div>
        <div
          data-recovered-layer
          aria-hidden="true"
          className="absolute inset-0 flex shrink-0 gap-4 pr-4 will-change-[opacity] sm:gap-6 sm:pr-6"
        >
          <Chips recovered />
        </div>
      </div>
    </div>
  );
}

/** Paused, infinitely-looping marquee tweens for every MoneyWall row under `root`. */
export function createMoneyWallMarquees(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>("[data-marquee]"), (row) =>
    row.dataset.marquee === "reverse"
      ? gsap.fromTo(row, { xPercent: -50 }, { xPercent: 0, duration: 56, ease: "none", repeat: -1, paused: true })
      : gsap.to(row, { xPercent: -50, duration: 46, ease: "none", repeat: -1, paused: true })
  );
}

export default function MoneyWall() {
  return (
    <div className="relative overflow-hidden border-y border-border/60 bg-surface/30 py-4 sm:py-6">
      {/* The chips are illustrative amounts, so the band itself is labeled. */}
      <SampleBadge className="absolute right-3 top-1.5 z-10 bg-background/80 sm:right-6" />
      <div className="flex flex-col gap-3 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] sm:gap-4">
        <MarqueeRow />
        <MarqueeRow reverse />
      </div>
    </div>
  );
}
