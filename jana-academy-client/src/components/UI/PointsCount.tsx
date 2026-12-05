import { useEffect, useRef } from "react";
import { animate, motion, useAnimate, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Flame } from "lucide-react";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The flame and streak points in the menu bar. When the points change, the
 * number counts to the new total and, if it went up, the flame swells for a
 * moment. The first value shown (and any change with "reduce motion" on)
 * appears at once.
 */
export default function PointsCount({ value }: { value: number | undefined }) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(value ?? 0);
  const shown = useTransform(count, (v) => Math.round(v));
  const [flame, animateFlame] = useAnimate<HTMLSpanElement>();
  // The last total shown; undefined until the account has loaded, so the
  // first total doesn't count up from 0 on every page load.
  const previous = useRef(value);

  useEffect(() => {
    const before = previous.current;
    previous.current = value;
    if (value === undefined || before === undefined || before === value || reduceMotion) {
      count.set(value ?? 0);
      return;
    }
    const counting = animate(count, value, { duration: 0.65, ease: EASE });
    if (value > before) {
      animateFlame(flame.current, { scale: [1, 1.35, 1] }, { duration: 0.5, ease: EASE });
    }
    return () => counting.stop();
  }, [value, reduceMotion, count, flame, animateFlame]);

  return (
    <>
      <span ref={flame} className="inline-flex">
        <Flame aria-hidden="true" className="h-3.5 w-3.5 text-laal-600" />
      </span>
      <motion.span>{shown}</motion.span>
    </>
  );
}
