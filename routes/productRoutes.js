// Defines URL routes for product pages and maps them to controller handlers.
// Layer: Route

import express from "express";
import { ProductController } from "../controllers/productController.js";

const router = express.Router();

// Home route: renders the default product (ID 1) via SSR
router.get("/", ProductController.showProduct);

// Product detail route: renders the product matching the `:id` URL parameter via SSR
router.get("/product/:id", ProductController.showProduct);

export default router;