import { useRef } from "react";
import { motion, useInView } from "framer-motion";

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

const toBengaliDigits = (n: number) => String(n).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * A round ink stamp, like the seal on a school certificate, with a Bengali
 * word and the year in Bengali numerals. The winner and year are written
 * beside it, so it is hidden from screen readers.
 *
 * The first time it scrolls into view it stamps down: it drops from large and
 * tilted, presses in a little, and settles at its slant. With "reduce motion"
 * on, it only fades in.
 */
export default function ChampionSeal({
  label,
  year,
  delay = 0,
  className = "h-20 w-20",
}: {
  /** In Bengali, such as চ্যাম্পিয়ন (champion) or প্রথম (first). */
  label: string;
  year: number;
  /** Seconds to wait, so seals side by side land one after another. */
  delay?: number;
  className?: string;
}) {
  // Watched in place of the stamp itself: while the stamp is still large and
  // tilted, its card's edge cuts some of it off, and it might never count as
  // in view.
  const spot = useRef<HTMLDivElement>(null);
  const inView = useInView(spot, { once: true, amount: 0.8 });

  return (
    <div ref={spot} aria-hidden="true" lang="bn" className={`shrink-0 ${className}`}>
      <motion.div
        initial={{ opacity: 0, scale: 1.6, rotate: -24 }}
        animate={inView ? { opacity: [0, 1, 1], scale: [1.6, 0.93, 1], rotate: [-24, -6, -8] } : undefined}
        transition={{ duration: 0.48, times: [0, 0.72, 1], ease: EASE, delay }}
        className="grid h-full w-full place-items-center rounded-full border-2 border-laal-700 text-laal-700"
      >
        <div className="flex h-[84%] w-[84%] flex-col items-center justify-center rounded-full border border-dashed border-laal-600 leading-tight">
          <span className="font-display text-[0.8125rem]">{label}</span>
          <span className="text-xs">{toBengaliDigits(year)}</span>
        </div>
      </motion.div>
    </div>
  );
}
