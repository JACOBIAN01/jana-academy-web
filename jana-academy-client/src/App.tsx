import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import About from "./pages/About";
import Profile from "./pages/Profile";
import Gallery from "./pages/Gallery";
import ManageWebsite from "./pages/ManageWebsite";
import QuizArena from "./pages/QuizArena";

// Helper function to generate a persistent visitor ID for unique visitor calculation
function getOrCreateVisitorId(): string {
  let id = localStorage.getItem("visitor_id");
  if (!id) {
    id = `visitor_${Math.random().toString(36).substring(2, 15)}_${Date.now()}`;
    localStorage.setItem("visitor_id", id);
  }
  return id;
}

// Helper to determine the client browser from user agent
function getBrowser(): string {
  const ua = navigator.userAgent;
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";
  return "Chrome"; // default
}

// Helper to determine the client device type based on screen dimensions
function getDeviceType(): string {
  const width = window.innerWidth;
  if (width < 768) return "Mobile";
  if (width < 1024) return "Tablet";
  return "Desktop";
}

const App = () => {
  const location = useLocation();
  const API_URL = import.meta.env.VITE_API_URL;

  // Track pageviews
  useEffect(() => {
    const recordPageview = async () => {
      try {
        const visitorId = getOrCreateVisitorId();
        await fetch(`${API_URL}/api/v1/analytics/hit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitorId,
            path: location.pathname,
            referrer: document.referrer || "Direct",
            deviceType: getDeviceType(),
            browser: getBrowser(),
            country: "India", // default country
          }),
        });
      } catch (err) {
        console.error("Failed to report page hit:", err);
      }
    };
    recordPageview();
  }, [location.pathname, API_URL]);

  // Track Core Web Vitals dynamically
  useEffect(() => {
    const reportVitals = async () => {
      try {
        // 1. TTFB (Time to First Byte)
        const navEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
        if (navEntry) {
          const ttfb = navEntry.responseStart - navEntry.requestStart;
          if (ttfb > 0) {
            await fetch(`${API_URL}/api/v1/analytics/vital`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                metric: "TTFB",
                value: ttfb,
                rating: ttfb <= 800 ? "Good" : ttfb <= 1800 ? "Needs Improvement" : "Poor",
              }),
            });
          }
        }

        // 2. FCP (First Contentful Paint)
        const paintEntries = performance.getEntriesByType("paint");
        const fcpEntry = paintEntries.find((entry) => entry.name === "first-contentful-paint");
        if (fcpEntry) {
          const fcpVal = fcpEntry.startTime / 1000; // convert to seconds
          await fetch(`${API_URL}/api/v1/analytics/vital`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              metric: "FCP",
              value: fcpVal,
              rating: fcpVal <= 1.8 ? "Good" : fcpVal <= 3.0 ? "Needs Improvement" : "Poor",
            }),
          });
        }
      } catch (err) {
        console.error("Failed to report web vitals:", err);
      }
    };

    // Delay vitals measurement to ensure page loading has completed fully
    const timeout = setTimeout(reportVitals, 2000);
    return () => clearTimeout(timeout);
  }, [location.pathname, API_URL]);

  return (
    <div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/manage" element={<ManageWebsite />} />
        <Route path="/quiz-arena" element={<QuizArena />} />
      </Routes>
    </div>
  );
};

export default App;
