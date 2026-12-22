/**
 * شرائح خصم العلاج الشهري — مصدر واحد للحقيقة.
 * بتُستخدم في السلة (الحساب) وفي بانر الواجهة، عشان النص المعروض
 * ما يختلفش عن الرقم اللي بيتحسب فعلاً.
 * لو غيّرت الأرقام هنا، لازم تتغير في السيرفر كمان
 * (controllers/orderController.js — MONTHLY_DISCOUNT_TIERS).
 */
export const MONTHLY_DISCOUNT_TIERS = [
  { min: 1500, percent: 15 },
  { min: 1000, percent: 10 },
  { min: 500, percent: 5 },
];

export const monthlyPercentFor = (subtotal) => {
  const tier = MONTHLY_DISCOUNT_TIERS.find((t) => subtotal >= t.min);
  return tier ? tier.percent : 0;
};

export const MAX_MONTHLY_PERCENT = MONTHLY_DISCOUNT_TIERS[0].percent;
export const MIN_MONTHLY_SUBTOTAL = MONTHLY_DISCOUNT_TIERS[MONTHLY_DISCOUNT_TIERS.length - 1].min;
