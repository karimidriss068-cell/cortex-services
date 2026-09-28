import { useId } from "react";

export default function LogoMark({
  size = 40,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const gradientId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 176 176"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
      </defs>
      <rect width="176" height="176" rx="44" fill={`url(#${gradientId})`} />
      <rect
        x="1"
        y="1"
        width="174"
        height="174"
        rx="43"
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="2"
      />
      <rect x="64" y="58" width="12" height="60" rx="6" fill="#ffffff" />
      <path d="M76 90 L108 58 L108 74 L88 90 Z" fill="#ffffff" fillOpacity="0.55" />
      <path d="M76 90 L108 118 L108 102 L88 90 Z" fill="#ffffff" />
    </svg>
  );
}
