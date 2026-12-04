import { AnimatePresence, motion } from "framer-motion";
import { Home, Info, Menu, UserRound, X, Image, Settings, HelpCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Logo from "../../assets/logo.png";
import { useAuth } from "../../Auth/AuthProvider";
import GoogleSignIn from "../Auth/GoogleSignIn";

type NavbarProps = {
  user?: {
    displayName: string | null;
    photoURL: string | null;
  } | null;
  /** The full-page sign-in screen has its own button, so it hides this one. */
  hideSignIn?: boolean;
};

export default function Navbar({ user, hideSignIn = false }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, appUser, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const userName = user?.displayName || "User";
  const firstName = userName.split(" ")[0];
  const points = appUser?.points || 0;
  const isActive = (path: string) => location.pathname === path;

  // Escape closes the phone menu (a pop-up open over the page gets it first),
  // and focus goes back to the menu button if it was in the menu.
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[aria-modal="true"]')) return;
      setIsMenuOpen(false);
      if (navRef.current?.contains(document.activeElement)) menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  // Skips past the menu. The page's <main> is focusable only for the jump, so
  // clicking inside it later doesn't move focus to the whole page.
  function skipToMain(e: React.MouseEvent<HTMLAnchorElement>) {
    const main = document.getElementById("main");
    if (!main) return;
    e.preventDefault();
    main.setAttribute("tabindex", "-1");
    main.focus();
    main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
  }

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
    {
      label: "Quiz Arena",
      path: "/quiz-arena",
      icon: HelpCircle,
      onClick: () => handleNavigate("/quiz-arena"),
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
    <>
      {/* First stop for Tab on every page; shows only when focused. */}
      <a
        href="#main"
        onClick={skipToMain}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-rose-700 focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-rose-500"
      >
        Skip to main content
      </a>
      <motion.nav
        ref={navRef}
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="sticky top-3 z-50 w-[96%] max-w-7xl mx-auto rounded-3xl md:rounded-full bg-white/95 shadow-lg shadow-rose-100/60 ring-1 ring-gray-100 backdrop-blur px-4 py-2.5 md:px-6"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleHomeNavigate}
            className="flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-500 flex-shrink-0"
            aria-label="Go to home page"
          >
            <img
              className="h-10 w-10 rounded-full object-cover md:h-11 md:w-11"
              src={Logo}
              alt="Jana Academy"
            />
            <span className="hidden sm:inline text-base md:text-lg lg:text-xl font-black text-rose-600 tracking-tight">
              Jana Academy
            </span>
          </button>

          <div className="hidden items-center gap-1 lg:gap-1.5 md:flex">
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
                  className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs lg:px-4 lg:py-2.5 lg:text-sm font-bold tracking-tight whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${isActive(item.path)
                      ? "bg-rose-50 text-rose-700"
                      : "text-gray-700 hover:bg-gray-50/70 hover:text-rose-600"
                    }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </motion.button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {user && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleProfileNavigate}
                className={`flex items-center gap-1.5 rounded-full p-1 pr-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 md:pr-3 flex-shrink-0 ${isActive("/profile")
                    ? "bg-rose-50 text-rose-700"
                    : "hover:bg-pink-50 text-gray-700"
                  }`}
                aria-label="Open profile page"
                aria-current={isActive("/profile") ? "page" : undefined}
              >
                <span className="hidden lg:inline text-xs font-bold text-gray-600 tracking-tight whitespace-nowrap">
                  Welcome, {firstName}
                </span>

                <img
                  src={user.photoURL || Logo}
                  alt={userName}
                  title={userName}
                  className="h-8 w-8 md:h-9 md:w-9 rounded-full border border-pink-200 object-cover flex-shrink-0"
                />
                <span className="flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-black text-orange-700 flex-shrink-0">
                  🔥 {points}
                </span>
              </motion.button>
            )}

            {/* Public pages need a way in; hidden while Firebase restores a session. */}
            {!user && !loading && !hideSignIn && <GoogleSignIn compact />}

            <motion.button
              ref={menuButtonRef}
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
                          ? "bg-rose-50 text-rose-700"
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
                        ? "bg-rose-50 text-rose-700"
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
    </>
  );
}
