import { useEffect, useState } from "react";
import Logo from "../../assets/logo.png";
import { useUI } from "../../context/UIContext";
import { api, errorMessage } from "../../utils/api";

type FeedbackItem = {
  _id: string;
  feedbackText: string;
  createdAt: string;
  userId: {
    name: string;
    email: string;
    photoURL?: string;
  } | null;
};

type FeedbackPage = { items: FeedbackItem[]; nextCursor: string | null };

const PAGE_SIZE = 20;

export default function FeedbackTab() {
  const { addToast } = useUI();
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    api<FeedbackPage>(`/admin/feedback?limit=${PAGE_SIZE}`)
      .then((page) => {
        if (ignore) return;
        setFeedbacks(page.items);
        setNextCursor(page.nextCursor);
        setLoadState("ready");
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to load feedback log:", err);
        setLoadState("error");
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setLoadState("loading");
    setReloadKey((key) => key + 1);
  };

  const loadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await api<FeedbackPage>(
        `/admin/feedback?limit=${PAGE_SIZE}&before=${encodeURIComponent(nextCursor)}`
      );
      setFeedbacks((current) => {
        const seen = new Set(current.map((f) => f._id));
        return [...current, ...page.items.filter((f) => !seen.has(f._id))];
      });
      setNextCursor(page.nextCursor);
    } catch (err) {
      addToast(errorMessage(err, "Couldn't load more feedback"), "error");
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6 animate-fade-in text-left">
      <h3 className="text-lg font-bold text-gray-900 border-b border-gray-50 pb-3">
        Student Suggestion & Feedback Box
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {feedbacks.map((f) => (
          <div
            key={f._id}
            className="border border-rose-100/50 rounded-2xl p-5 hover:bg-rose-50/5 hover:shadow-xs transition space-y-3"
          >
            <p className="text-sm text-gray-700 italic leading-relaxed">
              "{f.feedbackText}"
            </p>

            <div className="flex items-center gap-3 border-t border-gray-50 pt-3">
              <img
                src={f.userId?.photoURL || Logo}
                alt={f.userId?.name}
                className="w-8 h-8 rounded-full border border-rose-50 object-cover"
              />
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {f.userId?.name || "Deleted User"}
                </p>
                <p className="text-[9px] text-gray-400 uppercase font-semibold tracking-wider mt-0.5">
                  {new Date(f.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        ))}

        {loadState === "loading" && (
          <div className="col-span-full py-8 text-center text-gray-400 animate-pulse">
            Loading feedback...
          </div>
        )}

        {loadState === "error" && (
          <div className="col-span-full py-8 text-center text-gray-500">
            We couldn't load the feedback log.{" "}
            <button
              type="button"
              onClick={retry}
              className="font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}

        {loadState === "ready" && feedbacks.length === 0 && (
          <div className="col-span-full py-8 text-center text-gray-500 font-medium">
            No user feedback reports available yet.
          </div>
        )}
      </div>

      {loadState === "ready" && nextCursor && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoadingMore}
            className="rounded-full border border-rose-200 px-5 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition disabled:opacity-60 cursor-pointer"
          >
            {isLoadingMore ? "Loading..." : "Load more feedback"}
          </button>
        </div>
      )}
    </div>
  );
}
