"use client";

import { motion, useReducedMotion } from "framer-motion";
import TickingNumber from "./TickingNumber";

type FloatItem = {
  id: string;
  top: string;
  left: string;
  size: number;
  duration: number;
  delay: number;
  kind: "bill" | "coin";
  hideOnMobile?: boolean;
};

// Decorative placeholder animation shown until a real hero video is added
// at public/videos/hero-background.mp4.
const ITEMS: FloatItem[] = [
  { id: "bill-1", top: "18%", left: "8%", size: 64, duration: 7, delay: 0, kind: "bill" },
  { id: "coin-1", top: "70%", left: "12%", size: 40, duration: 6, delay: 0.6, kind: "coin" },
  { id: "coin-2", top: "20%", left: "88%", size: 36, duration: 8, delay: 0.3, kind: "coin", hideOnMobile: true },
  { id: "bill-2", top: "74%", left: "84%", size: 58, duration: 9, delay: 1, kind: "bill" },
  { id: "coin-3", top: "45%", left: "4%", size: 28, duration: 6.5, delay: 1.4, kind: "coin", hideOnMobile: true },
  { id: "bill-3", top: "8%", left: "62%", size: 46, duration: 7.5, delay: 0.8, kind: "bill", hideOnMobile: true },
];

function Bill({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size * 0.6}
      viewBox="0 0 100 60"
      className="drop-shadow-[0_0_18px_rgba(155,108,240,0.25)]"
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="97"
        height="57"
        rx="8"
        fill="rgba(21,15,36,0.55)"
        stroke="#9b6cf0"
        strokeOpacity="0.4"
        strokeWidth="1.5"
      />
      <circle cx="50" cy="30" r="14" fill="none" stroke="#d9b872" strokeOpacity="0.55" strokeWidth="1.5" />
      <text x="50" y="35" textAnchor="middle" fontSize="14" fill="#d9b872" fillOpacity="0.75">
        $
      </text>
    </svg>
  );
}

function Coin({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      className="drop-shadow-[0_0_14px_rgba(217,184,114,0.3)]"
      aria-hidden="true"
    >
      <circle cx="30" cy="30" r="27" fill="rgba(21,15,36,0.55)" stroke="#d9b872" strokeOpacity="0.5" strokeWidth="2" />
      <circle cx="30" cy="30" r="20" fill="none" stroke="#d9b872" strokeOpacity="0.3" strokeWidth="1" />
      <text x="30" y="38" textAnchor="middle" fontSize="20" fill="#f3eefc" fillOpacity="0.7">
        K
      </text>
    </svg>
  );
}

export default function HeroBackdrop() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="absolute inset-0 -z-30 overflow-hidden">
      {ITEMS.map((item) => (
        <motion.div
          key={item.id}
          className={`absolute ${item.hideOnMobile ? "hidden sm:block" : ""}`}
          style={{ top: item.top, left: item.left }}
          animate={reduceMotion ? undefined : { y: [0, -18, 0], rotate: [0, 3, -3, 0] }}
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {item.kind === "bill" ? <Bill size={item.size} /> : <Coin size={item.size} />}
        </motion.div>
      ))}

      <div className="absolute left-[6%] top-[40%] hidden font-mono text-xs text-gold/60 sm:block">
        <TickingNumber start={12480} />
      </div>
      <div className="absolute right-[8%] bottom-[24%] hidden font-mono text-xs text-accent/60 sm:block">
        <TickingNumber start={8360} />
      </div>
    </div>
  );
}
