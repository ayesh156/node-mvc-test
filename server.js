// Local Express HTTP server that serves SSR pages in both development and production.
// Layer: Server

import express from "express";
import productRoutes from "./routes/productRoutes.js";

// Check whether the server is running in production mode
const isProd = process.env.NODE_ENV === "production";

// Initializes Express, configures Vite (dev) or static assets (prod), mounts routes, and starts listening on port 3000.
// Takes no parameters and returns a Promise that resolves once the server starts.
async function startServer() {
  const app = express();

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      // Run Vite as Express middleware instead of starting a separate Vite dev server
      server: { middlewareMode: true },
      // Disable Vite's default HTML serving so our Express controller handles SSR HTML responses
      appType: "custom",
    });
    app.use(vite.middlewares);
    app.set("vite", vite);
  } else {
    // Serve built client assets, but skip index.html so SSR routes still handle "/"
    app.use(express.static("dist/client", { index: false }));
  }

  // Mount MVC product routes for SSR page requests
  app.use("/", productRoutes);

  app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
  });
}

startServer();