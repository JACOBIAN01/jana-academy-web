import { formatDuration, formatIndianTime } from "../../utils/timeFormatter";
import { sortQuestions } from "./quizOrder";
import type { QuestionItem, SessionItem, SubmissionItem } from "./types";
import { Check, X, Hourglass } from "lucide-react";

interface SessionPrintReportProps {
  session: SessionItem;
  questions: QuestionItem[];
  answers: SubmissionItem[];
}

/**
 * Printer-friendly scorecard for one session. Render it inside a
 * `hidden print:block` wrapper; it does not need a selected question.
 */
export default function SessionPrintReport({
  session,
  questions,
  answers: sessionAnswers,
}: SessionPrintReportProps) {
  // Questions asked, numbered as in the quiz; drafts never reached players.
  const allQuestions = sortQuestions(questions).filter((q) => q.status !== "draft");
  // Session-wide statistics
  const totalSubmissions = sessionAnswers.length;
  const correctCount = sessionAnswers.filter((s) => s.isCorrect === true).length;
  const incorrectCount = sessionAnswers.filter((s) => s.isCorrect === false).length;
  const pendingCount = sessionAnswers.filter((s) => s.isCorrect === null).length;

  // Group all session answers by student
  const studentScores: Record<string, {
    user: { _id: string; name: string; email: string; points?: number; photoURL?: string };
    answers: Record<string, { isCorrect: boolean | null; timeTaken?: number; pointsAwarded: number }>;
    totalPoints: number;
    /** Seconds spent on correct answers: the leaderboard's tie-breaker. */
    correctTime: number;
    attemptedCount: number;
  }> = {};

  sessionAnswers.forEach((ans) => {
    if (!ans.userId || !ans.questionId) return;
    const uid = ans.userId._id;
    if (!studentScores[uid]) {
      studentScores[uid] = {
        user: ans.userId,
        answers: {},
        totalPoints: 0,
        correctTime: 0,
        attemptedCount: 0,
      };
    }
    studentScores[uid].answers[ans.questionId] = {
      isCorrect: ans.isCorrect,
      timeTaken: ans.timeTaken,
      pointsAwarded: ans.pointsAwarded,
    };
    studentScores[uid].attemptedCount += 1;
    if (ans.isCorrect === true) {
      studentScores[uid].totalPoints += ans.pointsAwarded;
      studentScores[uid].correctTime += ans.timeTaken ?? 0;
    }
  });

  // Ranked as on the leaderboard: points, then less time on correct answers.
  // Players level on both share a rank (1, 1, 3).
  const sorted = Object.values(studentScores).sort(
    (a, b) =>
      b.totalPoints - a.totalPoints || a.correctTime - b.correctTime || a.user._id.localeCompare(b.user._id)
  );
  const rankedStudents = sorted.map((st) => ({
    ...st,
    // The first player level with this one sets the shared rank.
    rank: sorted.findIndex((o) => o.totalPoints === st.totalPoints && o.correctTime === st.correctTime) + 1,
  }));

  return (
    <div id="quiz-print-report" className="font-sans text-stone-900 p-8 space-y-6">
      <div className="flex items-center justify-between border-b-2 border-stone-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-800">JANA ACADEMY</h1>
          <p className="text-sm font-semibold text-stone-500 mt-1">Quiz Arena - Session Scorecard Report</p>
        </div>
        <div className="text-right text-sm font-semibold text-stone-500">
          Exported: {formatIndianTime(new Date())} IST
        </div>
      </div>

      {/* Session Metadata */}
      <div className="grid grid-cols-2 gap-6 bg-stone-50 p-5 rounded-md border border-stone-200">
        <div>
          <span className="text-sm text-stone-500 font-semibold block">Session Details</span>
          <h2 className="text-lg font-bold text-stone-800 mt-1">{session.name}</h2>
          <span className="text-xs text-stone-500 block mt-1">Created by: {session.createdBy?.name || "—"}</span>
        </div>

        <div className="space-y-1">
          <span className="text-sm text-stone-500 font-semibold block">Time Log</span>
          <span className="text-xs text-stone-700 block font-semibold">
            Start Time: {session.startTime ? formatIndianTime(session.startTime) : "N/A"} IST
          </span>
          <span className="text-xs text-stone-700 block font-semibold">
            End Time: {session.endTime ? formatIndianTime(session.endTime) : "N/A"} IST
          </span>
        </div>
      </div>

      {/* Questions Released Directory */}
      <div className="space-y-2.5">
        <span className="text-sm text-stone-500 font-semibold block ">Released Questions Ledger</span>
        <div className="space-y-2 bg-stone-50 p-4 rounded-sm border border-stone-200">
          {allQuestions.map((q, idx) => (
            <div key={q._id} className="text-xs text-stone-700 font-medium">
              <span className="font-bold text-stone-900 mr-2">Q{idx + 1}:</span>
              {q.questionText}
              {q.answer && <span className="block pl-7 text-stone-600">Answer: {q.answer}</span>}
            </div>
          ))}
          {allQuestions.length === 0 && (
            <div className="text-xs text-stone-500">No questions released during this session.</div>
          )}
        </div>
      </div>

      {/* Stats Table */}
      <div className="grid grid-cols-4 gap-4 text-center">
        <div className="border border-stone-200 rounded-sm p-3 bg-stone-50/50">
          <span className="text-sm font-semibold text-stone-500 ">Joined Submissions</span>
          <span className="text-lg font-bold block text-stone-800 mt-1">{totalSubmissions}</span>
        </div>
        <div className="border border-stone-200 rounded-sm p-3 bg-stone-50/50">
          <span className="text-sm font-semibold text-stone-500 ">Correct Grades</span>
          <span className="text-lg font-bold block text-emerald-600 mt-1">{correctCount}</span>
        </div>
        <div className="border border-stone-200 rounded-sm p-3 bg-stone-50/50">
          <span className="text-sm font-semibold text-stone-500 ">Incorrect Grades</span>
          <span className="text-lg font-bold block text-laal-600 mt-1">{incorrectCount}</span>
        </div>
        <div className="border border-stone-200 rounded-sm p-3 bg-stone-50/50">
          <span className="text-sm font-semibold text-stone-500 ">Pending Review</span>
          <span className="text-lg font-bold block text-amber-700 mt-1">{pendingCount}</span>
        </div>
      </div>

      {/* Detailed Scoreboard Table */}
      <div className="space-y-3">
        <span className="text-sm text-stone-500 font-semibold block ">Session Scoreboard Matrix</span>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-stone-800 bg-stone-50 font-semibold text-sm text-stone-500">
              <th className="py-2 px-3">Rank</th>
              <th className="py-2 px-3">Student Name</th>
              {allQuestions.map((q, idx) => (
                <th key={q._id} className="py-2 px-3 text-center">Q{idx + 1}</th>
              ))}
              <th className="py-2 px-3 text-right">Total Score</th>
            </tr>
          </thead>
          <tbody>
            {rankedStudents.map((st) => (
              <tr key={st.user._id} className="border-b border-stone-200">
                <td className="py-2.5 px-3 font-bold text-stone-800">#{st.rank}</td>
                <td className="py-2.5 px-3 font-bold text-stone-800">
                  {st.user.name}
                  <span className="block text-xs font-medium text-stone-500">{st.user.email}</span>
                </td>
                {allQuestions.map((q) => {
                  const ans = st.answers[q._id];
                  if (!ans) return <td key={q._id} className="py-2.5 px-3 text-center text-stone-300">-</td>;
                  return (
                    <td key={q._id} className={`py-2.5 px-3 text-center font-bold text-xs ${
                      ans.isCorrect === true
                        ? "text-emerald-600"
                        : ans.isCorrect === false
                        ? "text-laal-600"
                        : "text-amber-700"
                    }`}>
                      {ans.isCorrect === true ? (
                        <span className="inline-flex items-center gap-1">
                          <Check aria-hidden="true" className="h-3.5 w-3.5" />
                          <span className="sr-only">Correct, </span>({ans.pointsAwarded}p)
                        </span>
                      ) : ans.isCorrect === false ? (
                        <span className="inline-flex items-center">
                          <X aria-hidden="true" className="h-3.5 w-3.5" />
                          <span className="sr-only">Incorrect</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center">
                          <Hourglass aria-hidden="true" className="h-3.5 w-3.5" />
                          <span className="sr-only">Pending</span>
                        </span>
                      )}
                      {typeof ans.timeTaken === "number" && (
                        <span className="block text-xs font-medium text-stone-500">{formatDuration(ans.timeTaken)}</span>
                      )}
                    </td>
                  );
                })}
                <td className="py-2.5 px-3 text-right font-bold text-stone-800">
                  {st.totalPoints} pts
                </td>
              </tr>
            ))}
            {rankedStudents.length === 0 && (
              <tr>
                <td colSpan={allQuestions.length + 3} className="py-6 text-center text-stone-500 font-semibold">
                  No student submissions registered in this session.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
