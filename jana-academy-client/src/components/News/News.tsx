import { useEffect, useState } from "react";
import NewsCard, { type NewsArticle } from "./NewsCard";
import NewsCardSkeleton from "./NewsCardSkeleton";
import { useMarqueeScroll } from "../../hooks/useMarqueeScroll";

export default function News() {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const API_URL = import.meta.env.VITE_API_URL;

  useEffect(() => {
    let cancelled = false;
    async function loadNews() {
      try {
        const res = await fetch(`${API_URL}/api/v1/news`);
        if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setNews(Array.isArray(data?.results) ? data.results : []);
        setStatus("ready");
      } catch (err) {
        console.error("Failed to load news:", err);
        if (!cancelled) setStatus("error");
      }
    }
    loadNews();
    return () => {
      cancelled = true;
    };
  }, [API_URL, attempt]);

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  const { containerRef, bindEvents } = useMarqueeScroll(0.6, news.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 mt-6 md:mt-8 overflow-hidden">
      {status === "error" ? (
        <div className="py-6 text-center text-sm text-gray-500 font-medium">
          Couldn't load the latest news.{" "}
          <button
            type="button"
            onClick={retry}
            className="text-rose-600 font-semibold hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : status === "ready" && news.length === 0 ? (
        <div className="py-6 text-center text-sm text-gray-500 font-medium">
          No news to show right now.
        </div>
      ) : status === "loading" ? (
        <div className="flex gap-4 overflow-x-auto py-3 scrollbar-hide">
          {new Array(10).fill(null).map((_, i) => {
            return (
              <div key={i}>
                <NewsCardSkeleton />
              </div>
            );
          })}
        </div>
      ) : (
        <div 
          ref={containerRef}
          {...bindEvents}
          className="flex gap-4 overflow-x-auto py-3 whitespace-nowrap cursor-grab active:cursor-grabbing [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] select-none touch-pan-x"
        >
          {/* Triplicate the news array for seamless marquee loop scrolling */}
          {[0, 1, 2].map((loopIndex) => (
            <div key={loopIndex} className="flex gap-4 shrink-0">
              {news.map((e, i) => (
                <NewsCard key={`${loopIndex}-${i}`} article={e} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

