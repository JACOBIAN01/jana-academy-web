import { useNavigate } from "react-router-dom";
import Logo from "../assets/logo.png";

type NavbarProps = {
  user?: {
    displayName: string;
    photoURL: string;
  } | null;
};

export default function Navbar({ user }: NavbarProps) {
  const navigate = useNavigate();

  function handleAboutNavigate() {
    navigate("/about");
  }
  function handleHomeNavigate() {
    navigate("/");
  }
  return (
    <nav className="w-11/12 max-w-6xl mx-auto mt-3 rounded-full bg-white shadow-md px-8 py-3 flex items-center justify-between">
      {/* Left */}
      <div className="flex items-center gap-3">
        <img
          className="h-12 w-12 rounded-full object-cover"
          src={Logo}
          alt="Logo"
        />
        <span className="text-2xl font-bold text-rose-600">Jana Academy</span>
      </div>

      {/* Center */}
      <div className="flex items-center gap-10">
        <button
          onClick={handleHomeNavigate}
          className="font-semibold text-gray-700 hover:text-rose-600"
        >
          Home
        </button>

        <button
          onClick={handleAboutNavigate}
          className="font-semibold text-gray-700 hover:text-rose-600"
        >
          About Us
        </button>
      </div>

      {/* Right */}
     {user && (
  <div className="flex items-center gap-3 rounded-full px-2 py-1 hover:bg-pink-50 transition">
    <span className="font-semibold text-gray-700">
       Welcome, {user.displayName.split(" ")[0]}
    </span>

    <img
      src={user.photoURL}
      alt={user.displayName}
      title={user.displayName}
      className="h-11 w-11 rounded-full border-2 border-pink-300"
    />
  </div>
)}
    </nav>
  );
}
