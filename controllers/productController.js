import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ProductModel } from "../models/productModel.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

let prodTemplate = null;
let prodRender = null;

export const ProductController = {
  async showProduct(req, res) {
    try {
      const id = req.params.id || 1;
      const product = ProductModel.getById(id);

      let template;
      let render;

      if (!isProd) {
        const vite = req.app.get("vite");
        template = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf-8");
        template = await vite.transformIndexHtml(req.originalUrl, template);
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
      const safeJson = JSON.stringify(product ?? null).replace(/</g, "\\u003c");

      const html = template
        .replace("<!--ssr-title-->", product ? product.name : "Not Found")
        .replace("<!--ssr-outlet-->", appHtml)
        .replace(
          "<!--initial-data-->",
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