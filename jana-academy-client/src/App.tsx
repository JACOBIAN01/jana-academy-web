import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import ProfileLoader from "./components/Profile/ProfileLoader";
import PageErrorBoundary from "./components/UI/PageErrorBoundary";
import { recordPageView, startWebVitalsReporting } from "./analytics";

// Each page is its own chunk, fetched the first time its route is visited.
const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Profile = lazy(() => import("./pages/Profile"));
const Gallery = lazy(() => import("./pages/Gallery"));
const ManageWebsite = lazy(() => import("./pages/ManageWebsite"));
const QuizArena = lazy(() => import("./pages/QuizArena"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Tab titles, so browser tabs, history and screen readers can tell pages apart.
// Every route below except "/" needs an entry, or its tab says "Page Not Found".
const SITE_NAME = "Jana Academy";
const PAGE_TITLES: Record<string, string> = {
  "/about": "About Us",
  "/profile": "Your Profile",
  "/gallery": "Gallery",
  "/manage": "Manage Website",
  "/quiz-arena": "Quiz Arena",
};

const App = () => {
  const location = useLocation();

  useEffect(() => {
    startWebVitalsReporting();
  }, []);

  useEffect(() => {
    recordPageView(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    // Routes match in any case, so "/About" is the About page too.
    const path = location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
    const page = path === "/" ? null : (PAGE_TITLES[path] ?? "Page Not Found");
    document.title = page ? `${page} – ${SITE_NAME}` : SITE_NAME;
  }, [location.pathname]);

  return (
    <div>
      <PageErrorBoundary resetKey={location.pathname}>
        <Suspense fallback={<ProfileLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/manage" element={<ManageWebsite />} />
            <Route path="/quiz-arena" element={<QuizArena />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </PageErrorBoundary>
    </div>
  );
};

export default App;
