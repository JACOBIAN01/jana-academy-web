import UserPhoto from "../UI/UserPhoto";
import PlaceMedal from "../UI/PlaceMedal";
import { formatDuration } from "../../utils/timeFormatter";
import { useLeaderboard } from "./useLeaderboard";
import type { Leaderboard as LeaderboardData, LeaderboardRow } from "./types";

type ViewProps = {
  /** The standings, or null while they load. */
  data: LeaderboardData | null;
  failed: boolean;
  retry: () => void;
  /** The signed-in player, marked "You" in the list. */
  currentUserId?: string;
  /** The top five and the current player, for the reveal screen. */
  compact?: boolean;
  title: string;
};

type Props = Omit<ViewProps, "data" | "failed" | "retry"> & {
  sessionId: string | null;
  /** Reload when this changes (useQuizArena's leaderboardVersion). */
  version: number;
};

const COMPACT_ROWS = 5;

function Row({ row, isYou }: { row: LeaderboardRow; isYou: boolean }) {
  return (
    <li
      className={`grid grid-cols-[2.5rem_2rem_1fr_auto] items-center gap-3 px-4 py-2.5 ${
        isYou ? "bg-zari-50" : ""
      }`}
    >
      <span className="flex items-center gap-1 text-sm font-bold tabular-nums text-stone-700">
        {row.rank <= 3 && <PlaceMedal place={row.rank as 1 | 2 | 3} />}
        <span>
          <span className="sr-only">Rank </span>
          {row.rank}
        </span>
      </span>
      <UserPhoto src={row.photoURL} className="h-8 w-8 rounded-full object-cover" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-stone-900">
          {row.name}
          {isYou && <span className="ml-1.5 text-xs font-bold text-zari-700">(you)</span>}
        </span>
        <span className="block text-xs text-stone-600">
          {row.correct} correct
          {row.time > 0 && <> in {formatDuration(row.time)}</>}
        </span>
      </span>
      <span className="text-right">
        <span className="block font-display text-lg leading-none text-stone-900 tabular-nums">{row.points}</span>
        <span className="text-xs text-stone-600">points</span>
      </span>
    </li>
  );
}

/** Players ranked by points in one quiz, loading the standings itself. */
export default function Leaderboard({ sessionId, version, ...view }: Props) {
  return <LeaderboardView {...useLeaderboard(sessionId, version)} {...view} />;
}

/** Players ranked by points, from standings loaded elsewhere. */
export function LeaderboardView({ data, failed, retry, currentUserId, compact = false, title }: ViewProps) {
  let body: React.ReactNode;
  if (failed) {
    body = (
      <div className="px-4 py-6 text-center text-sm text-stone-600">
        <p>Couldn't load the leaderboard.</p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 min-h-11 rounded-sm border border-stone-300 px-4 text-sm font-semibold text-stone-800 hover:border-laal-300 hover:text-laal-700 cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  } else if (!data) {
    body = (
      <div className="space-y-2 px-4 py-4" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded-sm bg-stone-100" />
        ))}
      </div>
    );
  } else if (data.rows.length === 0) {
    body = (
      <p className="px-4 py-6 text-center text-sm text-stone-600">
        {data.askedQuestions === 0
          ? "No questions have been asked yet."
          : "No marks yet. Players appear here as their answers are revealed."}
      </p>
    );
  } else {
    const top = compact ? data.rows.slice(0, COMPACT_ROWS) : data.rows;
    const you = data.rows.find((r) => r.userId === currentUserId);
    const showYouBelow = compact && you && !top.includes(you);
    body = (
      <ol className="divide-y divide-stone-100">
        {top.map((row) => (
          <Row key={row.userId} row={row} isYou={row.userId === currentUserId} />
        ))}
        {showYouBelow && (
          <>
            <li aria-hidden="true" className="px-4 py-1 text-center text-stone-400">
              ⋯
            </li>
            <Row row={you} isYou />
          </>
        )}
      </ol>
    );
  }

  return (
    <section className="overflow-hidden rounded-md border border-stone-200 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-stone-200 px-4 py-3">
        <h3 className="font-display text-lg text-stone-900">{title}</h3>
        {data && data.countedQuestions < data.askedQuestions && (
          <p className="text-xs text-stone-600">
            Counts the {data.countedQuestions} of {data.askedQuestions} questions with answers revealed
          </p>
        )}
      </div>
      {body}
    </section>
  );
}
