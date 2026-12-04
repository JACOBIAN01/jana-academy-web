import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import About from "./pages/About";
import Profile from "./pages/Profile";
import Gallery from "./pages/Gallery";
import ManageWebsite from "./pages/ManageWebsite";
import QuizArena from "./pages/QuizArena";
import { recordPageView, startWebVitalsReporting } from "./analytics";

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
