import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Calendar, Users, Trophy, BookOpen } from "lucide-react";

function Counter({ value }: { value: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  
  const isPlus = value.endsWith("+");
  const numValue = parseInt(value.replace(/[^0-9]/g, ""), 10) || 0;

  useEffect(() => {
    if (!isInView) return;

    let start = 0;
    const end = numValue;
    if (start === end) {
      setCount(end);
      return;
    }

    const duration = 1200; // ms
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const progressFraction = Math.min(progress / duration, 1);
      
      // Ease out quad
      const easedProgress = progressFraction * (2 - progressFraction);
      const current = Math.floor(easedProgress * end);
      
      setCount(current);

      if (progress < duration) {
        requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(animate);
  }, [isInView, numValue]);

  return (
    <span ref={ref}>
      {count}
      {isPlus && "+"}
    </span>
  );
}

export default function StatsSection() {
  const stats = [
    { value: "2019", label: "Founded", icon: Calendar, color: "text-red-700 bg-red-50 border-red-100/50" },
    { value: "600+", label: "Members", icon: Users, color: "text-red-700 bg-red-50 border-red-100/50" },
    { value: "50+", label: "Events", icon: Trophy, color: "text-red-700 bg-red-50 border-red-100/50" },
    { value: "2", label: "Publications", icon: BookOpen, color: "text-red-700 bg-red-50 border-red-100/50" },
  ];

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {stats.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="bg-white/70 backdrop-blur-md rounded-2xl border border-stone-200/50 shadow-md shadow-stone-100/40 p-6 md:p-8 flex flex-col items-center justify-center text-center transition-all duration-300 hover:border-red-100/80 hover:shadow-xl hover:shadow-red-900/5 hover:-translate-y-1.5 hover:scale-[1.015]"
          >
            <div className={`p-3 rounded-xl border ${item.color} mb-4 flex items-center justify-center`}>
              <Icon className="h-6 w-6 stroke-[2]" />
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight">
              <Counter value={item.value} />
            </h2>
            <p className="text-stone-500 font-semibold text-xs md:text-sm uppercase tracking-wider mt-2">{item.label}</p>
          </div>
        );
      })}
    </section>
  );
}

