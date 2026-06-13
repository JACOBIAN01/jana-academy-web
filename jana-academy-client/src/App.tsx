import { Route,Routes } from "react-router-dom";
import Public_Dashboard from "./pages/home";
import About_us from "./pages/About_us";

const App = () => {
  return (
    <div >
      <Routes>
        <Route path="/" element={<Public_Dashboard/>}/>
         <Route path="/about" element={<About_us/>}/>
      </Routes>
    </div>
  );
};

export default App;
