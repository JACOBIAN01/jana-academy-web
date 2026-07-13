import { AnimatePresence, motion } from "framer-motion";
import { Home, Info, Menu, UserRound, X, Image, Settings } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Logo from "../../assets/logo.png";
import { useAuth } from "../../Auth/AuthProvider";

type NavbarProps = {
  user?: {
    displayName: string | null;
    photoURL: string | null;
  } | null;
};

export default function Navbar({ user }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, appUser } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const userName = user?.displayName || "User";
  const firstName = userName.split(" ")[0];
  const points = appUser?.points || 0;
  const isActive = (path: string) => location.pathname === path;

  function handleNavigate(path: string) {
    navigate(path);
    setIsMenuOpen(false);
  }

  function handleAboutNavigate() {
    handleNavigate("/about");
  }
  function handleHomeNavigate() {
    handleNavigate("/");
  }
  function handleProfileNavigate() {
    handleNavigate("/profile");
  }

  const navItems = [
    { label: "Home", path: "/", icon: Home, onClick: handleHomeNavigate },
    {
      label: "About Us",
      path: "/about",
      icon: Info,
      onClick: handleAboutNavigate,
    },
    {
      label: "Gallery",
      path: "/gallery",
      icon: Image,
      onClick: () => handleNavigate("/gallery"),
    },
  ];

  if (role === "Admin" || role === "Super_Admin") {
    navItems.push({
      label: "Manage",
      path: "/manage",
      icon: Settings,
      onClick: () => handleNavigate("/manage"),
    });
  }

  return (
    <motion.nav
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="sticky top-3 z-50 w-[94%] max-w-6xl mx-auto rounded-3xl md:rounded-full bg-white/95 shadow-lg shadow-rose-100/60 ring-1 ring-gray-100 backdrop-blur px-4 py-3 md:px-8"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleHomeNavigate}
          className="flex min-w-0 items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-500"
          aria-label="Go to home page"
        >
          <img
            className="h-11 w-11 rounded-full object-cover md:h-12 md:w-12"
            src={Logo}
            alt="Jana Academy"
          />
          <span className="truncate text-xl font-bold text-rose-600 md:text-2xl">
            Jana Academy
          </span>
        </button>

        <div className="hidden items-center gap-2 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.path}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={item.onClick}
                aria-current={isActive(item.path) ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-5 py-3 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${isActive(item.path)
                    ? "bg-rose-50 text-rose-600"
                    : "text-gray-700 hover:bg-gray-50 hover:text-rose-600"
                  }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </motion.button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleProfileNavigate}
              className={`flex items-center gap-2 rounded-full p-1.5 pr-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 md:pr-4 ${isActive("/profile")
                  ? "bg-rose-50 text-rose-600"
                  : "hover:bg-pink-50 text-gray-700"
                }`}
              aria-label="Open profile page"
              aria-current={isActive("/profile") ? "page" : undefined}
            >
              <span className="hidden font-semibold md:inline">
                Welcome, {firstName}
              </span>

              <img
                src={user.photoURL || Logo}
                alt={userName}
                title={userName}
                className="h-11 w-11 rounded-full border-2 border-pink-300 object-cover"
              />
              <span className="flex items-center gap-1 rounded-full bg-orange-50 px-2 py-1 text-md font-semibold text-orange-600">
                🔥 {points}
              </span>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsMenuOpen((current) => !current)}
            className="grid h-11 w-11 place-items-center rounded-full bg-gray-50 text-gray-700 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden md:hidden"
          >
            <div className="mt-4 grid gap-2 border-t border-gray-100 pt-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={item.onClick}
                    aria-current={isActive(item.path) ? "page" : undefined}
                    className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-left font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${isActive(item.path)
                        ? "bg-rose-50 text-rose-600"
                        : "text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </button>
                );
              })}

              {user && (
                <button
                  type="button"
                  onClick={handleProfileNavigate}
                  aria-current={isActive("/profile") ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-left font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${isActive("/profile")
                      ? "bg-rose-50 text-rose-600"
                      : "text-gray-700 hover:bg-gray-50"
                    }`}
                >
                  <UserRound className="h-5 w-5" />
                  Profile
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
