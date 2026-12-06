import { useId, useState } from "react";
import { Share2, Upload } from "lucide-react";
import Podium from "./Podium";
import ShareResult from "./ShareResult";
import PublishResults from "./PublishResults";
import { LeaderboardView } from "./Leaderboard";
import { useLeaderboard } from "./useLeaderboard";
import { ordinalSuffix } from "./quizOrder";
import type { SessionItem } from "./types";

type Props = {
  /** An ended quiz. */
  session: SessionItem;
  /** Reload when this changes (useQuizArena's leaderboardVersion). */
  version: number;
  /** The signed-in player, shown their own result. */
  currentUserId?: string;
  /** Admins can put the winners on Home. */
  canPublish?: boolean;
  /** Show the full standings under the podium. */
  standings?: boolean;
  title?: string;
};

/** How an ended quiz finished: the podium, your place, and the full standings. */
export default function FinalResults({
  session,
  version,
  currentUserId,
  canPublish = false,
  standings = true,
  title = "Final standings",
}: Props) {
  const id = useId();
  const board = useLeaderboard(session._id, version);
  const [dialog, setDialog] = useState<"share" | "publish" | null>(null);
  const rows = board.data?.rows ?? [];
  const questions = board.data?.countedQuestions ?? 0;
  const you = rows.find((r) => r.userId === currentUserId);
  const tied = !!you && rows.some((r) => r.rank === you.rank && r.userId !== you.userId);
  const players = rows.length;

  return (
    <div className="space-y-4">
      {rows.length > 0 && <Podium rows={rows} currentUserId={currentUserId} />}

      {you && (
        <section
          aria-labelledby={`${id}-your-result-title`}
          className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-zari-300 bg-zari-50 px-5 py-4"
        >
          <div>
            <h3 id={`${id}-your-result-title`} className="text-sm font-semibold text-zari-800">
              Your result
            </h3>
            <p className="mt-0.5 text-stone-700">
              {tied && <span className="mr-1.5 font-semibold text-laal-700">Joint</span>}
              <span className="font-display text-5xl leading-none text-laal-700">
                {you.rank}
                <span className="align-super text-2xl">{ordinalSuffix(you.rank)}</span>
              </span>{" "}
              of {players} {players === 1 ? "player" : "players"}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {you.points} {you.points === 1 ? "point" : "points"}, {you.correct} of {questions} correct
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialog("share")}
            className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-laal-600 px-5 font-bold text-white transition hover:bg-laal-700 cursor-pointer"
          >
            <Share2 aria-hidden="true" className="h-4 w-4" />
            Share your result
          </button>
        </section>
      )}

      {canPublish && rows.length > 0 && (
        <section
          aria-labelledby={`${id}-publish-title`}
          className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-stone-200 bg-white px-5 py-4"
        >
          <div className="min-w-0 max-w-prose">
            <h3 id={`${id}-publish-title`} className="font-display text-lg text-stone-900">
              Put the winners on Home
            </h3>
            <p className="mt-0.5 text-sm text-stone-600">
              Adds the top places to the Results section on the Home page, as a Yearly Quiz or JAQPL result.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialog("publish")}
            className="inline-flex min-h-12 items-center gap-2 rounded-sm border border-stone-300 bg-white px-5 font-semibold text-stone-800 transition hover:border-laal-300 hover:text-laal-700 cursor-pointer"
          >
            <Upload aria-hidden="true" className="h-4 w-4" />
            Publish winners
          </button>
        </section>
      )}

      {standings && <LeaderboardView {...board} currentUserId={currentUserId} title={title} />}

      {dialog === "share" && you && (
        <ShareResult
          info={{
            quizName: session.name,
            playerName: you.name,
            rank: you.rank,
            tied,
            players,
            points: you.points,
            correct: you.correct,
            questions,
            date: new Date(session.endTime ?? session.startTime ?? session.createdAt),
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "publish" && <PublishResults session={session} rows={rows} onClose={() => setDialog(null)} />}
    </div>
  );
}
