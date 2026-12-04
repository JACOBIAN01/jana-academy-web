import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import ProfileLoader from "./components/Profile/ProfileLoader";
import { recordPageView, startWebVitalsReporting } from "./analytics";

// Each page is its own chunk, fetched the first time its route is visited.
const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Profile = lazy(() => import("./pages/Profile"));
const Gallery = lazy(() => import("./pages/Gallery"));
const ManageWebsite = lazy(() => import("./pages/ManageWebsite"));
const QuizArena = lazy(() => import("./pages/QuizArena"));

const App = () => {
  const location = useLocation();

  useEffect(() => {
    startWebVitalsReporting();
  }, []);

  useEffect(() => {
    recordPageView(location.pathname);
  }, [location.pathname]);

  return (
    <div>
      <Suspense fallback={<ProfileLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/manage" element={<ManageWebsite />} />
          <Route path="/quiz-arena" element={<QuizArena />} />
        </Routes>
      </Suspense>
    </div>
  );
};

export default App;
