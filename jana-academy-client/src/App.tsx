import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import About from "./pages/About";
import Profile from "./pages/Profile";
import Gallery from "./pages/Gallery";
import ManageWebsite from "./pages/ManageWebsite";

const App = () => {
  return (
    <div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/manage" element={<ManageWebsite />} />
      </Routes>
    </div>
  );
};

export default App;
