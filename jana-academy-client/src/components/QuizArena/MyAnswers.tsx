import QuestionSlate from "./QuestionSlate";
import AnswerResult from "./AnswerResult";
import OptionList from "./OptionList";
import { optionLetter, sortQuestions } from "./quizOrder";
import type { MyAnswer, QuestionItem, SessionItem } from "./types";

type Props = {
  session: SessionItem;
  questions: QuestionItem[];
  myAnswers: MyAnswer[];
};

/** Every question asked in one quiz, with the player's answer and result. */
export default function MyAnswers({ session, questions, myAnswers }: Props) {
  const ordered = sortQuestions(questions);
  if (ordered.length === 0) {
    return (
      <p className="rounded-md border border-stone-200 bg-white px-6 py-10 text-center text-sm text-stone-600">
        No questions have been asked in this quiz yet.
      </p>
    );
  }

  const byQuestion = new Map(myAnswers.map((a) => [a.questionId, a]));
  const correct = myAnswers.filter((a) => a.isCorrect === true);
  const points = correct.reduce((sum, a) => sum + a.pointsAwarded, 0);
  const ended = session.status === "Ended";

  return (
    <div className="space-y-5">
      <p className="rounded-md border border-stone-200 bg-white px-5 py-4 text-stone-800">
        You answered {myAnswers.length} of {ordered.length} questions
        {correct.length > 0 && (
          <>
            {" "}and scored <strong className="font-display text-lg">{points} points</strong> from {correct.length}{" "}
            correct {correct.length === 1 ? "answer" : "answers"}
          </>
        )}
        .
      </p>

      <ol className="space-y-5">
        {ordered.map((question, index) => {
          const mine = byQuestion.get(question._id);
          // Marks show at the reveal, or for every question once the quiz ends.
          const marksShown = question.status === "revealed" || ended;
          return (
            <li key={question._id} className="space-y-3 rounded-md border border-stone-200 bg-white p-4 sm:p-5">
              <QuestionSlate
                number={index + 1}
                // Questions never asked before the quiz ended don't count.
                total={ended ? ordered.length : (session.totalQuestions ?? ordered.length)}
                points={question.points}
                questionText={question.questionText}
                image={question.image}
                imageAlt={question.imageAlt}
              />
              {question.type === "choice" && question.status === "revealed" ? (
                <div className="space-y-2">
                  <OptionList
                    options={question.options}
                    correctOption={question.correctOption}
                    counts={question.choiceCounts}
                    picked={mine?.choice}
                  />
                  {question.explanation && (
                    <p className="whitespace-pre-line text-sm text-stone-700">{question.explanation}</p>
                  )}
                </div>
              ) : question.status === "revealed" && (
                <div className="rounded-sm border-2 border-zari-500 bg-zari-50 px-4 py-3">
                  <p className="text-sm font-semibold text-zari-800">Answer</p>
                  <p className="mt-0.5 whitespace-pre-line font-display text-lg text-stone-900">{question.answer}</p>
                  {question.explanation && (
                    <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{question.explanation}</p>
                  )}
                </div>
              )}
              {mine && !(question.type === "choice" && question.status === "revealed") && (
                <div>
                  <p className="text-sm font-semibold text-stone-600">Your answer</p>
                  <p className="mt-0.5 whitespace-pre-line font-semibold text-stone-900">
                    {typeof mine.choice === "number" && <span className="font-display">{optionLetter(mine.choice)}. </span>}
                    {mine.answerText}
                  </p>
                </div>
              )}
              {marksShown ? (
                <AnswerResult answer={mine} />
              ) : question.status === "open" ? (
                <p className="text-sm text-stone-600">
                  {mine ? "Sent. Results come when the answer is revealed." : "Taking answers now: answer it on the Live quiz tab."}
                </p>
              ) : (
                <p className="text-sm text-stone-600">
                  {mine ? "Results come when the answer is revealed." : "You didn't answer this one."}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
