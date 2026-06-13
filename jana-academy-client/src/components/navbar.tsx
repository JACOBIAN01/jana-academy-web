import Logo from "../assets/logo.png";

export default function Navbar() {
  return (
    <nav className="w-11/12 max-w-4xl mx-auto mt-3 rounded-full bg-white shadow-md px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <img
          className="h-10 w-10 rounded-full object-cover"
          src={Logo}
          alt="Logo"
        />
        <span className="text-xl font-semibold text-rose-600">Jana Academy</span>
      </div>

      <div className="flex gap-6">
        <button className="text-gray-700 font-bold hover:text-pink-600 transition-colors">
          Home
        </button>
        <button className="text-gray-700 font-bold hover:text-pink-600 transition-colors">
          About Us
        </button>
      </div>
    </nav>
  );
}