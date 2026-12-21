import express from "express";
import { ProductController } from "../controllers/productController.js";

const router = express.Router();

router.get("/", ProductController.showProduct);
router.get("/product/:id", ProductController.showProduct);

export default router;