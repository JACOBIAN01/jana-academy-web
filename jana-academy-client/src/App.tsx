import { Route,Routes } from "react-router-dom";
import Home from "./pages/Home"
import About_us from "./pages/About";

const App = () => {
  return (
    <div >
      <Routes>
        <Route path="/" element={<Home/>}/>
         <Route path="/about" element={<About_us/>}/>
      </Routes>
    </div>
  );
};

export default App;
