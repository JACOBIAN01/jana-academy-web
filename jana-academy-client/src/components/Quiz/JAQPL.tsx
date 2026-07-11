import { useEffect, useState } from "react";
import { auth } from "../../Auth/auth";
import { useMarqueeScroll } from "../../hooks/useMarqueeScroll";

type JaqplItem = {
  _id: string;
  year: number;
  champion: string;
  runner_up: string;
};

export default function JAQPL() {
  const [results, setResults] = useState<JaqplItem[]>([]);
  const [loading, setLoading] = useState(true);
  const API_URL = import.meta.env.VITE_API_URL;

  // Consume our custom marquee scrolling hook!
  // It handles all refs, updates scroll coordinates, and binds mouse/touch handlers.
  const { containerRef, bindEvents } = useMarqueeScroll(0.8, !loading && results.length > 0);

  const fetchResults = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/results/jaqpl`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error("Failed to load JAQPL results:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_URL]);

  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 py-8 text-center text-gray-500 font-medium">
        Loading JAQPL results...
      </section>
    );
  }

  if (results.length === 0) {
    return null;
  }

  // Duplicate items 3 times for a seamless scroll
  const scrollItems = [...results, ...results, ...results];

  return (
    <section className="max-w-7xl mx-auto px-4 py-8 overflow-hidden">
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Heading */}
      <div className="text-center mb-8 select-none">
        <h1 className="text-3xl md:text-4xl font-bold text-[#b3133d]">
          🏆 Jana Academy Quiz Premier League
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Celebrating our champions through the years
        </p>
      </div>

      {/* Carousel Container */}
      <div
        ref={containerRef}
        {...bindEvents}
        className="flex gap-5 flex-row overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing py-2 select-none"
      >
        {scrollItems.map((item, idx) => (
          <div
            key={`${item._id}-${idx}`}
            className="w-80 flex-shrink-0 overflow-hidden rounded-xl border border-pink-100 bg-white shadow-sm hover:shadow-md transition"
          >
            {/* Header */}
            <div className="bg-[#e63b67] py-2.5 px-4 text-center">
              <h2 className="text-xl font-bold text-white">
                🏆 JAQPL {item.year}
              </h2>
            </div>

            {/* Champion */}
            <div className="bg-[#fdf2f5] px-5 py-4 border-b border-pink-100">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-[#d6335d]">
                Champion
              </p>

              <h3 className="mt-2 text-xl font-bold text-gray-900">
                👑 {item.champion}
              </h3>
            </div>

            {/* Runner-up */}
            <div className="bg-[#fff9fa] px-5 py-4">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-[#d6335d]">
                Runner-Up
              </p>

              <h3 className="mt-2 text-lg font-semibold text-gray-700">
                🥈 {item.runner_up}
              </h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
