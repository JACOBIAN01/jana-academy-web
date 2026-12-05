import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Send, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { useUI } from "../../context/UIContext";
import { api, errorMessage } from "../../utils/api";
import Paar from "../UI/Paar";
import Kantha from "../UI/Kantha";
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
      <div className="overflow-hidden rounded-md border border-stone-200 bg-white">
        <Paar />
        <div className="p-6 md:p-8">
          <div className="mb-6">
            <h2 className="text-3xl text-stone-900">
              Test Your Knowledge
            </h2>
            <Kantha className="mt-2 w-20" />
            <p className="mt-2 text-sm text-stone-600">
              Answer the live Quiz Arena question and win streak points!
            </p>
          </div>

          {!user ? (
            !loading && (
              <div className="text-center py-6 space-y-4">
                <p className="text-stone-600 font-medium">
                  Sign in to see the live question and answer it for streak points.
                </p>
                <GoogleSignIn compact />
              </div>
            )
          ) : question ? (
            <div className="space-y-6">
              {/* Question Text */}
              <div className="rounded-sm border-l-4 border-laal-600 bg-laal-50 p-5">
                <p className="font-display text-xl leading-relaxed text-stone-900">
                  {question.questionText}
                </p>
              </div>

              {userAnswer ? (
                <div className="space-y-4">
                  {/* Submitted Display */}
                  <div className="border border-stone-200 rounded-sm p-4 bg-stone-50 text-sm">
                    <p className="text-stone-500 font-medium">Your answer:</p>
                    <p className="text-stone-800 font-semibold mt-1">
                      {userAnswer.answerText}
                    </p>
                  </div>

                  {/* Status Grading Card */}
                  {userAnswer.isCorrect === null && (
                    <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-sm p-4 text-sm font-semibold">
                      <Clock className="w-5 h-5 flex-shrink-0 animate-pulse-brief" />
                      <p>
                        Evaluation Pending: An admin will grade your response
                        shortly. Keep checking your streak points!
                      </p>
                    </div>
                  )}

                  {userAnswer.isCorrect === true && (
                    <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-sm p-4 text-sm font-semibold">
                      <CheckCircle className="w-5 h-5 flex-shrink-0" />
                      <p>
                        Excellent Work! Your answer was correct. You have been
                        awarded <span className="underline">{userAnswer.pointsAwarded} Streak Points</span>.
                      </p>
                    </div>
                  )}

                  {userAnswer.isCorrect === false && (
                    <div className="flex items-center gap-3 bg-laal-50 border border-laal-200 text-laal-800 rounded-sm p-4 text-sm font-semibold">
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
                    className="inline-block bg-laal-600 hover:bg-laal-700 text-white font-semibold px-5 py-2.5 rounded-sm transition"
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
                    className="khata w-full rounded-sm border border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden text-base sm:text-sm leading-7 text-stone-800"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 bg-laal-600 hover:bg-laal-700 text-white font-semibold px-6 py-3 rounded-sm transition disabled:bg-laal-300 cursor-pointer"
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
              <p className="text-stone-500 font-medium">
                No question is live right now. Check back during the next Quiz Arena session!
              </p>
              {canReleaseQuestions && (
                <Link
                  to="/quiz-arena"
                  className="mt-4 inline-block bg-laal-600 hover:bg-laal-700 text-white font-semibold px-5 py-2.5 rounded-sm transition"
                >
                  Release a Question in Quiz Arena
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
