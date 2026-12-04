import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from "web-vitals";
import { serverUrl } from "./utils/api";

// Self-hosted analytics, shown to Super Admins in Manage Website.

const VISITOR_ID_KEY = "visitor_id";

function getOrCreateVisitorId(): string {
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    // randomUUID needs a secure context (https or localhost).
    const random =
      typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    id = `visitor_${random}`;
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

function getBrowser(): string {
  const ua = navigator.userAgent;
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";
  return "Other";
}

function getDeviceType(): string {
  const width = window.innerWidth;
  if (width < 768) return "Mobile";
  if (width < 1024) return "Tablet";
  return "Desktop";
}

function getTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/** Fire-and-forget; `keepalive` lets reports sent as the page closes get through. */
function send(path: string, body: unknown) {
  fetch(serverUrl(`/api/v1${path}`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {
    // Analytics must never get in the user's way.
  });
}

export function recordPageView(path: string) {
  try {
    send("/analytics/hit", {
      visitorId: getOrCreateVisitorId(),
      path,
      referrer: document.referrer || "Direct",
      deviceType: getDeviceType(),
      browser: getBrowser(),
      timeZone: getTimeZone(),
    });
  } catch (error) {
    // localStorage can be unavailable (private mode, blocked storage).
    console.warn("Could not record page view:", error);
  }
}

const RATINGS: Record<Metric["rating"], string> = {
  good: "Good",
  "needs-improvement": "Needs Improvement",
  poor: "Poor",
};

function reportVital(metric: Metric) {
  // The server stores LCP and FCP in seconds; the rest as web-vitals reports them.
  const inSeconds = metric.name === "LCP" || metric.name === "FCP";
  send("/analytics/vital", {
    metric: metric.name,
    value: inSeconds ? metric.value / 1000 : metric.value,
    rating: RATINGS[metric.rating],
  });
}

let reportingVitals = false;

/** Reports real-user Core Web Vitals (LCP, INP, CLS) plus FCP and TTFB. Call once. */
export function startWebVitalsReporting() {
  if (reportingVitals) return;
  reportingVitals = true;
  onLCP(reportVital);
  onINP(reportVital);
  onCLS(reportVital);
  onFCP(reportVital);
  onTTFB(reportVital);
}
