import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HelpCircle, Send, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { auth } from "../../Auth/auth";
import { useUI } from "../../context/UIContext";

type QuestionItem = {
  _id: string;
  questionText: string;
} | null;

type AnswerItem = {
  _id: string;
  answerText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
} | null;

export default function TestYourKnowledge() {
  const { role } = useAuth();
  const { addToast } = useUI();
  const [question, setQuestion] = useState<QuestionItem>(null);
  const [userAnswer, setUserAnswer] = useState<AnswerItem>(null);
  const [answerText, setAnswerText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const API_URL = import.meta.env.VITE_API_URL;

  const canReleaseQuestions = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";

  const fetchActiveQuestion = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/question/active`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setQuestion(data.question);
        setUserAnswer(data.userAnswer);
      }
    } catch (err) {
      console.error("Failed to load live question:", err);
    }
  };

  useEffect(() => {
    fetchActiveQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_URL]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;

    setIsSubmitting(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("No authenticated user");
      const token = await user.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/question/answers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questionId: question?._id,
          answerText: answerText.trim(),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to submit answer");
      }

      await fetchActiveQuestion();
      setAnswerText("");
      addToast("Answer submitted successfully!", "success");
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to submit answer", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      {/* Box */}
      <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xl shadow-rose-50/50">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
          <HelpCircle className="w-7 h-7 text-rose-600" />
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Test Your Knowledge
            </h2>
            <p className="text-xs text-gray-500 font-medium">
              Answer the live Quiz Arena question and win streak points!
            </p>
          </div>
        </div>

        {question ? (
          <div className="space-y-6">
            {/* Question Text */}
            <div className="bg-rose-50/30 rounded-2xl p-5 border border-rose-50">
              <p className="text-gray-800 font-semibold text-base leading-relaxed">
                {question.questionText}
              </p>
            </div>

            {userAnswer ? (
              <div className="space-y-4">
                {/* Submitted Display */}
                <div className="border border-gray-150 rounded-2xl p-4 bg-gray-50 text-sm">
                  <p className="text-gray-500 font-medium">Your answer:</p>
                  <p className="text-gray-800 font-semibold mt-1">
                    {userAnswer.answerText}
                  </p>
                </div>

                {/* Status Grading Card */}
                {userAnswer.isCorrect === null && (
                  <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl p-4 text-sm font-semibold">
                    <Clock className="w-5 h-5 flex-shrink-0 animate-pulse" />
                    <p>
                      Evaluation Pending: An admin will grade your response
                      shortly. Keep checking your streak points!
                    </p>
                  </div>
                )}

                {userAnswer.isCorrect === true && (
                  <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl p-4 text-sm font-semibold">
                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                    <p>
                      Excellent Work! Your answer was correct. You have been
                      awarded <span className="underline">{userAnswer.pointsAwarded} Streak Points</span>.
                    </p>
                  </div>
                )}

                {userAnswer.isCorrect === false && (
                  <div className="flex items-center gap-3 bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl p-4 text-sm font-semibold">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    <p>
                      Incorrect response. Don't worry! Try again with tomorrow's question.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Submission Form */
              <form onSubmit={handleSubmitAnswer} className="space-y-4">
                <textarea
                  required
                  rows={3}
                  value={answerText}
                  maxLength={2000}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write your answer description here..."
                  className="w-full rounded-2xl border border-gray-200 p-4 focus:border-rose-500 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-6 py-3 rounded-full transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {isSubmitting ? "Submitting..." : "Submit Answer"}
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Empty placeholder */
          <div className="text-center py-8">
            <p className="text-gray-500 font-medium">
              No question is live right now. Check back during the next Quiz Arena session!
            </p>
            {canReleaseQuestions && (
              <Link
                to="/quiz-arena"
                className="mt-4 inline-block bg-rose-600 hover:bg-rose-700 text-white font-semibold px-5 py-2.5 rounded-full transition shadow-md"
              >
                Release a Question in Quiz Arena
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
