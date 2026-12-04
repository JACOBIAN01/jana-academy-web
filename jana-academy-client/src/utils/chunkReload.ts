// Each page's code is a separate file, fetched the first time the page is
// opened. A deploy replaces those files, so a tab opened before the deploy
// can ask for a file that no longer exists. Reloading picks up the new build.

const RELOAD_KEY = "chunk-reload-at";
// Never reload again this soon after the last time: a real outage must
// end on the error screen, not in a reload loop.
const RELOAD_COOLDOWN_MS = 10_000;

/** True for the errors browsers raise when a page's code can't be downloaded. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|importing a module script failed|module script/i.test(message);
}

/**
 * Reloads the page to load the latest deploy. Returns false, without
 * reloading, if it already did so moments ago or cannot keep track of that.
 */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY));
    if (last && Date.now() - last < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; // Storage blocked: no way to prevent a loop, so don't start one.
  }
  window.location.reload();
  return true;
}
