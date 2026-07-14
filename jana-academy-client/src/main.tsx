import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "../src/Auth/AuthProvider.tsx";
import { Analytics } from "@vercel/analytics/react";
import { UIProvider } from "./context/UIContext.tsx";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <UIProvider>
      <AuthProvider>
        <App />
        <Analytics />
      </AuthProvider>
    </UIProvider>
  </BrowserRouter>,
);
