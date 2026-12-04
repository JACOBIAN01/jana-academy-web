import logo from "../../assets/logo.png";
import Navbar from "../Navbar/Navbar";
import GoogleSignIn from "./GoogleSignIn";
import { useAuth } from "../../Auth/AuthProvider";

export default function AskSignIn() {
  const { user } = useAuth();
  return (
    <>
      <div className="min-h-screen bg-linear-to-b from-pink-50 via-white to-pink-100">
        <Navbar user={user} hideSignIn />

        <main id="main" className="flex flex-col items-center justify-center px-6 py-16">
          <img
            src={logo}
            alt="Jana Academy"
            className="w-48 h-48 rounded-full shadow-xl"
          />

          {/* Brand */}
          <h1 className="mt-8 text-6xl font-bold text-rose-600 tracking-wide">
            Jana Academy
          </h1>

          <p className="mt-4 text-lg text-gray-600 text-center max-w-xl">
            "Empowering Education, Creativity & Culture Since 2019"
          </p>

          {/* Google Sign In Component */}
          <div className="mt-10">
            <GoogleSignIn />
          </div>
        </main>
      </div>
    </>
  );
}
