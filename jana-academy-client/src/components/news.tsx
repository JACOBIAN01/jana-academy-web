import { useEffect, useState } from "react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

type NewsArticle = {
  image_url?: string;
  title: string;
  source_name: string;
  description: string;
  link: string;
};

export default function News() {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const API_URL = import.meta.env.VITE_API_URL;
  useEffect(() => {
    async function loadNews() {
      try {
        const response = await fetch(`${API_URL}/api/v1/news`).then((res) =>
          res.json(),
        );
        setNews(response.results);
      } catch (err) {
        console.log(err);
      }
    }
    loadNews();
  }, []);

  return (
    <div className="mt-6 md:mt-8">
      {news.length === 0 ? (
        <div className="flex gap-4 overflow-x-auto px-4 py-3 scrollbar-hide">
          {new Array(10).fill(null).map((_,i)=>{
            return(
              <div key={i}>
              <NewsCardSkeleton />
              </div>
            )
          })}
          
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto px-4 py-3 scrollbar-hide whitespace-nowrap">
          {news.map((e, i) => {
            return <NewsCard key={i} article={e} />;
          })}
        </div>
      )}
    </div>
  );
}

function NewsCard({ article }: { article: NewsArticle }) {
  const default_image_url =
    "https://img.magnific.com/free-vector/gradient-breaking-news-logo-design_23-2151157248.jpg?semt=ais_hybrid&w=740&q=80";
  return (
    <div className="min-w-70 max-w-70 bg-white rounded-lg shadow border border-gray-200 overflow-hidden hover:shadow-lg transition flex-shrink-0">
      <img
        src={article.image_url ?? default_image_url}
        alt={article.title}
        className="w-full h-36 object-cover"
      />

      <div className="p-3">
        <p className="text-xs text-blue-600 font-semibold uppercase">
          {article.source_name}
        </p>

        <h2 className="mt-1 text-sm font-bold text-gray-900 line-clamp-2">
          {article.title}
        </h2>

        <p className="mt-2 text-xs text-gray-600 line-clamp-2">
          {article.description}
        </p>

        <a
          href={article.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-3 text-xs font-medium text-blue-600 hover:underline"
        >
          Read More →
        </a>
      </div>
    </div>
  );
}

function NewsCardSkeleton() {
  return (
    <div className="min-w-70 max-w-70 bg-white rounded-lg shadow border border-gray-200 overflow-hidden flex-shrink-0">
      {/* Image */}
      <Skeleton height={144} />

      <div className="p-3">
        {/* Source */}
        <Skeleton width={80} height={12} />

        {/* Title */}
        <div className="mt-2">
          <Skeleton height={18} />
          <Skeleton height={18} width="80%" />
        </div>

        {/* Description */}
        <div className="mt-2">
          <Skeleton height={12} />
          <Skeleton height={12} />
        </div>

        {/* Button */}
        <div className="mt-3">
          <Skeleton width={90} height={14} />
        </div>
      </div>
    </div>
  );
}
