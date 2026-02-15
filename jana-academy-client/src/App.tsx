import { Route,Routes } from "react-router-dom";
import Public_Dashboard from "./pages/dashboard";
import About_us from "./pages/About_us";

const App = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-pink-200 to-pink-50">
      <Routes>
        <Route path="/" element={<Public_Dashboard/>}/>
         <Route path="/about" element={<About_us/>}/>
      </Routes>
    </div>
  );
};

export default App;
