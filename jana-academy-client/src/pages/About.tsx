import { useAuth } from "../Auth/AuthProvider";
import AboutComponent from "../components/About/AboutComponent";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";

const About = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar user={user} />
      <main id="main" className="flex-1">
        <AboutComponent />
      </main>
      <Footer />
    </div>
  );
};

export default About;
