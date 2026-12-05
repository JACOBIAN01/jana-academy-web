/**
 * The page a URL path points to, written the way the routes are: lower case,
 * no trailing slash ("/" for the home page). Routes match in any case and
 * with a trailing slash, so "/About/" is the About page too.
 */
export function pagePath(pathname: string): string {
  return pathname.replace(/\/+$/, "").toLowerCase() || "/";
}
