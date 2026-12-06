import { api } from "./api";

/** What the home page shows on its first screen: both banners and the news. */
const FIRST_SCREEN_PATHS = ["/special", "/upcoming", "/news"];

const early = new Map<string, Promise<unknown>>();
let firstScreen: Promise<void> | null = null;

/**
 * Starts loading the home page's code and its first screen of data at once,
 * for a visit that opens on the home page. Normally these wait until the
 * page's code has arrived and its sections mount; started early, they load
 * while the Laal Paar opening plays.
 */
export function startHomeEarlyLoad(loadPage: () => Promise<unknown>): void {
  if (firstScreen) return;
  const requests = FIRST_SCREEN_PATHS.map((path) => {
    const request = api(path, { auth: false });
    // A failure is reported by the section that takes this request.
    request.catch(() => {});
    early.set(path, request);
    return request;
  });
  firstScreen = Promise.allSettled([loadPage(), ...requests]).then(() => undefined);
}

/**
 * The early request for `path`, if one was started and nothing has taken it
 * yet. Each is handed out once, so a section that mounts again later (after
 * visiting another page) loads fresh data.
 */
export function takeEarlyRequest<T>(path: string): Promise<T> | undefined {
  const request = early.get(path);
  early.delete(path);
  return request as Promise<T> | undefined;
}

/**
 * Settles once the home page's code and first screen of data have loaded or
 * failed. Null when no early load was started.
 */
export function homeFirstScreenLoaded(): Promise<void> | null {
  return firstScreen;
}
