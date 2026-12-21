import express from "express";
import productRoutes from "../routes/productRoutes.js";

const app = express();
app.use("/", productRoutes);

export default app;