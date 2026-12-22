import { BadgePercent, Info } from "lucide-react";
import {
  MONTHLY_DISCOUNT_TIERS,
  MAX_MONTHLY_PERCENT,
} from "../../utils/monthlyDiscount";

/**
 * شريط تعريفي بخصم العلاج الشهري في الصفحة الرئيسية.
 * الأرقام بتتقرأ من نفس مصدر شرائح الخصم اللي السلة بتحسب بيه،
 * فالبانر ما يقدرش يوعد بحاجة المتجر مش بيعملها.
 * مفيش أي كود خصم هنا: الكوبونات منفصلة ومش بتتراكم مع الخصم ده.
 */
const MonthlyDiscountBanner = ({ language = "en" }) => {
  const isRtl = language === "ar";

  const tiers = MONTHLY_DISCOUNT_TIERS.map((tier) => ({
    percent: tier.percent,
    min: tier.min,
  }));

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-l from-emerald-50 via-teal-50 to-white px-4 py-3.5 shadow-sm sm:rounded-3xl sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute -left-10 -top-12 h-32 w-32 rounded-full bg-emerald-200/30 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-4 h-28 w-28 rounded-full bg-teal-200/30 blur-2xl" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/80 px-2.5 py-1 text-[10px] font-black tracking-wide text-emerald-700">
              <BadgePercent size={12} strokeWidth={2.4} />
              {isRtl ? "بيتحسب تلقائيًا في السلة" : "Applied automatically in the cart"}
            </span>

            <h2 className="mt-2 text-base font-black leading-snug text-emerald-950 sm:text-xl">
              {isRtl
                ? `خصم العلاج الشهري لحد ${MAX_MONTHLY_PERCENT}٪`
                : `Monthly treatment discount up to ${MAX_MONTHLY_PERCENT}%`}
            </h2>

            <p className="mt-1 text-[12px] leading-relaxed text-emerald-900/75 sm:text-sm">
              {isRtl
                ? "على أدوية العلاج الشهري والروشتات: ٥٪ من ٥٠٠ ج.م، ١٠٪ من ١٠٠٠ ج.م، ١٥٪ من ١٥٠٠ ج.م. الخصم بيظهر في السلة قبل ما تأكد الطلب."
                : "On monthly-treatment and prescription medicines: 5% from 500 EGP, 10% from 1,000 EGP, 15% from 1,500 EGP. It shows in your cart before you confirm the order."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {tiers.map((tier) => (
              <span
                key={tier.percent}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-900 px-2.5 py-1 text-[11px] font-black text-white sm:text-xs"
              >
                {tier.percent}٪
                <span className="font-bold text-emerald-200">
                  {isRtl ? `من ${tier.min}` : `from ${tier.min}`}
                </span>
              </span>
            ))}
          </div>
        </div>

        <p className="relative mt-2.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-emerald-800/70 sm:text-[11px]">
          <Info size={12} strokeWidth={2.2} className="mt-0.5 shrink-0" />
          {isRtl
            ? "لو عندك كود خصم، الأكبر بينه وبين خصم العلاج الشهري هو اللي بيتطبق — مش الاتنين مع بعض."
            : "If you have a coupon code, the larger of it and the monthly discount applies — never both."}
        </p>
      </div>
    </section>
  );
};

export default MonthlyDiscountBanner;
