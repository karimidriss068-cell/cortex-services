// The brief requires every demo number on the site to be clearly labeled
// SAMPLE — use this badge on any card/figure that shows illustrative data.
export default function SampleBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted ${className}`}
    >
      Sample
    </span>
  );
}
