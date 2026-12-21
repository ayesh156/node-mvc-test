// Handles incoming product requests, loads data from the Model, renders React HTML on the server, and sends the final page.
// Layer: Controller

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ProductModel } from "../models/productModel.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Switch between dev (Vite middleware) and prod (pre-built dist/ files) using NODE_ENV or Vercel's environment flag
const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

// Cached production template and SSR render function to avoid re-reading/re-importing on every request
let prodTemplate = null;
let prodRender = null;

// Controller object grouping product request handlers
export const ProductController = {
  // Renders a product page using Server-Side Rendering (SSR) and injects initial data for client hydration.
  // Receives Express `req` and `res`, sends a 200 HTML response (or 500 on error), and returns nothing.
  async showProduct(req, res) {
    try {
      const id = req.params.id || 1;
      const product = ProductModel.getById(id);

      let template;
      let render;

      if (!isProd) {
        const vite = req.app.get("vite");
        template = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf-8");
        // Let Vite inject its HMR client and transform module imports in index.html
        template = await vite.transformIndexHtml(req.originalUrl, template);
        // Load entry-server.jsx on the fly with Vite's SSR module loader (supports JSX and HMR)
        const ssrModule = await vite.ssrLoadModule("/src/entry-server.jsx");
        render = ssrModule.render;
      } else {
        if (!prodTemplate) {
          prodTemplate = fs.readFileSync(
            path.resolve(__dirname, "../dist/server/template.html"),
            "utf-8"
          );
        }
        if (!prodRender) {
          const mod = await import("../dist/server/entry-server.js");
          prodRender = mod.render;
        }
        template = prodTemplate;
        render = prodRender;
      }

      const appHtml = render(product);
      // Escape "<" as "\u003c" to prevent XSS (e.g., "</script>" inside product data breaking out of the script tag)
      const safeJson = JSON.stringify(product ?? null).replace(/</g, "\\u003c");

      const html = template
        .replace("<!--ssr-title-->", product ? product.name : "Not Found")
        .replace("<!--ssr-outlet-->", appHtml)
        .replace(
          "<!--initial-data-->",
          // Wrap the JSON in a full <script> tag on the server so the browser sets window.__INITIAL_DATA__ before hydration
          `<script>window.__INITIAL_DATA__ = ${safeJson};</script>`
        );

      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch (error) {
      const vite = req.app.get("vite");
      if (vite) vite.ssrFixStacktrace(error);
      console.error(error);
      res.status(500).end("Internal Server Error");
    }
  },
};