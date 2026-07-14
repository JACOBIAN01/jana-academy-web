import { useState } from "react";
import { MessageSquare, Send, CheckCircle } from "lucide-react";
import { auth } from "../../Auth/auth";
import { useUI } from "../../context/UIContext";

export default function FeedbackForm() {
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { addToast } = useUI();
  const API_URL = import.meta.env.VITE_API_URL;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    setIsSubmitting(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("No authenticated user");
      const token = await user.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          feedbackText: feedbackText.trim(),
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to submit feedback");
      }

      setIsSubmitted(true);
      setFeedbackText("");
      setTimeout(() => setIsSubmitted(false), 5000); // Reset success alert after 5s
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to submit feedback", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xl shadow-rose-50/50">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
          <MessageSquare className="w-7 h-7 text-rose-600" />
          <div>
            <h2 className="text-xl font-bold text-gray-900">Share Your Feedback</h2>
            <p className="text-xs text-gray-500 font-medium">
              We would love to hear your suggestions, comments, or report issues!
            </p>
          </div>
        </div>

        {isSubmitted ? (
          <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl p-5 text-sm font-semibold animate-fade-in">
            <CheckCircle className="w-5 h-5 flex-shrink-0 animate-bounce" />
            <p>
              Thank you! Your feedback has been recorded. Our administrators will review it to make the academy portal better.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea
              required
              rows={4}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Tell us what you like, suggestions to improve, or feedback on quiz premier league..."
              className="w-full rounded-2xl border border-gray-200 p-4 focus:border-rose-500 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-6 py-3 rounded-full transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? "Sending..." : "Send Feedback"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
