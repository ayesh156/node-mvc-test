// In-memory product catalog and data lookup helpers.
// Layer: Model

// Sample tour/package records used as the data source
const products = [
  {
    id: 1,
    name: "Authentic Sri Lankan Village Experience",
    description: "Explore traditional village life, cooking classes, and scenic nature walks.",
    price: 120,
  },
  {
    id: 2,
    name: "Eco Resort & Waterfall Safari",
    description: "2-night luxury eco resort stay with guided waterfall and wildlife tours.",
    price: 250,
  },
];

// Exported Model object providing data access methods for controllers
export const ProductModel = {
  // Finds a single product by its numeric ID.
  // Receives `id` (string or number from the URL) and returns the matching product object, or null if not found.
  getById(id) {
    return products.find((p) => p.id === Number(id)) || null;
  },
};