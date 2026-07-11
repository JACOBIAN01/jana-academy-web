import { useEffect, useState } from "react";
import { auth } from "../../Auth/auth";
import { useMarqueeScroll } from "../../hooks/useMarqueeScroll";

type ResultItem = {
  _id: string;
  year: number;
  first: string;
  second: string;
  third: string;
};

export default function YearlyQuizResults() {
  const [results, setResults] = useState<ResultItem[]>([]);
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
      const res = await fetch(`${API_URL}/api/v1/results/yearly`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error("Failed to load yearly results:", err);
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
        Loading yearly results...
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
          🏆 Jana Academy
        </h1>
        <h2 className="mt-2 text-xl md:text-2xl font-semibold text-gray-700">
          Yearly Quiz Session Final Results
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Honouring the top performers from each annual quiz session.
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
            {/* Year Header */}
            <div className="bg-[#e63b67] py-2.5 text-center">
              <h3 className="text-xl font-bold text-white">📅 {item.year}</h3>
            </div>

            {/* 1st */}
            <div className="bg-[#fff4d6] px-4 py-3 border-b">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-amber-700">
                🥇 1st Place
              </p>
              <p className="mt-1 text-base font-bold text-gray-900">
                {item.first}
              </p>
            </div>

            {/* 2nd */}
            <div className="bg-[#f8f8f8] px-4 py-3 border-b">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-gray-500">
                🥈 2nd Place
              </p>
              <p className="mt-1 text-base font-semibold text-gray-800">
                {item.second}
              </p>
            </div>

            {/* 3rd */}
            <div className="bg-[#fff0f3] px-4 py-3">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-[#d6335d]">
                🥉 3rd Place
              </p>
              <p className="mt-1 text-base font-semibold text-gray-800">
                {item.third}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
