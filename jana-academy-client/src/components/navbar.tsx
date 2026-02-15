import { useState } from "react";
import logo from "../assets/logo.png";
import { useNavigate } from "react-router-dom"; 


const Navbar = () => {
  const [open, setOpen] = useState(false);

  return (
    <nav
      className="fixed top-4 left-1/2 -translate-x-1/2 w-[94%] md:w-[70%]
                 bg-white/20 backdrop-blur-lg
                 border border-white/30
                 rounded-2xl px-4 md:px-6 py-3
                 flex items-center justify-between"
    >
      <Logo />

      <div className="hidden md:flex items-center gap-8">
        <CTA />
        <GetStarted />
      </div>
      <button
        onClick={() => setOpen(!open)}
        className="md:hidden text-2xl text-pink-700"
      >
        {open ? "✕" : "☰"}
      </button>

      {open && (
        <div
          className="absolute top-full left-0 w-full mt-3
                     bg-white/20 backdrop-blur-lg
                     border border-white/30
                     rounded-xl p-4
                     flex flex-col gap-4 md:hidden"
        >
          <CTA mobile />
          <GetStarted full />
        </div>
      )}
    </nav>
  );
};

export default Navbar;

const Logo = () => {
  return (
    <div className="flex items-center gap-2">
      <img
        src={logo}
        alt="Jana Academy Logo"
        className="w-10 h-10 md:w-12 md:h-12 rounded-full border border-white/40"
      />
      <span className="text-base md:text-lg font-semibold tracking-tight text-pink-700">
        Jana Academy
      </span>
    </div>
  );
};

interface CTAProps {
  mobile?: boolean;
}

const CTA = ({ mobile = false }: CTAProps) => {
  const navigate = useNavigate();
  const handleAboutUs = ()=>{
    navigate("/about")
  }
  const handleHome = ()=>{
    navigate("/")
  }
  return (
    <div
      className={`flex ${
        mobile ? "flex-col gap-3" : "items-center gap-6"
      } text-sm font-medium text-pink-800`}
    >
      <button
      onClick={handleHome}
        className="px-3 py-1.5 rounded-full
                   bg-white/30 border border-white/40
                   hover:bg-white/40 transition"
      >
        Home
      </button>

      <button onClick={handleAboutUs} className="hover:text-pink-600 transition">
        About Us
      </button>

      <button className="hover:text-pink-600 transition">
        Blogs
      </button>
    </div>
  );
};

interface GetStartedProps {
  full?: boolean;
}

const GetStarted = ({ full = false }: GetStartedProps) => {
  return (
    <button
      className={`px-4 py-2 text-sm font-semibold
                  text-white bg-pink-500/90
                  rounded-full shadow-md
                  hover:bg-pink-600
                  active:scale-95 transition
                  ${full ? "w-full" : ""}`}
    >
      Get Started
    </button>
  );
};
