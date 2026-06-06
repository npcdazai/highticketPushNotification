import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Port 5173 is allow-listed by the backend CORS config, so dev requests to the
// notifications API work out of the box.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
