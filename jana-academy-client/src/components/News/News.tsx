import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Kantha from "../UI/Kantha";
import NewsCard, { type NewsArticle } from "./NewsCard";
import NewsCardSkeleton from "./NewsCardSkeleton";
import { api } from "../../utils/api";
import { takeEarlyRequest } from "../../utils/homeEarlyLoad";

// relative: the cards' screen-reader-only link text is positioned, and it
// must be clipped by this row, or phones can scroll the whole page sideways.
const ROW_CLASSES =
  "relative flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-4 px-4 py-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]";

export default function News() {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  useEffect(() => {
    let cancelled = false;
    async function loadNews() {
      try {
        // The first try can use the copy fetched as the site opened; a retry
        // always asks again.
        const data = await ((attempt === 0 && takeEarlyRequest<{ results?: unknown }>("/news")) ||
          api<{ results?: unknown }>("/news", { auth: false }));
        if (cancelled) return;
        setNews(Array.isArray(data?.results) ? (data.results as NewsArticle[]) : []);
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
  }, [attempt]);

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // Enable each arrow only when there is more to see in its direction.
  const updateArrows = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const maxScroll = row.scrollWidth - row.clientWidth;
    setCanScroll({ back: row.scrollLeft > 4, forward: row.scrollLeft < maxScroll - 4 });
  }, []);

  useEffect(() => {
    if (status !== "ready") return;
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [status, news, updateArrows]);

  const scrollByPage = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: direction * row.clientWidth * 0.85, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const arrowClasses =
    "absolute top-1/2 -translate-y-1/2 z-10 hidden md:grid h-11 w-11 place-items-center rounded-full bg-white/95 text-stone-700 border border-stone-200 transition hover:text-laal-700 hover:border-laal-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laal-500 disabled:opacity-0 disabled:pointer-events-none cursor-pointer";

  return (
    <section className="max-w-7xl mx-auto mt-6 md:mt-8" aria-labelledby="news-heading">
      <h2 id="news-heading" className="px-4 md:px-6 text-3xl text-stone-900">
        Latest news
      </h2>
      <Kantha className="mx-4 md:mx-6 mt-2 w-20" />
      {status === "error" ? (
        <div className="py-6 px-4 text-center text-sm text-stone-500 font-medium">
          Couldn't load the latest news.{" "}
          <button
            type="button"
            onClick={retry}
            className="text-laal-600 font-semibold hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : status === "ready" && news.length === 0 ? (
        <div className="py-6 px-4 text-center text-sm text-stone-500 font-medium">
          No news to show right now.
        </div>
      ) : status === "loading" ? (
        <div className={ROW_CLASSES} aria-hidden="true">
          {new Array(10).fill(null).map((_, i) => (
            <div key={i}>
              <NewsCardSkeleton />
            </div>
          ))}
        </div>
      ) : (
        <div className="relative">
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canScroll.back}
            aria-label="Previous news"
            className={`${arrowClasses} left-1`}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Scrolls by swipe, trackpad, the arrows, or the keyboard once focused. */}
          <div
            ref={rowRef}
            onScroll={updateArrows}
            tabIndex={0}
            role="region"
            aria-label="Latest news, scrolls sideways"
            className={`${ROW_CLASSES} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laal-500 rounded-sm`}
          >
            {news.map((article, i) => (
              <NewsCard key={`${article.link}-${i}`} article={article} />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canScroll.forward}
            aria-label="More news"
            className={`${arrowClasses} right-1`}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}
