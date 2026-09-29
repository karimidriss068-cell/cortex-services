import type { ReactNode } from "react";

export type Stage = {
  id: string;
  index: string;
  title: string;
  description: string;
  icon: StageIconName;
};

export type StageIconName =
  | "connect"
  | "monitor"
  | "email"
  | "call"
  | "sms"
  | "payment"
  | "reporting";

// Thin line-art glyphs, one per stage, so the seven stages read as
// distinct steps rather than one block repeated with different copy.
function StageIcon({ name, className }: { name: StageIconName; className?: string }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (name) {
    case "connect":
      return (
        <svg {...common}>
          <path d="M8 12h8" />
          <path d="M9.5 6.5 7 4 4 7l2.5 2.5" />
          <path d="M14.5 17.5 17 20l3-3-2.5-2.5" />
        </svg>
      );
    case "monitor":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2" />
        </svg>
      );
    case "email":
      return (
        <svg {...common}>
          <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
          <path d="M4 7l8 6 8-6" />
        </svg>
      );
    case "call":
      return (
        <svg {...common}>
          <path d="M5 4.5c1.2 0 2.4.3 2.7 1.2l.9 2.5c.2.6 0 1.3-.5 1.7l-1.4 1.2a11 11 0 0 0 5.2 5.2l1.2-1.4c.4-.5 1.1-.7 1.7-.5l2.5.9c.9.3 1.2 1.5 1.2 2.7 0 1.6-1.3 2.9-2.9 2.6C9.6 19.9 4.1 14.4 3.4 8.4 3.1 6.8 4.4 4.5 5 4.5z" />
        </svg>
      );
    case "sms":
      return (
        <svg {...common}>
          <path d="M4 5.5h16v10H9l-3.5 3v-3H4z" />
          <path d="M7.5 9.5h9M7.5 12.5h5.5" />
        </svg>
      );
    case "payment":
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="12" rx="1.5" />
          <path d="M3 10h18" />
          <path d="M7 14.5h4" />
        </svg>
      );
    case "reporting":
      return (
        <svg {...common}>
          <path d="M4 20V10M10 20V6M16 20v-8M20 20V4" />
        </svg>
      );
    default:
      return null;
  }
}

// One stage's text block in the /how-it-works sequence (StageSequence.tsx).
// Not pinned: it scrolls normally while the sticky device mockup beside it
// shows this stage. `children` is the per-stage mockup shown above the text
// on narrow screens, where there's no sticky column.
export default function StageChapter({ stage, total, children }: { stage: Stage; total: number; children?: ReactNode }) {
  return (
    <article
      id={stage.id}
      data-stage-block
      className="flex flex-col gap-8 py-14 lg:min-h-[80vh] lg:justify-center lg:py-0"
    >
      {children}
      <div data-stage-text>
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.3em] text-accent">
          <StageIcon name={stage.icon} className="h-4 w-4 text-gold" />
          Stage {stage.index} / {String(total).padStart(2, "0")}
        </p>
        <h2 className="mt-3 font-serif text-2xl leading-tight tracking-tight sm:text-3xl md:text-4xl">{stage.title}</h2>
        <p className="mt-4 max-w-md text-sm text-muted sm:text-base">{stage.description}</p>
      </div>
    </article>
  );
}
