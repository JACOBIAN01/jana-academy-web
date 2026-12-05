import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

/**
 * Counts up to `value` when scrolled into view. Screen readers always get the
 * real value, and with "Reduce motion" on (or `animate` off) it is shown at once.
 */
function Counter({ value, animate = true }: { value: string; animate?: boolean }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const reduceMotion = useReducedMotion();

  const isPlus = value.endsWith("+");
  const numValue = parseInt(value.replace(/[^0-9]/g, ""), 10) || 0;
  const shouldCount = animate && !reduceMotion;

  useEffect(() => {
    if (!shouldCount || !isInView || numValue === 0) return;

    const duration = 1200; // ms
    let startTime: number | null = null;
    let frame = 0;

    const step = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Ease out quad
      setCount(Math.floor(progress * (2 - progress) * numValue));
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [shouldCount, isInView, numValue]);

  return (
    <span ref={ref}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {shouldCount ? count : numValue}
        {isPlus && "+"}
      </span>
    </span>
  );
}

export default function StatsSection() {
  const stats = [
    { value: "2019", label: "Founded", animate: false },
    { value: "600+", label: "Members" },
    { value: "50+", label: "Events" },
    { value: "2", label: "Publications" },
  ];

  // Hairlines between the figures: the grid's gap shows its stone background.
  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-md border border-stone-200 bg-stone-200">
      {stats.map((item) => (
        <div key={item.label} className="bg-white px-4 py-8 text-center">
          {/* Figures, not headings: they'd clutter the page outline. */}
          <p className="font-display text-5xl md:text-6xl text-laal-700">
            <Counter value={item.value} animate={item.animate ?? true} />
          </p>
          <p className="mt-2 text-sm md:text-base text-stone-600">{item.label}</p>
        </div>
      ))}
    </section>
  );
}
