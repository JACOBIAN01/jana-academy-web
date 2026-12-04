import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Large vendors get their own chunks so they stay cached across app deploys.
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          // React has its own chunk; otherwise Rollup folds it into whichever
          // vendor chunk imports it first (framer-motion).
          if (
            /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(
              id,
            )
          ) {
            return "react";
          }
          if (/[\\/]node_modules[\\/](@firebase|firebase)[\\/]/.test(id)) {
            return "firebase";
          }
          if (
            /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(
              id,
            )
          ) {
            return "framer-motion";
          }
        },
      },
    },
  },
});
