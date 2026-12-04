import Navbar from "../components/Navbar/Navbar";
import News from "../components/News/News";
import { useAuth } from "../Auth/AuthProvider";
import JAQPL from "../components/Quiz/JAQPL";
import YearlyQuizResults from "../components/Quiz/YearlyQuizResults";
import HomeBanner from "../components/Special/HomeBanner";
import TestYourKnowledge from "../components/Quiz/TestYourKnowledge";
import Footer from "../components/Footer/Footer";

const Home = () => {
  // Home is public; parts that need an account (answering the live question,
  // editing banners) check the user themselves.
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50">
      <Navbar user={user} />
      <main id="main" className="flex-1">
        <h1 className="sr-only">Jana Academy</h1>
        <div className="max-w-7xl mx-auto px-4 py-6 grid md:grid-cols-2 gap-6">
          <HomeBanner kind="special" />
          <HomeBanner kind="upcoming" />
        </div>
        <News />
        <TestYourKnowledge />
        <JAQPL />
        <YearlyQuizResults />
      </main>
      <Footer />
    </div>
  );
};

export default Home;
