// Thin line-art glyphs, one per audience and one per trade, so /industries
// reads with a real visual anchor per card instead of plain text
// (docs/REDESIGN_BRIEF.md "/industries" spec: tailored examples). Same
// stroke convention as the how-it-works StageIcon so the icon language
// stays consistent site-wide, but the shapes here are unique to this page.
export type TradeIconName =
  | "contractors"
  | "medical"
  | "roofing"
  | "electrical"
  | "hvac"
  | "plumbing"
  | "medspa"
  | "practice"
  | "aesthetic";

export default function TradeIcon({
  name,
  className,
}: {
  name: TradeIconName;
  className?: string;
}) {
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
    // Audience anchors
    case "contractors":
      return (
        <svg {...common}>
          <path d="M3.5 16.5a8.5 5 0 0 1 17 0" />
          <path d="M12 8v3.5" />
          <path d="M2.5 16.5h19" />
          <path d="M9 16.5v-2a3 3 0 0 1 6 0v2" />
        </svg>
      );
    case "medical":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );

    // Contractor trades
    case "roofing":
      return (
        <svg {...common}>
          <path d="M3.5 13 12 5.5 20.5 13" />
          <path d="M6 12v7h12v-7" />
          <path d="M14.5 6.5V4h2.5v4.7" />
        </svg>
      );
    case "electrical":
      return (
        <svg {...common}>
          <path d="M12.5 3.5 5.5 13h4.5l-1 7.5L18 11h-4.5l-1-7.5Z" />
        </svg>
      );
    case "hvac":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2" />
          <path d="M12 10c0-2.5-1-4.5-2.5-6.5" />
          <path d="M14 13.7c2.2 1.2 4.5 1.5 7 1" />
          <path d="M10 13.7c-2.2 1.2-4.5 1.5-7 1" />
          <path d="M12 14c0 2.5 1 4.5 2.5 6.5" />
          <path d="M10.5 10.3C8.3 9.1 6 8.8 3.5 9.3" />
          <path d="M13.5 10.3c2.2-1.2 4.5-1.5 7-1" />
        </svg>
      );
    case "plumbing":
      return (
        <svg {...common}>
          <path d="M8 4.5a3.5 3.5 0 1 0 3.5 3.5" />
          <path d="M9.7 6.3 17 13.6" />
          <path d="M15.3 12l3-3 2 2-3 3Z" />
          <path d="M6 18l3-3" />
        </svg>
      );

    // Medical trades
    case "medspa":
      return (
        <svg {...common}>
          <path d="M12 4c3.5 3 5 6.2 5 9a5 5 0 0 1-10 0c0-2.8 1.5-6 5-9Z" />
          <path d="M12 12v6.5" />
        </svg>
      );
    case "practice":
      return (
        <svg {...common}>
          <rect x="5.5" y="4.5" width="13" height="16" rx="1.5" />
          <path d="M9 4.5V3h6v1.5" />
          <path d="M8.5 12h2.2l1-2.3 1.6 4.6 1-2.3h1.2" />
        </svg>
      );
    case "aesthetic":
      return (
        <svg {...common}>
          <path d="M12 3.5 13.2 9l5.3 1.2-5.3 1.2L12 17l-1.2-5.6-5.3-1.2L10.8 9Z" />
          <path d="M18.5 16.5v3M17 18h3" />
        </svg>
      );

    default:
      return null;
  }
}
