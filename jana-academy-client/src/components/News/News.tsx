import { useEffect, useState } from "react";
import NewsCard, { type NewsArticle } from "./NewsCard";
import NewsCardSkeleton from "./NewsCardSkeleton";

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

  return (
    <div className="max-w-7xl mx-auto px-4 mt-6 md:mt-8">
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
        <div className="flex gap-4 overflow-x-auto py-3 scrollbar-hide whitespace-nowrap">
          {news.map((e, i) => {
            return <NewsCard key={i} article={e} />;
          })}
        </div>
      )}
    </div>
  );
}
