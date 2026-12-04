import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "../src/Auth/AuthProvider.tsx";
import { Analytics } from "@vercel/analytics/react";
import { MotionConfig } from "framer-motion";
import { UIProvider } from "./context/UIContext.tsx";
import { reloadForNewVersion } from "./utils/chunkReload.ts";

// A page's code or styles failed to preload, usually because a deploy
// replaced them. Reload once for the new build; if that's not possible the
// error goes on to the page's error boundary.
window.addEventListener("vite:preloadError", (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

// reducedMotion="user": with "Reduce motion" on, framer-motion skips slides,
// lifts and scaling and only fades.
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      <UIProvider>
        <AuthProvider>
          <App />
          <Analytics />
        </AuthProvider>
      </UIProvider>
    </MotionConfig>
  </BrowserRouter>,
);
