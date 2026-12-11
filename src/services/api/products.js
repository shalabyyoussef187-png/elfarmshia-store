import { buildEntry, searchIndex } from "../../utils/catalogSearch";
import axios from "axios";
import { PLACEHOLDER_IMAGE } from "../../utils/placeholder";

export const API_BASE_URL = "https://elfarmshia-backend.vercel.app/api";

// The API stores one `category` string per product and adds `categoryPath`
// ("القسم - القسم الفرعي"). Every list, tree and filter in the app works on the
// full path, so the catalog is normalised once, here.
const withCategoryPath = (p) =>
  p && p.categoryPath && p.categoryPath !== p.category
    ? { ...p, dbCategory: p.category, category: p.categoryPath }
    : p;

const FALLBACK_IMAGE = PLACEHOLDER_IMAGE;

/**
 * Compute the original (pre-discount) price for display purposes.
 */
const computeOriginalPrice = (product) => {
  const current = parseFloat(product.price) || 0;
  if (product.isOffer) {
    if (product.offerDiscountPercent > 0) {
      return Math.round(current / (1 - product.offerDiscountPercent / 100));
    }
    if (product.offerDiscountAmount > 0) {
      return current + product.offerDiscountAmount;
    }
  }
  return null;
};

/**
 * Transform a raw API product into the shape used throughout the app.
 * ⚠️  Field names corrected to match real API response:
 *   product.id          (not _id)
 *   product.imageUrl    (not image.url)
 *   product.imageThumbnailUrl (not image.thumbnailUrl)
 *   product.isAvailable (not inStock)
 */
export const transformProduct = (product) => ({
  id:                   product.id,
  name:                 product.name || "Unknown Product",
  description:          product.description || "",
  features:             product.features || "",
  usageInstructions:    product.usageInstructions || "",
  warnings:             product.warnings || "",
  productInfo:          product.productInfo || "",
  category:             product.categoryPath || product.category || null,
  parentCategory:       product.parentCategory || null,
  subcategory:          product.subcategory || null,
  brand:                product.brand || null,
  price:                parseFloat(product.price) || 0,
  originalPrice:        computeOriginalPrice(product),
  quantity:             product.quantity ?? null,
  // images – support up to 3 slots from API
  image:                product.imageUrl  || product.image  || FALLBACK_IMAGE,
  thumbnailUrl:         product.imageThumbnailUrl  || null,
  image2:               product.imageUrl2 || null,
  thumbnailUrl2:        product.imageThumbnailUrl2 || null,
  image3:               product.imageUrl3 || null,
  thumbnailUrl3:        product.imageThumbnailUrl3 || null,
  isAvailable:          product.isAvailable !== false,
  isBestSeller:         product.isBestSeller || false,
  isOffer:              product.isOffer || false,
  discount:             product.isOffer ? (product.offerDiscountPercent || 0) : 0,
  discountAmount:       product.isOffer ? (product.offerDiscountAmount  || 0) : 0,
});

/**
 * Fetch products from the API.
 * @param {Object} params - Query parameters
 * @param {number} params.page
 * @param {number} params.limit
 * @param {string} params.category
 * @param {string} params.brand
 * @param {string} params.search
 * @returns {Promise<{ data: Array, pagination: Object }>}
 */
let catalogPromise = null;
export const loadCatalog = () => {
  if (!catalogPromise) {
    catalogPromise = (async () => {
      // One big request (the API accepts limit=2000: one request for the whole catalog).
      // If the catalog ever outgrows it, the remaining pages are fetched after.
      const LIMIT = 2000;
      const first = await axios.get(`${API_BASE_URL}/products`, { params: { page: 1, limit: LIMIT } });
      const out = [...(first.data?.data || [])].map(withCategoryPath);
      const pages = first.data?.pagination?.pages || 1;
      for (let page = 2; page <= pages; page += 1) {
        const res = await axios.get(`${API_BASE_URL}/products`, { params: { page, limit: LIMIT } });
        out.push(...(res.data?.data || []).map(withCategoryPath));
      }
      return out;
    })().catch((e) => {
      catalogPromise = null;
      throw e;
    });
  }
  return catalogPromise;
};

export const fetchProducts = async ({
  page = 1,
  limit = 20,
  category = "",
  brand = "",
  search = "",
} = {}) => {
  // Text search: match on the full catalog (Arabic, digits, typos), same as the header suggestions.
  if (search) {
    try {
      const all = await loadCatalog();
      const entries = all.map((p) => ({ ...buildEntry(p), raw: p }));
      let found = searchIndex(entries, search, Infinity).items.map((e) => e.raw);
      if (category) found = found.filter((p) => p.category === category);
      if (brand) found = found.filter((p) => p.brand === brand);
      const total = found.length;
      const pages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      return {
        data: found.slice(start, start + limit),
        pagination: { total, page, pages, limit, next: page < pages ? page + 1 : null, prev: page > 1 ? page - 1 : null },
      };
    } catch (err) {
      console.warn("Catalog search failed, using server search:", err.message);
    }
  }

  const params = { page, limit };
  // The server filters on the stored `category` value, which is the main
  // category; a sub-category path is narrowed down after the response.
  if (category) params.category = String(category).split(" - ")[0];
  if (brand) params.brand = brand;
  if (search) params.search = search;

  // No sample data: if the server fails, the error reaches the page (error + retry state).
  const response = await axios.get(`${API_BASE_URL}/products`, { params });
  const body = response.data;
  if (!body?.success || !Array.isArray(body.data)) {
    throw new Error("Unexpected response from the products API");
  }
  let data = body.data;
  if (category && String(category).includes(" - ")) {
    const exact = data.filter((p) => (p.categoryPath || p.category) === category);
    if (exact.length) data = exact;
  }
  return { data: data.map(withCategoryPath), pagination: body.pagination || null };
};

/**
 * Fetch ALL products (up to limit=35) for home page in one shot.
 * Caller can filter by isBestSeller / isOffer client-side.
 */
export const fetchAllProducts = async (limit = 35) => {
  const response = await fetchProducts({ page: 1, limit });
  return response.data.map(transformProduct);
};

/**
 * Fetch best-seller products (isBestSeller flag).
 * Reuses fetchAllProducts — no extra network call if used with useHomeData.
 */
export const fetchBestSellers = async () => {
  const all = await fetchAllProducts(35);
  const sellers = all.filter((p) => p.isBestSeller);
  return sellers.length > 0 ? sellers : all.slice(0, 8);
};

/**
 * Fetch discounted / offer products (isOffer flag).
 * Reuses fetchAllProducts — no extra network call if used with useHomeData.
 */
export const fetchDiscountProducts = async () => {
  const all = await fetchAllProducts(35);
  return all.filter((p) => p.isOffer).slice(0, 8);
};

/**
 * Fetch a single product by ID.
 */
export const getProductById = async (id) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/products/${id}`);
    // The API returns the product object directly (older versions wrapped it
    // in { success, data }), so accept both shapes.
    const body = response.data;
    const item = body?.data && body?.success ? body.data : body;
    if (item && item.id && item.name) {
      return transformProduct(item);
    }
  } catch (err) {
    console.error("Failed to fetch product by ID, trying fallback list:", err);
  }
  // Fallback
  const all = await fetchAllProducts(50);
  return all.find((p) => String(p.id) === String(id) || String(p._id) === String(id)) || null;
};
