import React from "react";
import { hydrateRoot } from "react-dom/client";
import App from "./App.jsx";

const product = window.__INITIAL_DATA__;

hydrateRoot(document.getElementById("root"), <App product={product} />);