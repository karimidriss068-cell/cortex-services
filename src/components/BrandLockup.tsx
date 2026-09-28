import LogoMark from "./LogoMark";

export default function BrandLockup({ className }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-5 ${className ?? ""}`}>
      <LogoMark size={56} className="drop-shadow-[0_0_28px_rgba(155,108,240,0.45)]" />
      <div className="flex flex-col items-center gap-3">
        <span className="bg-gradient-to-r from-foreground to-accent bg-clip-text font-serif text-2xl font-semibold text-transparent">
          Kortex
        </span>
        <div className="flex flex-col items-center gap-2">
          <span className="h-px w-9 bg-gradient-to-r from-accent to-accent-secondary" />
          <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-muted">
            AI Invoice Recovery
          </span>
        </div>
      </div>
    </div>
  );
}
