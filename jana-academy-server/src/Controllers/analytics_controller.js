const Visit = require("../Schema/visitSchema");
const Vital = require("../Schema/vitalSchema");
const { readText } = require("../Utils/validate");

const DEVICE_TYPES = ["Mobile", "Tablet", "Desktop"];
const BROWSERS = ["Chrome", "Firefox", "Edge", "Safari", "Other"];
const VITAL_RATINGS = ["Good", "Needs Improvement", "Poor"];
// Upper bound for any vital value (ms or s); anything larger is bogus input.
const MAX_VITAL_VALUE = 10 * 60 * 1000;
// IANA zone names such as "Asia/Kolkata" or "America/Argentina/Buenos_Aires".
const TIME_ZONE_PATTERN = /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){0,2}$/;

const RANGES = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};
// A visitor's page views belong to one session until they go quiet this long.
const SESSION_GAP_MS = 30 * 60 * 1000;
const TOP_LIST_SIZE = 5;

/**
 * Core Web Vitals and their thresholds (https://web.dev/articles/vitals).
 * Units match what the client sends: LCP and FCP in seconds, INP and TTFB in
 * milliseconds, CLS unitless. Ratings use the 75th percentile, like Google's.
 */
const VITALS = [
  { metric: "LCP", name: "Largest Contentful Paint", good: 2.5, poor: 4, core: true,
    format: (v) => `${v.toFixed(2)}s`, description: "Loading performance. Target: ≤ 2.5s" },
  { metric: "INP", name: "Interaction to Next Paint", good: 200, poor: 500, core: true,
    format: (v) => `${Math.round(v)}ms`, description: "Responsiveness to taps and clicks. Target: ≤ 200ms" },
  { metric: "CLS", name: "Cumulative Layout Shift", good: 0.1, poor: 0.25, core: true,
    format: (v) => v.toFixed(3), description: "Visual stability. Target: ≤ 0.1" },
  { metric: "FCP", name: "First Contentful Paint", good: 1.8, poor: 3, core: false,
    format: (v) => `${v.toFixed(2)}s`, description: "First text or image on screen. Target: ≤ 1.8s" },
  { metric: "TTFB", name: "Time to First Byte", good: 800, poor: 1800, core: false,
    format: (v) => `${Math.round(v)}ms`, description: "Server response time. Target: ≤ 800ms" },
];
// FID was retired in favour of INP; old FID reports are still accepted but not shown.
const VITAL_METRICS = [...VITALS.map((v) => v.metric), "FID"];

// Record a new page visit hit from the frontend
async function recordHit(req, res) {
  try {
    const body = req.body || {};
    const visitorId = readText(body.visitorId, { field: "visitorId", max: 100, required: true });
    const path = readText(body.path, { field: "path", max: 200, required: true });
    const firstError = [visitorId, path].find((r) => r.error);
    if (firstError) {
      return res.status(400).json({ message: firstError.error });
    }
    if (!path.value.startsWith("/")) {
      return res.status(400).json({ message: "path must start with /" });
    }

    // Referrer URLs can legitimately be long, so truncate instead of rejecting.
    const referrer = typeof body.referrer === "string" ? body.referrer.trim().slice(0, 500) : "";
    // The browser's time zone: a rough, honest stand-in for location.
    const timeZone =
      typeof body.timeZone === "string" && body.timeZone.length <= 64 && TIME_ZONE_PATTERN.test(body.timeZone)
        ? body.timeZone
        : undefined;

    await Visit.create({
      visitorId: visitorId.value,
      path: path.value,
      referrer: referrer || "Direct",
      deviceType: DEVICE_TYPES.includes(body.deviceType) ? body.deviceType : "Desktop",
      browser: BROWSERS.includes(body.browser) ? body.browser : "Other",
      timeZone,
    });

    return res.status(201).json({ message: "Hit recorded successfully" });
  } catch (error) {
    console.error("Record Hit Error:", error);
    return res.status(500).json({ message: "Failed to record hit" });
  }
}

// Record web vital metric report from client
async function recordVital(req, res) {
  try {
    const { metric, value, rating } = req.body || {};

    if (!VITAL_METRICS.includes(metric)) {
      return res.status(400).json({ message: "metric is invalid" });
    }
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > MAX_VITAL_VALUE) {
      return res.status(400).json({ message: "value must be a non-negative number" });
    }
    if (!VITAL_RATINGS.includes(rating)) {
      return res.status(400).json({ message: "rating is invalid" });
    }

    await Vital.create({ metric, value, rating });
    return res.status(201).json({ message: "Web vital recorded successfully" });
  } catch (error) {
    console.error("Record Vital Error:", error);
    return res.status(500).json({ message: "Failed to record vital" });
  }
}

/**
 * Views, visitors, sessions, bounces and time on site, computed in MongoDB.
 * A session is a run of one visitor's page views with no gap longer than
 * SESSION_GAP_MS; a bounce is a session with a single page view; a session's
 * duration is the time from its first to its last page view.
 * Needs MongoDB 5.0+ ($setWindowFields).
 */
async function summarizeTraffic(match) {
  const byVisitor = { partitionBy: "$visitorId", sortBy: { createdAt: 1 } };
  const [summary] = await Visit.aggregate([
    { $match: match },
    { $project: { visitorId: 1, createdAt: 1 } },
    {
      $setWindowFields: {
        ...byVisitor,
        output: { previousAt: { $shift: { output: "$createdAt", by: -1 } } },
      },
    },
    {
      $set: {
        startsSession: {
          $cond: [
            {
              $or: [
                { $eq: ["$previousAt", null] },
                { $gt: [{ $subtract: ["$createdAt", "$previousAt"] }, SESSION_GAP_MS] },
              ],
            },
            1,
            0,
          ],
        },
      },
    },
    {
      $setWindowFields: {
        ...byVisitor,
        output: {
          session: { $sum: "$startsSession", window: { documents: ["unbounded", "current"] } },
        },
      },
    },
    {
      $group: {
        _id: { visitorId: "$visitorId", session: "$session" },
        views: { $sum: 1 },
        startedAt: { $min: "$createdAt" },
        endedAt: { $max: "$createdAt" },
      },
    },
    {
      $group: {
        _id: "$_id.visitorId",
        views: { $sum: "$views" },
        sessions: { $sum: 1 },
        bounces: { $sum: { $cond: [{ $eq: ["$views", 1] }, 1, 0] } },
        durationMs: { $sum: { $subtract: ["$endedAt", "$startedAt"] } },
      },
    },
    {
      $group: {
        _id: null,
        views: { $sum: "$views" },
        visitors: { $sum: 1 },
        sessions: { $sum: "$sessions" },
        bounces: { $sum: "$bounces" },
        durationMs: { $sum: "$durationMs" },
      },
    },
  ]).allowDiskUse(true);

  return summary || { views: 0, visitors: 0, sessions: 0, bounces: 0, durationMs: 0 };
}

/** Top pages, referrers, time zones, browsers and devices, in one pass. */
async function summarizeBreakdowns(match) {
  const top = (field) => [
    { $match: { [field]: { $nin: [null, ""] } } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: TOP_LIST_SIZE },
  ];
  const [result] = await Visit.aggregate([
    { $match: match },
    {
      $facet: {
        pages: [
          { $group: { _id: "$path", views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
          { $project: { _id: 0, path: "$_id", views: 1, unique: { $size: "$visitors" } } },
          { $sort: { views: -1, path: 1 } },
          { $limit: TOP_LIST_SIZE },
        ],
        referrers: top("referrer"),
        timeZones: top("timeZone"),
        browsers: top("browser"),
        devices: top("deviceType"),
      },
    },
  ]).allowDiskUse(true);
  return result;
}

function ratingFor(vital, value) {
  if (value <= vital.good) return "Good";
  if (value <= vital.poor) return "Needs Improvement";
  return "Poor";
}

/** 75th percentile of each vital in the range, or null when none were reported. */
async function summarizeVitals(since) {
  return Promise.all(
    VITALS.map(async (vital) => {
      const filter = { metric: vital.metric, createdAt: { $gte: since } };
      const samples = await Vital.countDocuments(filter);
      let p75 = null;
      if (samples > 0) {
        const [row] = await Vital.find(filter)
          .select("value")
          .sort({ value: 1 })
          .skip(Math.ceil(samples * 0.75) - 1)
          .limit(1)
          .lean();
        p75 = row ? row.value : null;
      }
      return {
        metric: vital.metric,
        name: vital.name,
        description: vital.description,
        core: vital.core,
        samples,
        value: p75 === null ? null : vital.format(p75),
        rating: p75 === null ? null : ratingFor(vital, p75),
      };
    })
  );
}

const percentOf = (count, total) => (total > 0 ? Math.round((count / total) * 1000) / 10 : 0);

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

/**
 * Site analytics for `?range=24h|7d|30d` (default 7d). Every figure comes
 * from recorded data; metrics with nothing recorded are null, never a
 * made-up placeholder.
 */
async function getAnalyticsStats(req, res) {
  try {
    const range = Object.hasOwn(RANGES, req.query.range) ? req.query.range : "7d";
    const since = new Date(Date.now() - RANGES[range]);
    const match = { createdAt: { $gte: since } };

    const [traffic, breakdowns, vitals] = await Promise.all([
      summarizeTraffic(match),
      summarizeBreakdowns(match),
      summarizeVitals(since),
    ]);

    const { views, visitors, sessions, bounces, durationMs } = traffic;
    const withPercent = (rows) =>
      rows.map((row) => ({ name: row._id, count: row.count, percent: percentOf(row.count, views) }));

    const core = vitals.filter((v) => v.core);
    const assessment = core.some((v) => v.rating === null)
      ? "no-data"
      : core.every((v) => v.rating === "Good")
        ? "passed"
        : "failed";

    return res.status(200).json({
      range,
      views,
      unique: visitors,
      sessions,
      bounceRate: sessions > 0 ? percentOf(bounces, sessions) : null,
      avgSessionDuration: sessions > 0 ? formatDuration(durationMs / sessions / 1000) : null,
      pages: breakdowns.pages,
      referrers: withPercent(breakdowns.referrers),
      timeZones: withPercent(breakdowns.timeZones),
      browsers: withPercent(breakdowns.browsers),
      devices: withPercent(breakdowns.devices),
      vitals,
      vitalsAssessment: assessment,
    });
  } catch (error) {
    console.error("Get Analytics Stats Error:", error);
    return res.status(500).json({ message: "Failed to fetch analytics statistics" });
  }
}

module.exports = {
  recordHit,
  recordVital,
  getAnalyticsStats,
  // Exported for tests.
  SESSION_GAP_MS,
  VITALS,
};
