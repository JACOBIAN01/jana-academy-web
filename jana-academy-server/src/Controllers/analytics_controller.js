const Visit = require("../Schema/visitSchema");
const Vital = require("../Schema/vitalSchema");
const { readText } = require("../Utils/validate");

const DEVICE_TYPES = ["Mobile", "Tablet", "Desktop"];
const BROWSERS = ["Chrome", "Firefox", "Edge", "Safari", "Other"];
const VITAL_METRICS = ["LCP", "FID", "INP", "CLS", "FCP", "TTFB"];
const VITAL_RATINGS = ["Good", "Needs Improvement", "Poor"];
// Upper bound for any vital value (ms or s); anything larger is bogus input.
const MAX_VITAL_VALUE = 10 * 60 * 1000;

// Record a new page visit hit from the frontend
async function recordHit(req, res) {
  try {
    const body = req.body || {};
    const visitorId = readText(body.visitorId, { field: "visitorId", max: 100, required: true });
    const path = readText(body.path, { field: "path", max: 200, required: true });
    const country = readText(body.country, { field: "country", max: 60 });
    const firstError = [visitorId, path, country].find((r) => r.error);
    if (firstError) {
      return res.status(400).json({ message: firstError.error });
    }
    if (!path.value.startsWith("/")) {
      return res.status(400).json({ message: "path must start with /" });
    }

    // Referrer URLs can legitimately be long, so truncate instead of rejecting.
    const referrer = typeof body.referrer === "string" ? body.referrer.trim().slice(0, 500) : "";

    await Visit.create({
      visitorId: visitorId.value,
      path: path.value,
      referrer: referrer || "Direct",
      deviceType: DEVICE_TYPES.includes(body.deviceType) ? body.deviceType : "Desktop",
      browser: BROWSERS.includes(body.browser) ? body.browser : "Other",
      country: country.value || "India",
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

// Query aggregate analytics metrics based on time range (24h, 7d, 30d)
async function getAnalyticsStats(req, res) {
  try {
    const { range } = req.query; // '24h', '7d', '30d'
    let timeLimit = 7 * 24 * 60 * 60 * 1000; // default 7 days

    if (range === "24h") {
      timeLimit = 24 * 60 * 60 * 1000;
    } else if (range === "30d") {
      timeLimit = 30 * 24 * 60 * 60 * 1000;
    }

    const sinceDate = new Date(Date.now() - timeLimit);

    // Fetch visits matching range (project only necessary fields, use lean)
    const visits = await Visit.find(
      { createdAt: { $gte: sinceDate } },
      "visitorId createdAt"
    ).lean();


    // Total Page Views
    const totalViews = visits.length;

    // Unique Visitors List
    const visitorGroups = {};
    visits.forEach((v) => {
      if (!visitorGroups[v.visitorId]) {
        visitorGroups[v.visitorId] = [];
      }
      visitorGroups[v.visitorId].push(v);
    });

    const uniqueVisitors = Object.keys(visitorGroups).length;

    // Bounce Rate Calculation:
    // A visitor "bounces" if they only visited exactly 1 page within the time range
    let bouncedCount = 0;
    Object.values(visitorGroups).forEach((hits) => {
      if (hits.length === 1) bouncedCount++;
    });
    const bounceRateVal = uniqueVisitors > 0 ? (bouncedCount / uniqueVisitors) * 100 : 0;
    const bounceRate = `${bounceRateVal.toFixed(1)}%`;

    // Average Session Duration:
    // Difference between last hit and first hit for each visitor. If 1 hit, duration = 0.
    let totalDurationSeconds = 0;
    let visitorsWithDurationCount = 0;

    Object.values(visitorGroups).forEach((hits) => {
      if (hits.length > 1) {
        // Sort hits by timestamp
        const sorted = hits.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        const duration = (sorted[sorted.length - 1].createdAt.getTime() - sorted[0].createdAt.getTime()) / 1000; // convert to seconds
        totalDurationSeconds += duration;
        visitorsWithDurationCount++;
      }
    });

    const avgDurationSeconds = visitorsWithDurationCount > 0 ? totalDurationSeconds / visitorsWithDurationCount : 0;
    const minutes = Math.floor(avgDurationSeconds / 60);
    const seconds = Math.floor(avgDurationSeconds % 60);
    const durationStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

    // Top Visited Paths (Aggregation)
    const pathStats = await Visit.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      { $group: { _id: "$path", count: { $sum: 1 }, uniqueSet: { $addToSet: "$visitorId" } } },
      { $project: { path: "$_id", views: "$count", unique: { $size: "$uniqueSet" }, _id: 0 } },
      { $sort: { views: -1 } },
      { $limit: 5 }
    ]);

    // Top Traffic Referrers
    const rawReferrers = await Visit.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      { $group: { _id: "$referrer", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const referrers = rawReferrers.map((r) => {
      const percentageVal = totalViews > 0 ? (r.count / totalViews) * 100 : 0;
      return {
        name: r._id,
        count: r.count,
        percent: `${percentageVal.toFixed(1)}%`
      };
    });

    // Visitors Countries
    const countries = await Visit.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      { $group: { _id: "$country", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]).then((res) =>
      res.map((c) => {
        let flag = "🇮🇳";
        if (c._id === "United States") flag = "🇺🇸";
        else if (c._id === "United Kingdom") flag = "🇬🇧";
        else if (c._id === "Canada") flag = "🇨🇦";
        else if (c._id === "Germany") flag = "🇩🇪";
        return { name: c._id, count: c.count, flag };
      })
    );

    // Browsers Breakdown
    const browserStats = await Visit.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      { $group: { _id: "$browser", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const browsers = browserStats.map((b) => {
      const percent = totalViews > 0 ? Math.round((b.count / totalViews) * 100) : 0;
      return { name: b._id, percent, count: b.count };
    });

    // Devices Type Breakdown
    const deviceStats = await Visit.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      { $group: { _id: "$deviceType", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const devices = deviceStats.map((d) => {
      const percent = totalViews > 0 ? Math.round((d.count / totalViews) * 100) : 0;
      return { name: d._id, percent, count: d.count };
    });

    // Web Vitals Averages
    const vitalsList = ["LCP", "FID", "CLS", "FCP", "TTFB"];
    const vitalsResult = [];

    for (const metric of vitalsList) {
      const stats = await Vital.aggregate([
        { $match: { metric, createdAt: { $gte: sinceDate } } },
        { $group: { _id: "$metric", avgVal: { $avg: "$value" } } }
      ]);

      let value = "N/A";
      let rating = "Good";
      let description = "";

      if (stats.length > 0) {
        const val = stats[0].avgVal;
        if (metric === "LCP") {
          value = `${val.toFixed(1)}s`;
          rating = val <= 2.5 ? "Good" : val <= 4.0 ? "Needs Improvement" : "Poor";
          description = "Measures loading performance. Target: ≤ 2.5s";
        } else if (metric === "FID") {
          value = `${Math.round(val)}ms`;
          rating = val <= 100 ? "Good" : val <= 300 ? "Needs Improvement" : "Poor";
          description = "Measures page interactivity. Target: ≤ 100ms";
        } else if (metric === "CLS") {
          value = val.toFixed(3);
          rating = val <= 0.1 ? "Good" : val <= 0.25 ? "Needs Improvement" : "Poor";
          description = "Measures visual stability. Target: ≤ 0.1";
        } else if (metric === "FCP") {
          value = `${val.toFixed(1)}s`;
          rating = val <= 1.8 ? "Good" : val <= 3.0 ? "Needs Improvement" : "Poor";
          description = "First text or image paint. Target: ≤ 1.8s";
        } else if (metric === "TTFB") {
          value = `${Math.round(val)}ms`;
          rating = val <= 800 ? "Good" : val <= 1800 ? "Needs Improvement" : "Poor";
          description = "Server response quickness. Target: ≤ 800ms";
        }
      } else {
        // Default benchmarks if no vitals are reported yet
        if (metric === "LCP") { value = "1.2s"; description = "Measures loading performance. Target: ≤ 2.5s"; }
        else if (metric === "FID") { value = "18ms"; description = "Measures page interactivity. Target: ≤ 100ms"; }
        else if (metric === "CLS") { value = "0.02"; description = "Measures visual stability. Target: ≤ 0.1"; }
        else if (metric === "FCP") { value = "0.7s"; description = "First text or image paint. Target: ≤ 1.8s"; }
        else if (metric === "TTFB") { value = "240ms"; description = "Server response quickness. Target: ≤ 800ms"; }
      }

      vitalsResult.push({ metric, name: getMetricName(metric), value, rating, description });
    }

    return res.status(200).json({
      views: totalViews,
      unique: uniqueVisitors,
      bounce: bounceRate,
      duration: durationStr,
      pages: pathStats.length > 0 ? pathStats : getFallbackPages(),
      referrers: referrers.length > 0 ? referrers : getFallbackReferrers(totalViews),
      countries: countries.length > 0 ? countries : getFallbackCountries(),
      browsers: browsers.length > 0 ? browsers : getFallbackBrowsers(totalViews),
      devices: devices.length > 0 ? devices : getFallbackDevices(totalViews),
      vitals: vitalsResult,
    });
  } catch (error) {
    console.error("Get Analytics Stats Error:", error);
    return res.status(500).json({ message: "Failed to fetch analytics statistics" });
  }
}

function getMetricName(m) {
  if (m === "LCP") return "Largest Contentful Paint";
  if (m === "FID") return "First Input Delay";
  if (m === "CLS") return "Cumulative Layout Shift";
  if (m === "FCP") return "First Contentful Paint";
  if (m === "TTFB") return "Time to First Byte";
  return "";
}

// Fallbacks if database is brand new so that the UI stays aligned beautifully
function getFallbackPages() {
  return [
    { path: "/", views: 0, unique: 0 },
    { path: "/gallery", views: 0, unique: 0 },
    { path: "/about", views: 0, unique: 0 },
    { path: "/profile", views: 0, unique: 0 },
  ];
}

function getFallbackReferrers(views) {
  return [
    { name: "Direct", count: views, percent: "100.0%" }
  ];
}

function getFallbackCountries() {
  return [
    { name: "India", count: 0, flag: "🇮🇳" }
  ];
}

function getFallbackBrowsers(views) {
  return [
    { name: "Chrome", percent: 100, count: views }
  ];
}

function getFallbackDevices(views) {
  return [
    { name: "Desktop", percent: 100, count: views }
  ];
}

module.exports = {
  recordHit,
  recordVital,
  getAnalyticsStats,
};
