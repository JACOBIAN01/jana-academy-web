import { useAuth } from "../Auth/AuthProvider";
import AboutComponent from "../components/About/AboutComponent";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";

const About = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50">
      <Navbar user={user} />
      <div className="flex-1">
        <AboutComponent />
      </div>
      <Footer />
    </div>
  );
};

export default About;
