/**
 * The page a URL path points to, written the way the routes are: decoded,
 * lower case, no trailing slash ("/" for the home page). Routes match in any
 * case, with a trailing slash and with %-escapes, so "/%41bout/" is the About
 * page too.
 */
export function pagePath(pathname: string): string {
  return decodePath(pathname).replace(/\/+$/, "").toLowerCase() || "/";
}

/** Decodes each part of the path the way React Router does before matching. */
function decodePath(pathname: string): string {
  try {
    return pathname
      .split("/")
      .map((part) => decodeURIComponent(part).replace(/\//g, "%2F"))
      .join("/");
  } catch {
    // A broken escape such as "%E0": React Router matches the path as it is.
    return pathname;
  }
}
