import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Бібліотеки підтягуються через importmap з esm.sh, тож власний пакет лишається крихітним.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      external: ["react", "react-dom/client", "react/jsx-runtime", "@supabase/supabase-js"],
    },
  },
});
