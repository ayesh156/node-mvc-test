// Serverless Express entry point used when deploying the SSR app to Vercel.
// Layer: Server

import express from "express";
import productRoutes from "../routes/productRoutes.js";

const app = express();

// Mount product routes to handle all rewritten requests on Vercel
app.use("/", productRoutes);

// Export the Express app instance as the Vercel serverless handler
export default app;