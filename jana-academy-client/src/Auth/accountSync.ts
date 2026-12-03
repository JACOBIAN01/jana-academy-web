// Quick retries of a failed sync while the page waits on the loader.
export const QUICK_RETRY_DELAYS_MS = [1000, 3000, 7000];
// After that the page unblocks and the sync keeps retrying at this interval.
export const BACKGROUND_RETRY_MS = 30_000;

export type SyncResult<T> =
  | { kind: "ok"; data: T }
  | { kind: "banned"; message: string }
  // Network error, 5xx or 429: worth trying again.
  | { kind: "retry" }
  // Any other refusal (for example an invalid token): retrying will not help.
  | { kind: "failed" };

export type SyncHandlers<T> = {
  request: () => Promise<SyncResult<T>>;
  /** False once the user signed out or switched accounts; the loop then stops. */
  isCurrent: () => boolean;
  sleep: (ms: number) => Promise<void>;
  /** `recovered` is true when the page had already been unblocked. */
  onSynced: (data: T, recovered: boolean) => void;
  onBanned: (message: string) => Promise<void>;
  onFailed: () => Promise<void>;
  /** The quick retries ran out: stop blocking the page. Called once. */
  onUnblock: () => void;
};

/**
 * Syncs the signed-in user with the server, retrying transient failures:
 * a few quick retries first, then every BACKGROUND_RETRY_MS until it works,
 * the user signs out, or the server refuses for good.
 */
export async function syncWithRetry<T>(handlers: SyncHandlers<T>): Promise<void> {
  let unblocked = false;
  for (let attempt = 0; ; attempt++) {
    const result = await handlers.request();
    if (!handlers.isCurrent()) return;

    if (result.kind === "ok") {
      handlers.onSynced(result.data, unblocked);
      return;
    }
    if (result.kind === "banned") {
      await handlers.onBanned(result.message);
      return;
    }
    if (result.kind === "failed") {
      await handlers.onFailed();
      return;
    }

    if (attempt === QUICK_RETRY_DELAYS_MS.length) {
      unblocked = true;
      handlers.onUnblock();
    }
    await handlers.sleep(QUICK_RETRY_DELAYS_MS[attempt] ?? BACKGROUND_RETRY_MS);
    if (!handlers.isCurrent()) return;
  }
}
