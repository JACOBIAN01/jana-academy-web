import { useEffect, useState } from "react";
import NewsCard, { type NewsArticle } from "./NewsCard";
import NewsCardSkeleton from "./NewsCardSkeleton";
import { useMarqueeScroll } from "../../hooks/useMarqueeScroll";

export default function News() {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const API_URL = import.meta.env.VITE_API_URL;
  
  useEffect(() => {
    async function loadNews() {
      try {
        const response = await fetch(`${API_URL}/api/v1/news`).then((res) =>
          res.json()
        );
        if (response && response.results) {
          setNews(response.results);
        } else {
          setNews([]);
        }
      } catch (err) {
        console.log(err);
        setNews([]);
      }
    }
    loadNews();
  }, [API_URL]);

  const { containerRef, bindEvents } = useMarqueeScroll(0.6, news.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 mt-6 md:mt-8 overflow-hidden">
      {news.length === 0 ? (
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

