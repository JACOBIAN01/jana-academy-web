import { Link } from "react-router-dom";
import { Gauge } from "lucide-react";

/** Quizzes are run and marked in Quiz Arena; this tab points there. */
export default function QuizTab() {
  return (
    <section className="max-w-2xl space-y-4 rounded-md border border-stone-200 bg-white p-6 text-left animate-fade-in">
      <h2 className="font-display text-2xl text-stone-900">Quizzes are run in Quiz Arena</h2>
      <p className="text-stone-700">
        Write a quiz's questions, open them one by one, and mark answers in Quiz Arena's control room. The same answer
        from many players is marked in one go, and answers matching the answer key are suggested as correct.
      </p>
      <Link
        to="/quiz-arena"
        className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-laal-600 px-5 font-semibold text-white transition hover:bg-laal-700"
      >
        <Gauge aria-hidden="true" className="h-4 w-4" />
        Open Quiz Arena
      </Link>
    </section>
  );
}
