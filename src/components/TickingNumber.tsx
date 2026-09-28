"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

export default function TickingNumber({
  start,
  className,
}: {
  start: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(start);

  useEffect(() => {
    if (reduceMotion) return;

    const id = setInterval(() => {
      setValue((v) => Math.max(0, v + Math.round((Math.random() - 0.45) * 380)));
    }, 1800);

    return () => clearInterval(id);
  }, [reduceMotion]);

  return <span className={className}>${value.toLocaleString()}</span>;
}
