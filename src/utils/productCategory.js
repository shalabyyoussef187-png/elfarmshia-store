// The category a product belongs to, as { name, parent } — the two parts the
// category icons are chosen from. The API stores one path string per product
// ("الأدوية والعلاجات - العيون"), so both a leaf and a bare parent work here.
export const categoryOfProduct = (product) => {
  const parts = String(product?.category || "")
    .split(" - ")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    name: product?.subcategory || parts[parts.length - 1] || product?.parentCategory || "",
    parent: product?.parentCategory || (parts.length > 1 ? parts[0] : ""),
  };
};

export default categoryOfProduct;
