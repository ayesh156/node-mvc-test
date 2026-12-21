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

export const ProductModel = {
  getById(id) {
    return products.find((p) => p.id === Number(id)) || null;
  },
};