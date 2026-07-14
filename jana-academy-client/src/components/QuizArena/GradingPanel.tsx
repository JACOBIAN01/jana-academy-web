import { useState } from "react";
import { Check, X, Award, FileText, Star, Clock } from "lucide-react";
import { formatIndianTime, formatDuration } from "../../utils/timeFormatter";
import type { SessionItem } from "./QuizArenaSidebar";
import type { QuestionItem } from "./ActiveQuestionCard";

export type SubmissionItem = {
  _id: string;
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
  onGradeAnswer: (answerId: string, isCorrect: boolean, points: number) => Promise<void>;
}

export default function GradingPanel({
  session,
  question,
  submissions,
  onGradeAnswer,
}: GradingPanelProps) {
  const [filter, setFilter] = useState<"all" | "pending" | "correct" | "incorrect">("all");
  const [gradePoints, setGradePoints] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  if (!session || !question) return null;

  // Filter submissions
  const filteredSubmissions = submissions.filter((sub) => {
    if (filter === "pending") return sub.isCorrect === null;
    if (filter === "correct") return sub.isCorrect === true;
    if (filter === "incorrect") return sub.isCorrect === false;
    return true;
  });

  // Calculate statistics
  const totalSubmissions = submissions.length;
  const correctCount = submissions.filter((s) => s.isCorrect === true).length;
  const incorrectCount = submissions.filter((s) => s.isCorrect === false).length;
  const pendingCount = submissions.filter((s) => s.isCorrect === null).length;

  // Fastest correct submission
  const correctSubmissions = submissions.filter((s) => s.isCorrect === true && s.timeTaken !== undefined);
  const fastestCorrect = correctSubmissions.length > 0
    ? [...correctSubmissions].sort((a, b) => (a.timeTaken || 0) - (b.timeTaken || 0))[0]
    : null;

  const handleGrade = async (answerId: string, isCorrect: boolean) => {
    const points = gradePoints[answerId] !== undefined ? gradePoints[answerId] : 10; // Default 10 points
    setIsSubmitting(answerId);
    try {
      await onGradeAnswer(answerId, isCorrect, points);
    } finally {
      setIsSubmitting(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Total Submissions</span>
          <span className="text-2xl font-black text-gray-800 block mt-1">{totalSubmissions}</span>
        </div>
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Correct</span>
          <span className="text-2xl font-black text-emerald-600 block mt-1">{correctCount}</span>
        </div>
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Incorrect</span>
          <span className="text-2xl font-black text-rose-600 block mt-1">{incorrectCount}</span>
        </div>
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Pending</span>
          <span className="text-2xl font-black text-amber-500 block mt-1">{pendingCount}</span>
        </div>
      </div>

      {/* Fastest Correct Solver */}
      {fastestCorrect && (
        <div className="bg-emerald-50/50 border border-emerald-100/70 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Award className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wider">Fastest Correct Solver</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm font-bold text-gray-800">{fastestCorrect.userId.name}</span>
              <span className="text-xs text-gray-400 font-medium">({formatDuration(fastestCorrect.timeTaken)})</span>
            </div>
          </div>
        </div>
      )}

      {/* Action Bar (Filters + PDF Export) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-150 pb-4">
        {/* Filter Buttons */}
        <div className="flex items-center gap-2 bg-gray-100 p-1.5 rounded-2xl">
          {(["all", "pending", "correct", "incorrect"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                filter === t
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* PDF Export Action */}
        <button
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-900 text-white font-bold px-5 py-2.5 rounded-2xl transition cursor-pointer shadow-md shadow-gray-200"
        >
          <FileText className="w-4 h-4" />
          Export PDF Summary
        </button>
      </div>

      {/* Submissions Stack */}
      <div className="space-y-4">
        {filteredSubmissions.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-gray-200 rounded-2xl bg-gray-50/50 text-sm font-semibold text-gray-400">
            No submissions match the selected filter.
          </div>
        ) : (
          filteredSubmissions.map((sub) => {
            const currentPoints = gradePoints[sub._id] !== undefined ? gradePoints[sub._id] : 10;
            return (
              <div
                key={sub._id}
                className={`bg-white border rounded-3xl p-5 shadow-xs transition-all relative flex flex-col gap-4 ${
                  sub.isCorrect === true
                    ? "border-emerald-100 shadow-emerald-50/20"
                    : sub.isCorrect === false
                    ? "border-rose-100 shadow-rose-50/20"
                    : "border-gray-250/60"
                }`}
              >
                {/* Submission Header Info */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <img
                      src={sub.userId.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${sub.userId.name}`}
                      alt={sub.userId.name}
                      className="w-10 h-10 rounded-full object-cover border border-gray-200"
                    />
                    <div>
                      <span className="text-sm font-bold text-gray-800 block leading-tight">{sub.userId.name}</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">{sub.userId.email}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatIndianTime(sub.createdAt)} IST ({formatDuration(sub.timeTaken)})
                    </span>
                    <span className="text-[10px] text-amber-600 font-bold flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      {sub.userId.points || 0} Total Pts
                    </span>
                  </div>
                </div>

                {/* Submission Answer Body */}
                <div className="p-4 bg-gray-50/70 border border-gray-150/40 rounded-2xl text-sm font-medium text-gray-700 leading-relaxed">
                  {sub.answerText}
                </div>

                {/* Grading Controls */}
                <div className="flex items-center justify-between gap-4 flex-wrap border-t border-gray-100 pt-4 mt-1">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Points to Award:</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={isSubmitting !== null}
                      value={currentPoints}
                      onChange={(e) => setGradePoints({ ...gradePoints, [sub._id]: Number(e.target.value) })}
                      className="w-16 rounded-lg border border-gray-250 px-2 py-1 text-xs font-bold text-center text-gray-800 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleGrade(sub._id, false)}
                      disabled={isSubmitting !== null}
                      className={`flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                        sub.isCorrect === false
                          ? "bg-rose-50 border-rose-200 text-rose-700 font-extrabold shadow-sm"
                          : "border-gray-250/70 text-gray-500 hover:bg-rose-50/50 hover:text-rose-600 hover:border-rose-200"
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                      Incorrect
                    </button>
                    <button
                      onClick={() => handleGrade(sub._id, true)}
                      disabled={isSubmitting !== null}
                      className={`flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                        sub.isCorrect === true
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700 font-extrabold shadow-sm"
                          : "border-gray-250/70 text-gray-500 hover:bg-emerald-50/50 hover:text-emerald-600 hover:border-emerald-200"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {sub.isCorrect === true ? `Corrected (+${sub.pointsAwarded})` : "Correct"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Hidden Printer-Friendly Print Layout Wrapper */}
      <div id="quiz-print-report" className="hidden print:block font-sans text-gray-900 p-8 space-y-6">
        <div className="flex items-center justify-between border-b-2 border-gray-800 pb-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-gray-800">JANA ACADEMY</h1>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Quiz Arena - Session Report</p>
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

        {/* Question Text */}
        <div className="p-4 bg-gray-50/50 border border-gray-150 rounded-2xl space-y-1">
          <span className="text-[10px] text-gray-400 font-extrabold uppercase block">Session Question</span>
          <p className="text-sm font-bold text-gray-800">{question.questionText}</p>
        </div>

        {/* Stats Table */}
        <div className="grid grid-cols-4 gap-4 text-center">
          <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
            <span className="text-[9px] font-bold text-gray-400 uppercase">Joined</span>
            <span className="text-lg font-black block text-gray-800 mt-1">{totalSubmissions}</span>
          </div>
          <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
            <span className="text-[9px] font-bold text-gray-400 uppercase">Correct</span>
            <span className="text-lg font-black block text-emerald-600 mt-1">{correctCount}</span>
          </div>
          <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
            <span className="text-[9px] font-bold text-gray-400 uppercase">Incorrect</span>
            <span className="text-lg font-black block text-rose-600 mt-1">{incorrectCount}</span>
          </div>
          <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
            <span className="text-[9px] font-bold text-gray-400 uppercase">Pending</span>
            <span className="text-lg font-black block text-amber-500 mt-1">{pendingCount}</span>
          </div>
        </div>

        {/* Detailed Leaderboard Table */}
        <div className="space-y-3">
          <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Submissions Ledger</span>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-50 font-bold uppercase text-[10px] text-gray-500">
                <th className="py-2 px-3">Student Name</th>
                <th className="py-2 px-3">Answer Submitted</th>
                <th className="py-2 px-3 text-center">Time Taken</th>
                <th className="py-2 px-3 text-right">Result</th>
                <th className="py-2 px-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr key={s._id} className="border-b border-gray-150">
                  <td className="py-2.5 px-3 font-bold text-gray-800">
                    {s.userId.name}
                    <span className="block text-[9px] font-medium text-gray-400">{s.userId.email}</span>
                  </td>
                  <td className="py-2.5 px-3 text-gray-600 italic">"{s.answerText}"</td>
                  <td className="py-2.5 px-3 text-center text-gray-500 font-mono font-bold">
                    {formatDuration(s.timeTaken)}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-black uppercase text-[9px] ${
                    s.isCorrect === true
                      ? "text-emerald-600"
                      : s.isCorrect === false
                      ? "text-rose-600"
                      : "text-amber-500"
                  }`}>
                    {s.isCorrect === true ? "Correct" : s.isCorrect === false ? "Incorrect" : "Pending"}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-gray-700">
                    {s.isCorrect === true ? `+${s.pointsAwarded}` : "0"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
