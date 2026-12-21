import express from "express";
import productRoutes from "./routes/productRoutes.js";

const isProd = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
    app.use(vite.middlewares);
    app.set("vite", vite);
  } else {
    app.use(express.static("dist/client", { index: false }));
  }

  app.use("/", productRoutes);

  app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
  });
}

startServer();