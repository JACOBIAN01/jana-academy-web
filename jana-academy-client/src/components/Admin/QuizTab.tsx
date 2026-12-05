import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, XCircle, Trophy, Zap } from "lucide-react";
import Logo from "../../assets/logo.png";
import { useUI } from "../../context/UIContext";
import { useDialog } from "../UI/useDialog";

type AnswerItem = {
  _id: string;
  answerText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    photoURL?: string;
    points: number;
  };
};

type QuizTabProps = {
  answers: AnswerItem[];
  onGradeAnswer: (answerId: string, isCorrect: boolean, points: number) => Promise<void>;
};

export default function QuizTab({
  answers,
  onGradeAnswer,
}: QuizTabProps) {
  const { confirm } = useUI();
  // Encapsulated local grading state
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [awardedPoints, setAwardedPoints] = useState(10);
  const titleId = useId();
  const { ref: awardRef, dialogProps: awardProps } = useDialog(gradingId !== null, () => setGradingId(null));

  const handleOpenGradingModal = (answerId: string) => {
    setGradingId(answerId);
    setAwardedPoints(10); // reset default points
  };

  const handleAwardSubmit = async () => {
    if (!gradingId) return;
    try {
      await onGradeAnswer(gradingId, true, awardedPoints);
      setGradingId(null);
    } catch {
      // The dashboard already showed the error; keep the modal open to retry.
    }
  };

  const handleMarkIncorrect = async (answerId: string) => {
    const isConfirmed = await confirm({
      title: "Mark Incorrect?",
      message: "Are you sure you want to mark this answer as incorrect?",
      variant: "warning",
    });
    if (!isConfirmed) return;
    try {
      await onGradeAnswer(answerId, false, 0);
    } catch {
      // The dashboard already showed the error.
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in text-left">
      {/* Where questions come from */}
      <div className="lg:col-span-1 bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4 h-fit">
        <h3 className="text-lg font-bold text-gray-900">
          Releasing Questions
        </h3>
        <p className="text-xs text-gray-500 leading-relaxed font-medium">
          Questions are released from a live Quiz Arena session. This list
          shows the answers submitted to the current live question.
        </p>
        <Link
          to="/quiz-arena"
          className="w-full inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md"
        >
          <Zap className="w-4 h-4" />
          Open Quiz Arena
        </Link>
      </div>

      {/* Answers Directory Column */}
      <div className="lg:col-span-2 bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
        <h3 className="text-lg font-bold text-gray-900 border-b border-gray-50 pb-3">
          Riddle Answers for Grading
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500 pb-3">
                <th className="pb-3 pr-4">User</th>
                <th className="pb-3 pr-4">Answer Text</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {answers.map((ans) => (
                <tr key={ans._id} className="hover:bg-rose-50/10">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={ans.userId?.photoURL || Logo}
                        alt={ans.userId?.name}
                        className="w-8 h-8 rounded-full object-cover border border-rose-100"
                      />
                      <div>
                        <p className="font-bold text-gray-900">
                          {ans.userId?.name || "Deleted User"}
                        </p>
                        <p className="text-xs text-gray-500">
                          Points: {ans.userId?.points || 0}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 pr-4">
                    <p className="font-medium text-gray-800 max-w-sm wrap-break-word">
                      {ans.answerText}
                    </p>
                  </td>
                  <td className="py-4 pr-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                        ans.isCorrect === null
                          ? "bg-amber-100 text-amber-700"
                          : ans.isCorrect === true
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {ans.isCorrect === null
                        ? "Pending"
                        : ans.isCorrect === true
                        ? `Correct (+${ans.pointsAwarded})`
                        : "Incorrect"}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenGradingModal(ans._id)}
                        className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                        title="Mark Correct & Set Points"
                        disabled={ans.isCorrect !== null}
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleMarkIncorrect(ans._id)}
                        className="grid h-10 w-10 place-items-center rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                        title="Mark Incorrect"
                        disabled={ans.isCorrect !== null}
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {answers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-500">
                    No student quiz answers submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Local Modal for Awarding Points */}
      {gradingId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div
            ref={awardRef}
            {...awardProps}
            aria-labelledby={titleId}
            className="bg-white rounded-3xl w-full max-w-xs shadow-2xl p-6 border border-rose-100 text-center space-y-4 outline-none"
          >
            <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
            <div>
              <h3 id={titleId} className="text-lg font-bold text-gray-900">Award Streak Points</h3>
              <p className="text-xs text-gray-500 mt-1">
                Set the score for this correct riddle resolution.
              </p>
            </div>

            <input
              aria-label="Streak points to award"
              type="number"
              min={0}
              max={100}
              step={1}
              value={awardedPoints}
              onChange={(e) => setAwardedPoints(Number(e.target.value))}
              placeholder="E.g. 10"
              className="w-full text-center rounded-xl border border-field py-2.5 font-bold focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-hidden bg-white"
            />

            <div className="flex gap-2">
              <button
                onClick={() => setGradingId(null)}
                className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-xl transition font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAwardSubmit}
                className="w-1/2 bg-rose-600 hover:bg-rose-700 text-white py-2 rounded-xl transition font-semibold shadow-md shadow-rose-100 cursor-pointer"
              >
                Award Points
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
