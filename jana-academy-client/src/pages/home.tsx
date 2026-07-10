import logo from "../assets/logo.png";
import Navbar from "../components/navbar";
import News from "../components/news";
import SignUpButton from "../components/googleSignIn";
import { useAuth } from "../Auth/AuthProvider";
import JAQPL from "../components/jaqpl";
import YearlyQuizResults from "../components/yearlyQuizResults";
import ProfileLoader from "../components/profileLoader";

const Home = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <ProfileLoader />;
  }

  if (!user) {
    return (
      <>
        <AskSignIn />
      </>
    );
  }
  return (
    <>
      <Navbar user={user} />
      <News />
      <JAQPL />
      <YearlyQuizResults />
    </>
  );
};

export default Home;

export function AskSignIn() {
  const { user } = useAuth();
  return (
    <>
      <div className="min-h-screen bg-linear-to-b from-pink-50 via-white to-pink-100">
        <Navbar user={user} />

        <main className="flex flex-col items-center justify-center px-6 py-16">
          <img
            src={logo}
            alt="Jana Academy"
            className="w-48 h-48 rounded-full shadow-xl"
          />

          {/* Brand */}
          <h1 className="mt-8 text-6xl font-bold text-[#FF174F] tracking-wide">
            Jana Academy
          </h1>

          <p className="mt-4 text-lg text-gray-600 text-center max-w-xl">
            "Empowering Education, Creativity & Culture Since 2019"
          </p>

          {/* Google Sign In Component */}
          <div className="mt-10">
            <SignUpButton />
          </div>
        </main>
      </div>
    </>
  );
}
