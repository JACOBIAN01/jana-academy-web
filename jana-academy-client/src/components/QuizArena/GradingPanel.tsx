import { useState } from "react";
import { Check, X } from "lucide-react";
import { formatDuration, formatIndianTime } from "../../utils/timeFormatter";
import type { SessionItem } from "./QuizArenaSidebar";
import type { QuestionItem } from "./ActiveQuestionCard";

export type SubmissionItem = {
  _id: string;
  questionId?: string;
  answerText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  timeTaken?: number;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    photoURL?: string;
    points?: number;
  };
};

interface GradingPanelProps {
  session: SessionItem | null;
  question: QuestionItem | null;
  submissions: SubmissionItem[];
  allQuestions?: QuestionItem[];
  sessionAnswers?: SubmissionItem[];
  filter: "all" | "pending" | "correct" | "incorrect";
  onGradeAnswer: (answerId: string, isCorrect: boolean, points: number) => Promise<void>;
}

export default function GradingPanel({
  session,
  question,
  submissions,
  allQuestions = [],
  sessionAnswers = [],
  filter,
  onGradeAnswer,
}: GradingPanelProps) {
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  if (!session || !question) return null;

  // Filter submissions (for the selected question)
  const filteredSubmissions = submissions.filter((sub) => {
    if (filter === "pending") return sub.isCorrect === null;
    if (filter === "correct") return sub.isCorrect === true;
    if (filter === "incorrect") return sub.isCorrect === false;
    return true;
  });

  // Calculate overall session-wide statistics
  const answersForStats = sessionAnswers.length > 0 ? sessionAnswers : submissions;
  const totalSubmissions = answersForStats.length;
  const correctCount = answersForStats.filter((s) => s.isCorrect === true).length;
  const incorrectCount = answersForStats.filter((s) => s.isCorrect === false).length;
  const pendingCount = answersForStats.filter((s) => s.isCorrect === null).length;



  const handleGrade = async (answerId: string, isCorrect: boolean) => {
    setIsSubmitting(answerId);
    try {
      await onGradeAnswer(answerId, isCorrect, 10);
    } finally {
      setIsSubmitting(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* Submissions Table */}
      <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs">
        {/* Table header */}
        <div className="grid grid-cols-[1fr_2fr_auto_auto] gap-0 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Student</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Answer</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 text-center px-3">Time</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 text-right">Grade</span>
        </div>

        {/* Scrollable rows */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-10 text-sm font-semibold text-gray-400">
              No submissions match the selected filter.
            </div>
          ) : (
            filteredSubmissions.map((sub) => (
              <div
                key={sub._id}
                className={`grid grid-cols-[1fr_2fr_auto_auto] gap-0 items-center px-4 py-3 transition-colors ${
                  sub.isCorrect === true
                    ? "bg-emerald-50/30"
                    : sub.isCorrect === false
                    ? "bg-rose-50/30"
                    : "hover:bg-gray-50/60"
                }`}
              >
                {/* Student */}
                <div className="min-w-0 pr-3">
                  <span className="text-xs font-bold text-gray-800 block truncate">{sub.userId.name}</span>
                  <span className="text-[10px] text-gray-400 block truncate">{sub.userId.email}</span>
                </div>

                {/* Answer */}
                <div className="min-w-0 pr-3">
                  <p className="text-xs text-gray-700 font-medium line-clamp-2 leading-relaxed">{sub.answerText}</p>
                </div>

                {/* Submission time */}
                <div className="text-center px-3 shrink-0">
                  <span className="text-[10px] text-gray-500 font-bold whitespace-nowrap">
                    {formatIndianTime(sub.createdAt)}
                  </span>
                  {typeof sub.timeTaken === "number" && (
                    <span className="text-[10px] text-gray-400 font-semibold whitespace-nowrap block">
                      in {formatDuration(sub.timeTaken)}
                    </span>
                  )}
                </div>

                {/* Grade actions */}
                <div className="flex items-center gap-1.5 shrink-0 justify-end">
                  <button
                    onClick={() => handleGrade(sub._id, false)}
                    disabled={isSubmitting !== null}
                    title="Mark Incorrect"
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                      sub.isCorrect === false
                        ? "bg-rose-100 border-rose-300 text-rose-700"
                        : "border-gray-200 text-gray-400 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleGrade(sub._id, true)}
                    disabled={isSubmitting !== null}
                    title="Mark Correct"
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                      sub.isCorrect === true
                        ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                        : "border-gray-200 text-gray-400 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Hidden Printer-Friendly Print Layout Wrapper */}
      {(() => {
        // Group all session answers by student
        const studentScores: Record<string, {
          user: { _id: string; name: string; email: string; points?: number; photoURL?: string };
          answers: Record<string, { isCorrect: boolean | null; timeTaken?: number; pointsAwarded: number }>;
          totalPoints: number;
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
          }
        });

        const rankedStudents = Object.values(studentScores).sort((a, b) => b.totalPoints - a.totalPoints);

        return (
          <div id="quiz-print-report" className="hidden print:block font-sans text-gray-900 p-8 space-y-6">
            <div className="flex items-center justify-between border-b-2 border-gray-800 pb-4">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-gray-800">JANA ACADEMY</h1>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Quiz Arena - Session Scorecard Report</p>
              </div>
              <div className="text-right text-[10px] font-bold uppercase text-gray-400">
                Exported: {formatIndianTime(new Date())} IST
              </div>
            </div>

            {/* Session Metadata */}
            <div className="grid grid-cols-2 gap-6 bg-gray-50 p-5 rounded-2xl border border-gray-150">
              <div>
                <span className="text-[10px] text-gray-400 font-extrabold uppercase block">Session Details</span>
                <h2 className="text-lg font-bold text-gray-800 mt-1">{session.name}</h2>
                <span className="text-xs text-gray-400 block mt-1">Created by: {session.createdBy.name}</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-extrabold uppercase block">Time Log</span>
                <span className="text-xs text-gray-700 block font-semibold">
                  Start Time: {session.startTime ? formatIndianTime(session.startTime) : "N/A"} IST
                </span>
                <span className="text-xs text-gray-700 block font-semibold">
                  End Time: {session.endTime ? formatIndianTime(session.endTime) : "N/A"} IST
                </span>
              </div>
            </div>

            {/* Questions Released Directory */}
            <div className="space-y-2.5">
              <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Released Questions Ledger</span>
              <div className="space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-150">
                {allQuestions.map((q, idx) => (
                  <div key={q._id} className="text-xs text-gray-750 font-medium">
                    <span className="font-bold text-gray-900 mr-2">Q{allQuestions.length - idx}:</span>
                    {q.questionText}
                  </div>
                ))}
                {allQuestions.length === 0 && (
                  <div className="text-xs text-gray-400">No questions released during this session.</div>
                )}
              </div>
            </div>

            {/* Stats Table */}
            <div className="grid grid-cols-4 gap-4 text-center">
              <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
                <span className="text-[9px] font-bold text-gray-400 uppercase">Joined Submissions</span>
                <span className="text-lg font-black block text-gray-800 mt-1">{totalSubmissions}</span>
              </div>
              <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
                <span className="text-[9px] font-bold text-gray-400 uppercase">Correct Grades</span>
                <span className="text-lg font-black block text-emerald-600 mt-1">{correctCount}</span>
              </div>
              <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
                <span className="text-[9px] font-bold text-gray-400 uppercase">Incorrect Grades</span>
                <span className="text-lg font-black block text-rose-600 mt-1">{incorrectCount}</span>
              </div>
              <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
                <span className="text-[9px] font-bold text-gray-400 uppercase">Pending Review</span>
                <span className="text-lg font-black block text-amber-500 mt-1">{pendingCount}</span>
              </div>
            </div>

            {/* Detailed Scoreboard Table */}
            <div className="space-y-3">
              <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Session Scoreboard Matrix</span>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-50 font-bold uppercase text-[10px] text-gray-500">
                    <th className="py-2 px-3">Rank</th>
                    <th className="py-2 px-3">Student Name</th>
                    {allQuestions.map((q, idx) => (
                      <th key={q._id} className="py-2 px-3 text-center">Q{allQuestions.length - idx}</th>
                    ))}
                    <th className="py-2 px-3 text-right">Total Score</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedStudents.map((st, sIdx) => (
                    <tr key={st.user._id} className="border-b border-gray-150">
                      <td className="py-2.5 px-3 font-bold text-gray-800">#{sIdx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-gray-800">
                        {st.user.name}
                        <span className="block text-[9px] font-medium text-gray-400">{st.user.email}</span>
                      </td>
                      {allQuestions.map((q) => {
                        const ans = st.answers[q._id];
                        if (!ans) return <td key={q._id} className="py-2.5 px-3 text-center text-gray-300">-</td>;
                        return (
                          <td key={q._id} className={`py-2.5 px-3 text-center font-bold text-xs ${
                            ans.isCorrect === true
                              ? "text-emerald-600"
                              : ans.isCorrect === false
                              ? "text-rose-600"
                              : "text-amber-500"
                          }`}>
                            {ans.isCorrect === true ? `✅ (${ans.pointsAwarded}p)` : ans.isCorrect === false ? "❌" : "⏳"}
                            {typeof ans.timeTaken === "number" && (
                              <span className="block text-[9px] font-medium text-gray-400">{formatDuration(ans.timeTaken)}</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-black text-gray-800">
                        {st.totalPoints} pts
                      </td>
                    </tr>
                  ))}
                  {rankedStudents.length === 0 && (
                    <tr>
                      <td colSpan={allQuestions.length + 3} className="py-6 text-center text-gray-400 font-semibold">
                        No student submissions registered in this session.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
