import axios from "axios";
import { API_BASE_URL, transformProduct } from "./products";

const api = axios.create({ baseURL: API_BASE_URL, timeout: 20000 });

/**
 * تجميع منتجات (زي «التخسيس»): المنتج بيفضل في قسمه الطبي وبيظهر كمان هنا.
 * الفلترة والترتيب والترقيم كلهم على السيرفر.
 */
export const fetchCollection = async (slug, { group = "", page = 1, limit = 24, sort = "" } = {}) => {
  const params = { page, limit };
  if (group) params.group = group;
  if (sort) params.sort = sort;
  const { data } = await api.get(`/collections/${slug}`, { params });
  if (!data?.success || !data?.data) throw new Error("Unexpected response from the collections API");
  const body = data.data;
  return {
    collection: body.collection,
    groups: body.groups || [],
    total: body.totalInCollection || 0,
    pagination: body.pagination || null,
    data: (body.products || []).map(transformProduct),
  };
};

/** الأكواد المفعّلة اللي تتعرّض في شريط المتجر (مفيش كوبون = مصفوفة فاضية). */
export const fetchActiveCoupons = async () => {
  const { data } = await api.get("/coupons/active");
  return data?.success && Array.isArray(data.data) ? data.data : [];
};

/**
 * التحقق من كود خصم على مبلغ سلة. القاعدة كلها على السيرفر — الفرونت مابيحسبش خصم بنفسه.
 * @returns {Promise<{valid:boolean, message:string, discount?:number, code?:string}>}
 */
export const validateCoupon = async (code, total) => {
  const { data } = await api.get("/coupons/validate", { params: { code, total } });
  return data;
};
