import Navbar from "../components/Navbar/Navbar";
import News from "../components/News/News";
import { useAuth } from "../Auth/AuthProvider";
import JAQPL from "../components/Quiz/JAQPL";
import YearlyQuizResults from "../components/Quiz/YearlyQuizResults";
import ProfileLoader from "../components/Profile/ProfileLoader";
import AskSignIn from "../components/Auth/AskSignIn";
import TodaysSpecial from "../components/Special/TodaysSpecial";
import UpcomingEvent from "../components/Special/UpcomingEvent";
import TestYourKnowledge from "../components/Quiz/TestYourKnowledge";
import Footer from "../components/Footer/Footer";

const Home = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <ProfileLoader />;
  }

  if (!user) {
    return <AskSignIn />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50">
      <Navbar user={user} />
      <div className="flex-1">
        <div className="max-w-7xl mx-auto px-4 py-6 grid md:grid-cols-2 gap-6">
          <TodaysSpecial />
          <UpcomingEvent />
        </div>
        <News />
        <TestYourKnowledge />
        <JAQPL />
        <YearlyQuizResults />
      </div>
      <Footer />
    </div>
  );
};

export default Home;
