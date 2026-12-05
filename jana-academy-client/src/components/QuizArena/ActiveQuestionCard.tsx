import { useId, useState } from "react";
import { HelpCircle, Send, CheckCircle, AlertTriangle, Clock, PlayCircle, PlusCircle } from "lucide-react";
import { formatIndianTime } from "../../utils/timeFormatter";
import type { SessionItem } from "./QuizArenaSidebar";

export type QuestionItem = {
  _id: string;
  questionText: string;
  releasedAt?: string;
  isActive: boolean;
};

export type AnswerItem = {
  _id: string;
  answerText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  timeTaken?: number;
  createdAt?: string;
};

interface ActiveQuestionCardProps {
  session: SessionItem | null;
  question: QuestionItem | null;
  userAnswer: AnswerItem | null;
  isQuizMasterOrAdmin: boolean;
  /** Resolve to true once saved; the typed text is kept when they fail. */
  onReleaseQuestion: (text: string) => Promise<boolean>;
  onSubmitAnswer: (text: string) => Promise<boolean>;
}

export default function ActiveQuestionCard({
  session,
  question,
  userAnswer,
  isQuizMasterOrAdmin,
  onReleaseQuestion,
  onSubmitAnswer,
}: ActiveQuestionCardProps) {
  const fieldId = useId(); // ties each label to its field
  const [newQuestionText, setNewQuestionText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    setIsSubmitting(true);
    try {
      if (await onReleaseQuestion(newQuestionText.trim())) setNewQuestionText("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setIsSubmitting(true);
    try {
      if (await onSubmitAnswer(answerText.trim())) setAnswerText("");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div className="bg-white border border-rose-100 rounded-3xl p-8 text-center shadow-xl shadow-rose-50/50">
        <HelpCircle className="w-12 h-12 text-rose-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-gray-900 mb-2">No Active Quiz Session</h3>
        <p className="text-sm text-gray-500 max-w-sm mx-auto font-medium">
          {isQuizMasterOrAdmin
            ? "Create a new quiz session using the control panel to begin."
            : "Please wait for a Quiz Master to create and launch a new session."}
        </p>
      </div>
    );
  }

  // Only the current session takes new questions; older ones are read-only.
  const canRelease = isQuizMasterOrAdmin && session.isActive && session.status === "Started";
  const isPastSession = !session.isActive;

  return (
    <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xl shadow-rose-50/50 flex flex-col gap-6">
      {/* Session Title Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-5">
        <div className="flex items-center gap-3">
          <PlayCircle className="w-8 h-8 text-rose-600 flex-shrink-0" />
          <div>
            <span className="text-xs text-rose-700 font-extrabold uppercase tracking-wider bg-rose-50 border border-rose-100 px-2.5 py-0.5 rounded-full">
              {isPastSession ? `Past session · ${session.status}` : session.status}
            </span>
            <h2 className="text-xl font-black text-gray-900 mt-1">{session.name}</h2>
          </div>
        </div>

        {session.startTime && (
          <div className="text-right text-xs text-gray-500 font-bold uppercase tracking-wider bg-gray-50 border border-gray-200/50 px-3 py-1.5 rounded-xl">
            Start Time: {formatIndianTime(session.startTime)} IST
          </div>
        )}
      </div>

      {/* Main Core Question Area */}
      {question ? (
        <div className="space-y-6">
          <div className="bg-rose-50/30 border border-rose-50/70 rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 text-xs text-rose-700 font-bold uppercase tracking-wider select-none">
              Released at {formatIndianTime(question.releasedAt)} IST
            </div>
            <p className="text-gray-800 font-bold text-base leading-relaxed mt-2">
              {question.questionText}
            </p>
          </div>

          {/* User Submission Flow */}
          {userAnswer ? (
            <div className="space-y-4">
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50 text-sm relative">
                <span className="text-xs text-gray-500 font-bold uppercase absolute top-3 right-3">
                  Submitted at {formatIndianTime(userAnswer.createdAt)} IST
                </span>
                <p className="text-gray-500 font-bold text-xs uppercase tracking-wider">Your Answer:</p>
                <p className="text-gray-800 font-semibold mt-1 leading-relaxed">
                  {userAnswer.answerText}
                </p>
              </div>

              {/* Status Board */}
              {userAnswer.isCorrect === null && (
                <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl p-4 text-sm font-semibold">
                  <Clock className="w-5 h-5 flex-shrink-0 animate-pulse-brief" />
                  <p>
                    Evaluation Pending: Quiz Master is reviewing your response. Keep checking your points!
                  </p>
                </div>
              )}

              {userAnswer.isCorrect === true && (
                <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl p-4 text-sm font-semibold">
                  <CheckCircle className="w-5 h-5 flex-shrink-0" />
                  <p>
                    Correct Response! You earned <span className="underline">{userAnswer.pointsAwarded} Streak Points</span>.
                  </p>
                </div>
              )}

              {userAnswer.isCorrect === false && (
                <div className="flex items-center gap-3 bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl p-4 text-sm font-semibold">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <p>
                    Incorrect response. Stay motivated and try again in the next round!
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Student Input Form */
            !isQuizMasterOrAdmin && (
              (!isPastSession && session.status === "Started" && question.isActive) ? (
                <form onSubmit={handleSubmitAnswer} className="space-y-4">
                  <textarea
                    aria-label="Your answer"
                    required
                    rows={3}
                    value={answerText}
                    maxLength={2000}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type your detailed response here..."
                    className="w-full rounded-2xl border border-field p-4 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-hidden text-base sm:text-sm text-gray-800 font-medium"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-6 py-3 rounded-full transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {isSubmitting ? "Submitting..." : "Submit Answer"}
                  </button>
                </form>
              ) : (
                <div className="text-center py-6 border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                  <p className="text-sm font-semibold text-gray-500">
                    {!question.isActive
                      ? "Submissions are closed for this archived question."
                      : session.status === "Ended"
                      ? "This session has ended. Submissions are closed."
                      : "Waiting for the Quiz Master to start the session before accepting submissions."}
                  </p>
                </div>
              )
            )
          )}

          {/* Quiz Master: Release Next Question Form */}
          {canRelease && (
            <div className="border-t border-gray-200 pt-5 mt-4">
              <form onSubmit={handleRelease} className="space-y-4 max-w-lg mx-auto text-left">
                <div className="space-y-2">
                  <label htmlFor={`${fieldId}-next-question`} className="block text-sm font-bold text-gray-700">
                    Release Next Question (Archives the current active question)
                  </label>
                  <textarea
                    id={`${fieldId}-next-question`}
                    required
                    rows={3}
                    value={newQuestionText}
                    maxLength={2000}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="Enter the next riddle or question..."
                    className="w-full rounded-2xl border border-field p-4 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-hidden text-base sm:text-sm text-gray-800 font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-full transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  {isSubmitting ? "Releasing..." : "Release Next Question"}
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        /* Empty Question Frame */
        <div className="text-center py-8">
          {isPastSession || session.status === "Ended" ? (
            <div className="py-6 text-center text-sm font-semibold text-gray-500 border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
              No questions were released in this session.
            </div>
          ) : isQuizMasterOrAdmin ? (
            canRelease ? (
              <form onSubmit={handleRelease} className="space-y-4 max-w-lg mx-auto text-left">
                <div className="space-y-2">
                  <label htmlFor={`${fieldId}-first-question`} className="block text-sm font-bold text-gray-700">
                    Release First Question
                  </label>
                  <textarea
                    id={`${fieldId}-first-question`}
                    required
                    rows={4}
                    value={newQuestionText}
                    maxLength={2000}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="Enter the riddle, academic question, or brainteaser to push..."
                    className="w-full rounded-2xl border border-field p-4 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-hidden text-base sm:text-sm text-gray-800 font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-6 py-3 rounded-full transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  {isSubmitting ? "Releasing..." : "Release Question"}
                </button>
              </form>
            ) : (
              <div className="py-6 text-center text-sm font-semibold text-gray-500 border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                You must start the session using the control panel before releasing a question.
              </div>
            )
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Clock className="w-8 h-8 text-rose-300 animate-pulse-brief" />
              <p className="text-gray-500 font-bold text-sm">
                Waiting for the Quiz Master to release today's question. Stay tuned!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
