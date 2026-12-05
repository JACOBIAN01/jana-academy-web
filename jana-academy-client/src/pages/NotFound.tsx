import { Link } from "react-router-dom";
import { Home as HomeIcon } from "lucide-react";
import Navbar from "../components/Navbar/Navbar";
import { useAuth } from "../Auth/AuthProvider";

/** Shown for any address the site has no page for, such as a mistyped link. */
const NotFound = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50">
      {/* Every address gets a normal page from the server, so this keeps
          mistyped links out of search results. React moves it into <head>
          and takes it out again when another page shows. */}
      <meta name="robots" content="noindex" />
      <Navbar user={user} />
      <main id="main" className="flex-1 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center border border-rose-100 shadow-xl space-y-5">
          <h1 className="text-xl font-bold text-gray-900">Page not found</h1>
          <p className="text-sm text-gray-500">
            There's no page at this address. The link may be mistyped or out of date.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-full transition"
          >
            <HomeIcon className="w-4 h-4" aria-hidden="true" />
            Go to the home page
          </Link>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
