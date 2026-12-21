import axios from "axios";
import { PLACEHOLDER_IMAGE } from "../../utils/placeholder";
import { isWatermarkedImage } from "../../data/watermarkedImages";

export const API_BASE_URL = "https://elfarmshia-backend.vercel.app/api";

// One shared client: the API answers in ~0.3s for a page of products, and every
// list in the app asks the server for just the page it shows (17,545 products
// are never downloaded to the browser any more).
const api = axios.create({ baseURL: API_BASE_URL, timeout: 20000 });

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
 */
// A photo that shows another site's watermark is dropped here, once, so every
// surface (card, product page, search, cart) falls back to the category icon.
const usableImage = (url) => (isWatermarkedImage(url) ? null : url || null);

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
  image:                usableImage(product.imageUrl || product.image) || FALLBACK_IMAGE,
  thumbnailUrl:         usableImage(product.imageThumbnailUrl),
  image2:               usableImage(product.imageUrl2),
  thumbnailUrl2:        usableImage(product.imageThumbnailUrl2),
  image3:               usableImage(product.imageUrl3),
  thumbnailUrl3:        usableImage(product.imageThumbnailUrl3),
  isAvailable:          product.isAvailable !== false,
  isBestSeller:         product.isBestSeller || false,
  isOffer:              product.isOffer || false,
  discount:             product.isOffer ? (product.offerDiscountPercent || 0) : 0,
  discountAmount:       product.isOffer ? (product.offerDiscountAmount  || 0) : 0,
});

// Query params for one page of the products API. Everything the storefront
// filters or sorts by is done by the server, so a page is always correct and
// never depends on what was downloaded before.
const buildParams = ({
  page = 1,
  limit = 24,
  category = "",
  brand = "",
  search = "",
  availability = "",
  offersOnly = false,
  maxPrice = null,
  minPrice = null,
  sort = "",
} = {}) => {
  const params = { page, limit };
  if (search) params.search = search;
  if (category) params.category = category;
  if (brand) params.brand = brand;
  if (availability === "instock") params.isAvailable = "true";
  if (availability === "outofstock") params.isAvailable = "false";
  if (offersOnly) params.onOffer = "true";
  if (minPrice != null) params.minPrice = minPrice;
  if (maxPrice != null) params.maxPrice = maxPrice;
  if (sort) params.sort = sort;
  return params;
};

/**
 * Fetch one page of products (filtering, sorting and paging happen server-side).
 * @returns {Promise<{ data: Array, pagination: Object|null }>}
 */
export const fetchProducts = async (options = {}) => {
  const response = await api.get("/products", { params: buildParams(options) });
  const body = response.data;
  if (!body?.success || !Array.isArray(body.data)) {
    throw new Error("Unexpected response from the products API");
  }
  return { data: body.data.map(withCategoryPath), pagination: body.pagination || null };
};

/** How many products match a filter (one product is fetched, only the total is used). */
export const countProducts = async (options = {}) => {
  const response = await api.get("/products", { params: buildParams({ ...options, page: 1, limit: 1 }) });
  return response.data?.pagination?.total ?? 0;
};

/** Highest price in a scope (one product, sorted by price desc). */
export const maxPriceOf = async (options = {}) => {
  const response = await api.get("/products", {
    params: buildParams({ ...options, page: 1, limit: 1, sort: "price_desc" }),
  });
  const first = response.data?.data?.[0];
  return first ? parseFloat(first.price) || 0 : 0;
};

/** Main departments with sub-categories and product counts (one small request). */
export const fetchCategoryTree = async () => {
  const response = await api.get("/categories/tree");
  const body = response.data;
  if (!body?.success || !Array.isArray(body.parents)) {
    throw new Error("Unexpected response from the categories API");
  }
  return { total: body.total || 0, parents: body.parents };
};

/** Brand names (used by the products filter). */
export const fetchBrandNames = async () => {
  const response = await api.get("/brands");
  const rows = response.data?.data;
  if (!Array.isArray(rows)) return [];
  return [...new Set(rows.map((b) => b?.name).filter(Boolean))].sort((a, b) => a.localeCompare(b));
};

/**
 * Home page slices (best sellers / offers) from one small page of products.
 */
export const fetchAllProducts = async (limit = 35) => {
  const response = await fetchProducts({ page: 1, limit });
  return response.data.map(transformProduct);
};

export const fetchBestSellers = async () => {
  const all = await fetchAllProducts(35);
  const sellers = all.filter((p) => p.isBestSeller);
  return sellers.length > 0 ? sellers : all.slice(0, 8);
};

export const fetchDiscountProducts = async () => {
  const all = await fetchAllProducts(35);
  return all.filter((p) => p.isOffer).slice(0, 8);
};

/**
 * Fetch a single product by ID (the detail page needs the full record).
 */
export const getProductById = async (id) => {
  try {
    const response = await api.get(`/products/${id}`);
    const body = response.data;
    const item = body?.data && body?.success ? body.data : body;
    if (item && item.id && item.name) {
      return transformProduct(item);
    }
  } catch (err) {
    console.error("Failed to fetch product by ID, trying fallback list:", err);
  }
  const all = await fetchAllProducts(50);
  return all.find((p) => String(p.id) === String(id) || String(p._id) === String(id)) || null;
};

// ─────────────────────────────────────────────────────────────
// التجميعات والكوبونات — على نفس عميل الـAPI بتاع الكتالوج.
// المنتج بيفضل في قسمه الطبي وبيظهر كمان في تجميع (زي «التخسيس»).
// ─────────────────────────────────────────────────────────────

/**
 * منتجات تجميع معيّن. الفلترة والترتيب والترقيم على السيرفر.
 */
export const fetchCollection = async (slug, { group = "", page = 1, limit = 24, sort = "" } = {}) => {
  const params = { page, limit };
  if (group) params.group = group;
  if (sort) params.sort = sort;
  const response = await api.get(`/collections/${slug}`, { params });
  const body = response.data;
  if (!body?.success || !body?.data) throw new Error("Unexpected response from the collections API");
  const data = body.data;
  return {
    collection: data.collection,
    groups: data.groups || [],
    total: data.totalInCollection || 0,
    pagination: data.pagination || null,
    data: (data.products || []).map(transformProduct),
  };
};

/**
 * التحقق من كود خصم على مبلغ سلة. القاعدة كلها على السيرفر — الفرونت مابيحسبش خصم.
 * @returns {Promise<{valid:boolean, message:string, discount?:number, code?:string}>}
 */
export const validateCoupon = async (code, total) => {
  const response = await api.get("/coupons/validate", { params: { code, total } });
  return response.data;
};

// كود الخصم المطبّق بيتحفظ للجلسة لحد الإتمام، وبعدها بيتشال.
const COUPON_KEY = "pharma_applied_coupon";

export const saveAppliedCoupon = ({ code, discount }) => {
  try {
    window.sessionStorage.setItem(COUPON_KEY, JSON.stringify({ code, discount }));
  } catch {
    /* التخزين مقفول — السيرفر هيعيد الحساب */
  }
};

export const getAppliedCoupon = () => {
  try {
    const raw = window.sessionStorage.getItem(COUPON_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearAppliedCoupon = () => {
  try {
    window.sessionStorage.removeItem(COUPON_KEY);
  } catch {
    /* ignore */
  }
};
