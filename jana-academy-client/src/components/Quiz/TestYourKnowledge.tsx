import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HelpCircle, Send, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { useUI } from "../../context/UIContext";
import { api, errorMessage } from "../../utils/api";
import GoogleSignIn from "../Auth/GoogleSignIn";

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
  const { role, user, loading } = useAuth();
  const { addToast } = useUI();
  const [question, setQuestion] = useState<QuestionItem>(null);
  const [userAnswer, setUserAnswer] = useState<AnswerItem>(null);
  const [answerText, setAnswerText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canReleaseQuestions = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";

  const fetchActiveQuestion = async () => {
    const data = await api<{ question: QuestionItem; userAnswer: AnswerItem }>("/question/active");
    setQuestion(data.question);
    setUserAnswer(data.userAnswer);
  };

  // Home is public, but the live question is for members: wait for Firebase
  // to restore the session, and load again when a different user signs in.
  useEffect(() => {
    if (loading || !user) return;
    let ignore = false;
    api<{ question: QuestionItem; userAnswer: AnswerItem }>("/question/active")
      .then((data) => {
        if (ignore) return;
        setQuestion(data.question);
        setUserAnswer(data.userAnswer);
      })
      .catch((err) => console.error("Failed to load live question:", err));
    return () => {
      ignore = true;
    };
  }, [loading, user]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;

    setIsSubmitting(true);
    try {
      await api("/question/answers", {
        method: "POST",
        body: { questionId: question?._id, answerText: answerText.trim() },
      });
      setAnswerText("");
      addToast("Answer submitted successfully!", "success");
      await fetchActiveQuestion().catch((err) =>
        console.error("Failed to refresh live question:", err)
      );
    } catch (err) {
      addToast(errorMessage(err, "Failed to submit answer"), "error");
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

        {!user ? (
          !loading && (
            <div className="text-center py-6 space-y-4">
              <p className="text-gray-600 font-medium">
                Sign in to see the live question and answer it for streak points.
              </p>
              <GoogleSignIn compact />
            </div>
          )
        ) : question ? (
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
                <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50 text-sm">
                  <p className="text-gray-500 font-medium">Your answer:</p>
                  <p className="text-gray-800 font-semibold mt-1">
                    {userAnswer.answerText}
                  </p>
                </div>

                {/* Status Grading Card */}
                {userAnswer.isCorrect === null && (
                  <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl p-4 text-sm font-semibold">
                    <Clock className="w-5 h-5 flex-shrink-0 animate-pulse-brief" />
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
            ) : canReleaseQuestions ? (
              /* Staff grade answers in Quiz Arena instead of submitting one */
              <div className="text-center py-4">
                <Link
                  to="/quiz-arena"
                  className="inline-block bg-rose-600 hover:bg-rose-700 text-white font-semibold px-5 py-2.5 rounded-full transition shadow-md"
                >
                  Grade answers in Quiz Arena
                </Link>
              </div>
            ) : (
              /* Submission Form */
              <form onSubmit={handleSubmitAnswer} className="space-y-4">
                <textarea
                  aria-label="Your answer"
                  required
                  rows={3}
                  value={answerText}
                  maxLength={2000}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write your answer description here..."
                  className="w-full rounded-2xl border border-field p-4 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-hidden text-base sm:text-sm text-gray-800"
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
