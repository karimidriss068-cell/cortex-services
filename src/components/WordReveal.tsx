"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function WordReveal({
  text,
  className,
  startIndex = 0,
  baseDelay = 0,
  trigger = "inView",
}: {
  text: string;
  className?: string;
  startIndex?: number;
  baseDelay?: number;
  trigger?: "mount" | "inView";
}) {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");

  if (reduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {words.map((word, i) => {
        const delay = baseDelay + (startIndex + i) * 0.07;
        const motionProps =
          trigger === "mount"
            ? { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } }
            : {
                initial: { opacity: 0, y: 14 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, amount: 0.6 },
              };

        return (
          <motion.span
            key={`${word}-${i}`}
            className="inline-block"
            {...motionProps}
            transition={{ duration: 0.5, delay, ease: "easeOut" }}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        );
      })}
    </span>
  );
}
