import { AnimatePresence, motion } from "framer-motion";
import { Flame, Home, Info, Menu, UserRound, X, Image, Settings, HelpCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Logo from "../../assets/logo.png";
import { useAuth } from "../../Auth/AuthProvider";
import GoogleSignIn from "../Auth/GoogleSignIn";
import { pagePath } from "../../utils/pagePath";
import UserPhoto from "../UI/UserPhoto";
import Paar from "../UI/Paar";

// Links in the bar fill its height, so the current page's red underline sits
// on the woven band below.
const BAR_LINK =
  "relative flex items-center whitespace-nowrap transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-laal-500";
const CURRENT_BAR = "after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:bg-laal-600";

// The phone menu marks the current page with a red bar on its left edge.
const MENU_LINK =
  "flex min-h-12 items-center gap-3 rounded-sm border-l-[3px] px-4 text-left font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laal-500";
const MENU_CURRENT = "border-laal-600 bg-laal-50 text-laal-700";
const MENU_OTHER = "border-transparent text-stone-700 hover:bg-stone-50 hover:text-laal-700";

type NavbarProps = {
  user?: {
    displayName: string | null;
    photoURL: string | null;
  } | null;
  /** The full-page sign-in screen has its own button, so it hides this one. */
  hideSignIn?: boolean;
};

export default function Navbar({ user, hideSignIn = false }: NavbarProps) {
  const location = useLocation();
  const { role, appUser, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const userName = user?.displayName || "User";
  const firstName = userName.split(" ")[0];
  const points = appUser?.points || 0;
  const isActive = (path: string) => pagePath(location.pathname) === path;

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

  const closeMenu = () => setIsMenuOpen(false);

  const navItems = [
    { label: "Home", path: "/", icon: Home },
    { label: "About Us", path: "/about", icon: Info },
    { label: "Gallery", path: "/gallery", icon: Image },
    { label: "Quiz Arena", path: "/quiz-arena", icon: HelpCircle },
  ];

  if (role === "Admin" || role === "Super_Admin") {
    navItems.push({ label: "Manage", path: "/manage", icon: Settings });
  }

  return (
    <>
      {/* First stop for Tab on every page; shows only when focused. */}
      <a
        href="#main"
        onClick={skipToMain}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-white focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-laal-700 focus:outline-2 focus:outline-offset-2 focus:outline-laal-500"
      >
        Skip to main content
      </a>
      <nav
        ref={navRef}
        // Tabbing out of the open phone menu closes it, so the menu can't
        // cover whatever gets focus next. Focus leaving the window (no
        // relatedTarget, e.g. the Google sign-in pop-up) leaves it open.
        onBlur={(e) => {
          if (isMenuOpen && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
            setIsMenuOpen(false);
          }
        }}
        className="sticky top-0 z-50 bg-white"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 md:px-6">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-laal-500 flex-shrink-0"
            aria-label="Jana Academy home"
          >
            <img
              className="h-10 w-10 rounded-full object-cover md:h-11 md:w-11"
              src={Logo}
              alt=""
            />
            <span className="hidden sm:inline font-display text-xl lg:text-2xl text-laal-700 whitespace-nowrap">
              Jana Academy
            </span>
          </Link>

          <div className="hidden h-full items-stretch md:flex">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive(item.path) ? "page" : undefined}
                className={`${BAR_LINK} px-2.5 lg:px-4 text-sm font-semibold ${isActive(item.path)
                  ? `text-laal-700 ${CURRENT_BAR}`
                  : "text-stone-700 hover:text-laal-700"
                  }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex h-full items-stretch gap-1.5 flex-shrink-0">
            {user && (
              <Link
                to="/profile"
                onClick={closeMenu}
                className={`${BAR_LINK} gap-2 px-1 md:px-2 ${isActive("/profile")
                  ? `text-laal-700 ${CURRENT_BAR}`
                  : "text-stone-700 hover:text-laal-700"
                  }`}
                aria-current={isActive("/profile") ? "page" : undefined}
              >
                {/* Read as "Profile: Welcome, Ana, 80 points". */}
                <span className="sr-only">Profile: </span>
                <span className="hidden lg:inline text-sm font-semibold whitespace-nowrap">
                  Welcome, {firstName}
                </span>

                {/* The full name on hover, for mouse users. Hidden from screen
                    readers, so they don't hear the name as an extra description. */}
                <span
                  aria-hidden="true"
                  title={user.displayName || undefined}
                  className="flex flex-shrink-0"
                >
                  <UserPhoto
                    src={[user.photoURL, appUser?.photoURL]}
                    className="h-8 w-8 md:h-9 md:w-9 rounded-full border border-stone-200 object-cover"
                  />
                </span>
                <span className="flex items-center gap-1 rounded-sm bg-zari-50 px-1.5 py-0.5 text-xs font-bold text-zari-800 flex-shrink-0">
                  <Flame aria-hidden="true" className="h-3.5 w-3.5 text-laal-600" />
                  {points}
                  <span className="sr-only"> points</span>
                </span>
              </Link>
            )}

            {/* Public pages need a way in; hidden while Firebase restores a session. */}
            {!user && !loading && !hideSignIn && (
              <div className="flex items-center">
                <GoogleSignIn compact />
              </div>
            )}

            <div className="flex items-center md:hidden">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setIsMenuOpen((current) => !current)}
                className="grid h-11 w-11 place-items-center rounded-sm text-stone-700 transition hover:bg-laal-50 hover:text-laal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laal-500"
                aria-label="Toggle navigation menu"
                aria-expanded={isMenuOpen}
              >
                {isMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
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
              <div className="grid gap-1 border-t border-stone-200 px-4 py-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={closeMenu}
                      aria-current={isActive(item.path) ? "page" : undefined}
                      className={`${MENU_LINK} ${isActive(item.path) ? MENU_CURRENT : MENU_OTHER}`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  );
                })}

                {user && (
                  <Link
                    to="/profile"
                    onClick={closeMenu}
                    aria-current={isActive("/profile") ? "page" : undefined}
                    className={`${MENU_LINK} ${isActive("/profile") ? MENU_CURRENT : MENU_OTHER}`}
                  >
                    <UserRound className="h-5 w-5" />
                    Profile
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <Paar edge="bottom" />
      </nav>
    </>
  );
}
