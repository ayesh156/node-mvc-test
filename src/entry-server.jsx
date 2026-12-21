// Server-side React entry point that converts the App component into an HTML string for SSR.
// Layer: View (SSR Renderer)

import React from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

// Renders the App component to a static HTML string on the server.
// Receives `product` (product object or null) and returns the rendered HTML string for <!--ssr-outlet-->.
export function render(product) {
  // renderToString generates HTML on the server (unlike hydrateRoot, which runs in the browser to attach events)
  return renderToString(<App product={product} />);
}