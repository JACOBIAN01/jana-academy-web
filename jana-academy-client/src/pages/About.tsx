import { useAuth } from "../Auth/AuthProvider";
import AboutComp from "../components/AboutComponent";
import Navbar from "../components/navbar";

const About_us = () => {
  const { user } = useAuth();

  return (
    <div>
      <Navbar user={user} />
      <AboutComp />
    </div>
  );
};

export default About_us;
