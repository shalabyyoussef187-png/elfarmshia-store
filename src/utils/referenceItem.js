// Items imported from the Egyptian drug reference database (eg-drugs, CC BY 4.0).
// They carry this marker in productInfo. We do not hold real stock for them, so the
// UI asks about availability instead of showing a stock badge or a unit count.
const MARKER = "قاعدة بيانات الأدوية المصرية";

export const isReferenceItem = (product) =>
  typeof product?.productInfo === "string" && product.productInfo.includes(MARKER);

export const ASK_AVAILABILITY = { ar: "اسأل عن التوفر", en: "Ask about availability" };
