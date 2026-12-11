import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Sends /api requests from the React dev server to your Express server
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:5000" },
  },
});
