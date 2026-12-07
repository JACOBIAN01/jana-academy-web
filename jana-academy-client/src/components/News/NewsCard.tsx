export type NewsArticle = {
  image_url?: string;
  title: string;
  source_name: string;
  description: string;
  link: string;
};

export default function NewsCard({ article }: { article: NewsArticle }) {
  const default_image_url =
    "https://img.magnific.com/free-vector/gradient-breaking-news-logo-design_23-2151157248.jpg?semt=ais_hybrid&w=740&q=80";
  return (
    <div className="snap-start min-w-70 max-w-70 bg-white rounded-md border border-stone-200 overflow-hidden flex-shrink-0">
      {/* The headline sits right below, so the picture is skipped by screen readers. */}
      <img
        src={article.image_url ?? default_image_url}
        alt=""
        className="w-full h-36 object-cover"
      />

      <div className="p-3">
        <p className="text-xs text-laal-700 font-semibold">
          {article.source_name}
        </p>

        <h3 className="mt-1 text-base leading-snug text-stone-900 line-clamp-2">
          {article.title}
        </h3>

        {/* The server leaves it empty when it only repeated the headline. */}
        {article.description && (
          <p className="mt-2 text-xs text-stone-600 line-clamp-2">
            {article.description}
          </p>
        )}

        <a
          href={article.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center min-h-11 mt-1 text-sm font-semibold text-laal-700 hover:underline"
        >
          Read More
          <span className="sr-only">: {article.title} (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
