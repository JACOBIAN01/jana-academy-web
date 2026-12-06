import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Send, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { useUI } from "../../context/UIContext";
import { api, errorMessage, serverUrl } from "../../utils/api";
import Paar from "../UI/Paar";
import Kantha from "../UI/Kantha";
import GoogleSignIn from "../Auth/GoogleSignIn";
import Countdown from "../QuizArena/Countdown";
import OptionList from "../QuizArena/OptionList";
import { useSecondsLeft } from "../QuizArena/useSecondsLeft";
import { noteServerTime } from "../QuizArena/serverClock";
import { optionLetter } from "../QuizArena/quizOrder";

type QuestionItem = {
  _id: string;
  questionText: string;
  type: "text" | "choice";
  status: "open" | "closed" | "revealed";
  /** A choice question's options. */
  options: string[];
  timeLimit: number | null;
  closesAt: string | null;
  image: string | null;
  imageAlt: string;
  /** Only once revealed. */
  answer?: string;
  explanation?: string;
  correctOption?: number | null;
  choiceCounts?: number[] | null;
} | null;

type AnswerItem = {
  _id: string;
  answerText: string;
  choice?: number | null;
  isCorrect: boolean | null;
  pointsAwarded: number;
} | null;

type ActiveQuestion = { question: QuestionItem; userAnswer: AnswerItem; serverTime?: number };

export default function TestYourKnowledge() {
  const { role, user, loading } = useAuth();
  const { addToast } = useUI();
  const [question, setQuestion] = useState<QuestionItem>(null);
  const [userAnswer, setUserAnswer] = useState<AnswerItem>(null);
  const [answerText, setAnswerText] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const secondsLeft = useSecondsLeft(question?.status === "open" ? question.closesAt : null);
  const timeUp = secondsLeft === 0;
  const choice = question?.type === "choice";

  const canReleaseQuestions = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";

  const fetchActiveQuestion = async () => {
    const data = await api<ActiveQuestion>("/question/active");
    noteServerTime(data.serverTime);
    setQuestion(data.question);
    setUserAnswer(data.userAnswer);
  };

  // Home is public, but the live question is for members: wait for Firebase
  // to restore the session, and load again when a different user signs in.
  useEffect(() => {
    if (loading || !user) return;
    let latest = 0;
    let ignore = false;
    const load = () => {
      const request = ++latest;
      api<ActiveQuestion>("/question/active")
        .then((data) => {
          noteServerTime(data.serverTime);
          if (ignore || request !== latest) return;
          setQuestion(data.question);
          setUserAnswer(data.userAnswer);
        })
        .catch((err) => console.error("Failed to load live question:", err));
    };
    load();
    // This box doesn't follow the quiz live, so catch up whenever the player
    // comes back to the tab: the question may have closed or been revealed.
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ignore = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loading, user]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (timeUp || (choice ? picked === null : !answerText.trim())) return;

    setIsSubmitting(true);
    try {
      await api("/question/answers", {
        method: "POST",
        body: { questionId: question?._id, ...(choice ? { choice: picked } : { answerText: answerText.trim() }) },
      });
      setAnswerText("");
      setPicked(null);
      addToast("Answer sent.", "success");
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
              Answer the live Quiz Arena question and win points.
            </p>
          </div>

          {!user ? (
            !loading && (
              <div className="text-center py-6 space-y-4">
                <p className="text-stone-600 font-medium">
                  Sign in to see the live question and answer it for points.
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
                {question.image && (
                  <img
                    src={serverUrl(question.image)}
                    alt={question.imageAlt || "Picture for this question"}
                    loading="lazy"
                    className="mt-4 max-h-[40vh] w-auto max-w-full rounded-sm border border-stone-200 bg-white object-contain"
                  />
                )}
              </div>

              {secondsLeft !== null && <Countdown secondsLeft={secondsLeft} timeLimit={question.timeLimit} />}

              {choice && question.status === "revealed" ? (
                <div className="space-y-2">
                  <OptionList
                    options={question.options}
                    correctOption={question.correctOption}
                    counts={question.choiceCounts}
                    picked={userAnswer?.choice}
                  />
                  {question.explanation && (
                    <p className="whitespace-pre-line text-sm text-stone-700">{question.explanation}</p>
                  )}
                </div>
              ) : question.status === "revealed" && (
                <div className="rounded-sm border-2 border-zari-500 bg-zari-50 px-5 py-4">
                  <p className="text-sm font-semibold text-zari-800">Answer</p>
                  <p className="mt-1 whitespace-pre-line font-display text-xl text-stone-900">{question.answer}</p>
                  {question.explanation && (
                    <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{question.explanation}</p>
                  )}
                </div>
              )}

              {userAnswer ? (
                <div className="space-y-4">
                  {/* Submitted Display */}
                  <div className="border border-stone-200 rounded-sm p-4 bg-stone-50 text-sm">
                    <p className="text-stone-500 font-medium">Your answer:</p>
                    <p className="text-stone-800 font-semibold mt-1">
                      {typeof userAnswer.choice === "number" && (
                        <span className="font-display">{optionLetter(userAnswer.choice)}. </span>
                      )}
                      {userAnswer.answerText}
                    </p>
                  </div>

                  {/* Status Grading Card */}
                  {userAnswer.isCorrect === null && (
                    <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-sm p-4 text-sm font-semibold">
                      <Clock className="w-5 h-5 flex-shrink-0 animate-pulse-brief" />
                      <p>
                        {question.status === "revealed"
                          ? "Your answer hasn't been marked yet. Your result appears here when it is."
                          : "Answer sent. Your result shows once the answer is revealed."}
                      </p>
                    </div>
                  )}

                  {userAnswer.isCorrect === true && (
                    <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-sm p-4 text-sm font-semibold">
                      <CheckCircle className="w-5 h-5 flex-shrink-0" />
                      <p>Correct! You earned {userAnswer.pointsAwarded} points.</p>
                    </div>
                  )}

                  {userAnswer.isCorrect === false && (
                    <div className="flex items-center gap-3 bg-laal-50 border border-laal-200 text-laal-800 rounded-sm p-4 text-sm font-semibold">
                      <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                      <p>Not this time. Try the next question!</p>
                    </div>
                  )}
                </div>
              ) : canReleaseQuestions ? (
                /* Staff mark answers in Quiz Arena instead of sending one */
                <div className="text-center py-4">
                  <Link
                    to="/quiz-arena"
                    className="inline-block bg-laal-600 hover:bg-laal-700 text-white font-semibold px-5 py-2.5 rounded-sm transition"
                  >
                    Mark answers in Quiz Arena
                  </Link>
                </div>
              ) : question.status !== "open" || timeUp ? (
                <p className="text-sm font-semibold text-stone-600">
                  {question.status !== "revealed"
                    ? "Answers are closed for this question. The answer will be revealed soon."
                    : "You didn't answer this one. Watch for the next question!"}
                </p>
              ) : (
                /* Submission Form */
                <form onSubmit={handleSubmitAnswer} className="space-y-4">
                  {choice ? (
                    <fieldset className="space-y-2" aria-describedby="tyk-answer-hint">
                      <legend className="mb-2 text-sm font-bold text-stone-800">Pick your answer</legend>
                      {question.options.map((option, index) => (
                        <label
                          key={index}
                          className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-sm border px-3 py-2.5 transition has-focus-visible:ring-2 has-focus-visible:ring-laal-500 ${
                            picked === index ? "border-laal-600 bg-laal-50" : "border-stone-200 bg-white hover:border-laal-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name="tyk-choice"
                            checked={picked === index}
                            onChange={() => setPicked(index)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-base ${
                              picked === index ? "bg-laal-600 text-white" : "bg-stone-100 text-stone-700"
                            }`}
                          >
                            {optionLetter(index)}
                          </span>
                          <span className="min-w-0 flex-1 text-base text-stone-900 wrap-break-word">{option}</span>
                        </label>
                      ))}
                    </fieldset>
                  ) : (
                    <textarea
                      aria-label="Your answer"
                      required
                      rows={3}
                      value={answerText}
                      maxLength={2000}
                      onChange={(e) => setAnswerText(e.target.value)}
                      aria-describedby="tyk-answer-hint"
                      className="khata w-full rounded-sm border border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden text-base sm:text-sm leading-7 text-stone-800"
                    />
                  )}
                  <p id="tyk-answer-hint" className="text-sm text-stone-600">
                    You can send one answer. It can't be changed after you send it.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting || (choice && picked === null)}
                    className="inline-flex items-center gap-2 bg-laal-600 hover:bg-laal-700 text-white font-semibold px-6 py-3 rounded-sm transition disabled:bg-laal-300 cursor-pointer"
                  >
                    <Send aria-hidden="true" className="w-4 h-4" />
                    {isSubmitting ? "Sending..." : "Send answer"}
                  </button>
                </form>
              )}

              {!canReleaseQuestions && question.status !== "revealed" && (
                <p className="text-sm text-stone-600">
                  <Link to="/quiz-arena" className="font-semibold text-laal-700 underline underline-offset-2 hover:text-laal-800">
                    Follow the quiz live in Quiz Arena
                  </Link>{" "}
                  to see the answer the moment it's revealed.
                </p>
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
                  Open a question in Quiz Arena
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
