import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Calendar, Users, Trophy, BookOpen } from "lucide-react";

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
    { value: "2019", label: "Founded", animate: false, icon: Calendar, color: "text-rose-700 bg-rose-50 border-rose-100/50" },
    { value: "600+", label: "Members", icon: Users, color: "text-rose-700 bg-rose-50 border-rose-100/50" },
    { value: "50+", label: "Events", icon: Trophy, color: "text-rose-700 bg-rose-50 border-rose-100/50" },
    { value: "2", label: "Publications", icon: BookOpen, color: "text-rose-700 bg-rose-50 border-rose-100/50" },
  ];

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {stats.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="bg-white/70 backdrop-blur-md rounded-2xl border border-stone-200/50 shadow-md shadow-stone-100/40 p-6 md:p-8 flex flex-col items-center justify-center text-center transition-all duration-300 hover:border-rose-100/80 hover:shadow-xl hover:shadow-rose-900/5 hover:-translate-y-1.5 hover:scale-[1.015]"
          >
            <div className={`p-3 rounded-xl border ${item.color} mb-4 flex items-center justify-center`}>
              <Icon className="h-6 w-6 stroke-[2]" />
            </div>
            {/* Figures, not headings: they'd clutter the page outline. */}
            <p className="text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight">
              <Counter value={item.value} animate={item.animate ?? true} />
            </p>
            <p className="text-stone-500 font-semibold text-xs md:text-sm uppercase tracking-wider mt-2">{item.label}</p>
          </div>
        );
      })}
    </section>
  );
}

