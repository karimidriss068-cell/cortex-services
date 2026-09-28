import LogoMark from "./LogoMark";

export default function Logo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <LogoMark size={34} className="drop-shadow-[0_0_18px_rgba(155,108,240,0.45)]" />
      <span className="font-serif text-lg tracking-wide text-foreground">
        Kortex <span className="text-accent">Recover</span>
      </span>
    </span>
  );
}
