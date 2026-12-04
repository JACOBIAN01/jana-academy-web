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
    <div className="snap-start min-w-70 max-w-70 bg-white rounded-xl shadow border border-gray-200 overflow-hidden hover:shadow-lg transition flex-shrink-0">
      {/* The headline sits right below, so the picture is skipped by screen readers. */}
      <img
        src={article.image_url ?? default_image_url}
        alt=""
        className="w-full h-36 object-cover"
      />

      <div className="p-3">
        <p className="text-xs text-rose-700 font-semibold uppercase">
          {article.source_name}
        </p>

        <h3 className="mt-1 text-sm font-bold text-gray-900 line-clamp-2">
          {article.title}
        </h3>

        <p className="mt-2 text-xs text-gray-600 line-clamp-2">
          {article.description}
        </p>

        <a
          href={article.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center min-h-11 mt-1 text-sm font-semibold text-rose-700 hover:underline"
        >
          Read More
          <span className="sr-only">: {article.title} (opens in a new tab)</span>
          <span aria-hidden="true" className="ml-1">→</span>
        </a>
      </div>
    </div>
  );
}
