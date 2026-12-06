import { Timer } from "lucide-react";

type Props = {
  /** From useSecondsLeft. */
  secondsLeft: number;
  /** The question's whole time, to show how much is left. */
  timeLimit: number | null;
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Said by screen readers only when it changes, so not every second. */
function announcement(seconds: number) {
  if (seconds === 0) return "Time's up. Answers are closed.";
  if (seconds <= 10) return "Less than 10 seconds left.";
  if (seconds <= 30) return "Less than 30 seconds left.";
  if (seconds <= 60) return "Less than a minute left.";
  return "";
}

/** Time left to answer a timed question. */
export default function Countdown({ secondsLeft, timeLimit }: Props) {
  const urgent = secondsLeft <= 10;
  const share = timeLimit ? Math.min(1, secondsLeft / timeLimit) : null;

  return (
    <div className="space-y-1.5">
      <div role="timer" className="flex items-center justify-between gap-3">
        <p
          className={`flex items-center gap-1.5 text-sm font-bold ${urgent ? "text-laal-700" : "text-stone-700"}`}
        >
          <Timer aria-hidden="true" className="h-4 w-4" />
          {secondsLeft === 0 ? "Time's up" : "Time left"}
        </p>
        <p
          className={`font-display text-2xl tabular-nums ${urgent ? "text-laal-700" : "text-stone-900"}`}
        >
          {clock(secondsLeft)}
        </p>
      </div>
      {share !== null && (
        <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-stone-200">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-linear motion-reduce:transition-none ${
              urgent ? "bg-laal-600" : "bg-zari-500"
            }`}
            style={{ width: `${share * 100}%` }}
          />
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement(secondsLeft)}
      </p>
    </div>
  );
}
