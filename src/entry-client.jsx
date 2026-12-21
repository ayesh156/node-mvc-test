// Client-side React entry point that attaches event listeners to the server-rendered HTML.
// Layer: Client Hydration

import React from "react";
import { hydrateRoot } from "react-dom/client";
import App from "./App.jsx";

// Read the initial product data injected by the server into the HTML <script> tag
const product = window.__INITIAL_DATA__;

// hydrateRoot attaches React event handlers (like button clicks) to the existing SSR DOM instead of re-rendering from scratch
hydrateRoot(document.getElementById("root"), <App product={product} />);