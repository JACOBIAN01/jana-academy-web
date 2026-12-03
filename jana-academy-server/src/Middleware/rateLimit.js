/**
 * Creates a fixed-window, in-memory rate limiter keyed by client IP.
 *
 * State lives in this process only, which is fine for the single-instance
 * deployment this server runs on. If the server is ever scaled horizontally,
 * replace this with a shared store (e.g. Redis).
 *
 * The client IP comes from `req.ip`, so `trust proxy` must be configured to
 * match the hosting proxy chain (see server.js).
 *
 * @param {{ windowMs: number, max: number, message?: string }} options
 */
function createRateLimiter({ windowMs, max, message = "Too many requests, please try again later." }) {
  const hits = new Map();

  // Drop expired windows so the map cannot grow without bound.
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  cleanup.unref();

  return function rateLimit(req, res, next) {
    const key = req.ip || "unknown";
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ message });
    }

    next();
  };
}

module.exports = { createRateLimiter };
