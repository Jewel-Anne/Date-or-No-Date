"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts down from `seconds` and calls `onExpire` once at zero.
 * Restarts whenever `resetKey` changes; freezes while `paused`.
 */
export function useCountdown(seconds: number, resetKey: string, onExpire: () => void, paused = false) {
  const [tick, setTick] = useState({ key: resetKey, left: seconds });
  const expire = useRef(onExpire);
  const firedFor = useRef<string | null>(null);
  const left = tick.key === resetKey ? tick.left : seconds;

  useEffect(() => {
    expire.current = onExpire;
  });

  useEffect(() => {
    if (paused) return;
    if (left <= 0) {
      // Fire at most once per countdown, even if the move fails and we re-render.
      if (firedFor.current !== resetKey) {
        firedFor.current = resetKey;
        expire.current();
      }
      return;
    }
    const id = setTimeout(() => setTick({ key: resetKey, left: left - 1 }), 1000);
    return () => clearTimeout(id);
  }, [left, paused, resetKey]);

  return left;
}

export function CountdownRing({ left, total }: { left: number; total: number }) {
  const r = 26;
  const circumference = 2 * Math.PI * r;
  const fraction = Math.max(0, left) / total;
  const urgent = left <= Math.min(3, total / 3);

  return (
    <div className="relative h-16 w-16" role="timer" aria-live="off" aria-label={`${left} seconds left`}>
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgb(247 233 220 / 0.1)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={urgent ? "#ff5c74" : "#e2b77a"}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center font-display text-xl font-bold ${urgent ? "text-rose" : ""}`}>
        {Math.max(0, left)}
      </span>
    </div>
  );
}
