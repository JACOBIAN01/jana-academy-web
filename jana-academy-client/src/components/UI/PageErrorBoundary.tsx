import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { isChunkLoadError, reloadForNewVersion } from "../../utils/chunkReload";

type Props = {
  children: ReactNode;
  /** Changing it (e.g. the URL path) clears the error, so another page gets a fresh try. */
  resetKey: string;
};

type State = { error: unknown; hasError: boolean };

/**
 * Catches an error thrown while showing a page, including the page's code
 * failing to download, so one broken page never blanks the whole site.
 */
export default class PageErrorBoundary extends Component<Props, State> {
  state: State = { error: null, hasError: false };

  static getDerivedStateFromError(error: unknown): State {
    return { error, hasError: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("Page failed to load:", error, info.componentStack);
    if (isChunkLoadError(error)) reloadForNewVersion();
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null, hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const message = isChunkLoadError(this.state.error)
      ? "We couldn't load this page. Check your connection, then reload to get the latest version of the site."
      : "Something went wrong while showing this page. Reloading usually fixes it.";

    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-linear-to-b from-rose-50 via-white to-pink-50">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center border border-rose-100 shadow-xl space-y-5">
          <h1 className="text-xl font-bold text-gray-900">This page didn't load</h1>
          <p className="text-sm text-gray-500">{message}</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-full transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload page
            </button>
            <Link to="/" className="text-sm font-semibold text-rose-600 hover:text-rose-700">
              Go to the home page
            </Link>
          </div>
        </div>
      </main>
    );
  }
}
