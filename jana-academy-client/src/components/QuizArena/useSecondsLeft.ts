import { useEffect, useState } from "react";
import { serverNow } from "./serverClock";

// Often enough that the display turns over close to each whole second.
const TICK_MS = 250;

const secondsUntil = (end: number) => Math.max(0, Math.ceil((end - serverNow()) / 1000));

/**
 * Whole seconds until `closesAt` by the server's clock, ticking down to 0;
 * null when there is no closing time.
 */
export function useSecondsLeft(closesAt: string | null | undefined): number | null {
  const end = closesAt ? new Date(closesAt).getTime() : null;
  const [tick, setTick] = useState<{ end: number | null; left: number | null }>(() => ({
    end,
    left: end === null ? null : secondsUntil(end),
  }));

  // A new closing time starts afresh at once, not on the next tick.
  if (tick.end !== end) setTick({ end, left: end === null ? null : secondsUntil(end) });

  useEffect(() => {
    if (end === null) return;
    const timer = setInterval(() => {
      const left = secondsUntil(end);
      setTick((t) => (t.end === end && t.left === left ? t : { end, left }));
      if (left === 0) clearInterval(timer);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [end]);

  return tick.end === end ? tick.left : null;
}
