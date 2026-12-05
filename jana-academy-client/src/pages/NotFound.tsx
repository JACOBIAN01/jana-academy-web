import { Link } from "react-router-dom";
import { Home as HomeIcon } from "lucide-react";
import Navbar from "../components/Navbar/Navbar";
import { useAuth } from "../Auth/AuthProvider";

/** Shown for any address the site has no page for, such as a mistyped link. */
const NotFound = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Every address gets a normal page from the server, so this keeps
          mistyped links out of search results. React moves it into <head>
          and takes it out again when another page shows. */}
      <meta name="robots" content="noindex" />
      <Navbar user={user} />
      <main id="main" className="flex-1 flex items-center justify-center p-4">
        <div className="bg-white rounded-md p-8 max-w-sm w-full text-center border border-stone-200 space-y-5">
          <h1 className="text-2xl text-stone-900">Page not found</h1>
          <p className="text-sm text-stone-500">
            There's no page at this address. The link may be mistyped or out of date.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 bg-laal-600 hover:bg-laal-700 text-white font-semibold px-5 py-2.5 rounded-sm transition"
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
