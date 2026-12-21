// Vite configuration enabling React JSX transformation and bundling for client and SSR builds.
// Layer: Config

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Export Vite config with the official React plugin enabled
export default defineConfig({
  plugins: [react()],
});