import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import type { Leaderboard } from "./types";

/**
 * One quiz's standings, loaded again whenever `version` changes (see
 * useQuizArena's leaderboardVersion). The last standings stay on screen while
 * newer ones load.
 */
export function useLeaderboard(sessionId: string | null, version: number) {
  const [loaded, setLoaded] = useState<{ sessionId: string; data: Leaderboard } | null>(null);
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!sessionId) return;
    let ignore = false;
    api<Leaderboard>(`/sessions/${sessionId}/leaderboard`)
      .then((data) => {
        if (ignore) return;
        setLoaded({ sessionId, data });
        setFailedFor(null);
      })
      .catch((err) => {
        console.error("Failed to load the leaderboard:", err);
        if (!ignore) setFailedFor(sessionId);
      });
    return () => {
      ignore = true;
    };
  }, [sessionId, version, attempt]);

  const data = loaded && loaded.sessionId === sessionId ? loaded.data : null;
  return {
    data,
    failed: !data && failedFor === sessionId,
    retry: () => setAttempt((n) => n + 1),
  };
}
