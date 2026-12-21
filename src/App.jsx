// Main React UI component rendered both on the server (SSR) and hydrated on the client.
// Layer: View (React Component)

import React, { useState } from "react";

// Displays product details, an interactive "Interested" counter, and navigation links between packages.
// Receives `{ product }` (product object or null) as props and returns JSX for the page UI.
export default function App({ product }) {
  const [likes, setLikes] = useState(0);

  if (!product) {
    return <h1 style={{ fontFamily: "sans-serif" }}>Package Not Found!</h1>;
  }

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: "600px", margin: "40px auto", padding: "20px", border: "1px solid #ddd", borderRadius: "10px" }}>
      <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "4px 10px", borderRadius: "5px", fontSize: "12px" }}>
        Node.js MVC + React SSR Demo
      </span>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <h3>Price: ${product.price}</h3>

      <button
        onClick={() => setLikes(likes + 1)}
        style={{ padding: "10px 16px", background: "#16a34a", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}
      >
        Interested ❤️ ({likes})
      </button>

      <div style={{ marginTop: "20px", fontSize: "14px" }}>
        <a href="/product/1" style={{ marginRight: "15px" }}>View Package 1</a>
        <a href="/product/2">View Package 2</a>
      </div>
    </div>
  );
}