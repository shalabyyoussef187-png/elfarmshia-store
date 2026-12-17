import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Percent, ArrowLeft, Pill } from "lucide-react";

/* ── Count-Up Hook ── */
function useCountUp(target, duration = 1200, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let t0 = null;
    const tick = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / duration, 1);
      setCount(Math.floor((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration, start]);
  return count;
}

/* ── Stat Item ── */
function StatItem({ countTarget, suffix, label, countStarted }) {
  const count = useCountUp(countTarget, 1200, countStarted);
  return (
    <div className="flex flex-col gap-0.5 items-center sm:items-start text-center sm:text-start">
      <div className="flex items-baseline gap-0.5 leading-none" dir="ltr">
        <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {countStarted ? count : 0}
        </span>
        <span className="text-xl sm:text-2xl font-black text-teal-400">
          {suffix}
        </span>
      </div>
      <span className="text-[10px] sm:text-[11px] text-gray-400 font-semibold tracking-wider uppercase">
        {label}
      </span>
    </div>
  );
}

const MEDICINES_CATEGORY = "الأدوية والعلاجات";

/* ═══════════════════════ HERO ═══════════════════════
   The old full-screen category hero is gone. In its place:
   1) the monthly-treatment discount banner, and
   2) the trust stats band. */
const Hero = ({ language = "en" }) => {
  const [countStarted, setCountStarted] = useState(false);
  const isAr = language === "ar";

  useEffect(() => {
    const t = setTimeout(() => setCountStarted(true), 500);
    return () => clearTimeout(t);
  }, []);

  const stats = [
    { countTarget: 500, suffix: "+", label: isAr ? "منتج متاح" : "PRODUCTS" },
    { countTarget: 24, suffix: "/7", label: isAr ? "توصيل سريع" : "AVAILABLE" },
    { countTarget: 100, suffix: "%", label: isAr ? "منتجات أصلية" : "AUTHENTIC" },
  ];

  const medicinesLink =
    "/products?category=" + encodeURIComponent(MEDICINES_CATEGORY);

  return (
    <>
      {/* ── خصم العلاج الشهري والروشتات ── */}
      <section className="w-full bg-[#f8faf9] px-4 pt-8 sm:px-6 lg:px-8">
        <div
          dir={isAr ? "rtl" : "ltr"}
          className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-emerald-700 to-emerald-800 px-5 py-7 shadow-lg shadow-emerald-900/15 sm:px-9 sm:py-9"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold text-white ring-1 ring-white/25">
                <Percent size={13} strokeWidth={2.5} />
                {isAr ? "خصم بيتطبق تلقائي" : "Automatic discount"}
              </span>

              <h2 className="mt-3 text-2xl font-black leading-tight text-white sm:text-3xl">
                {isAr
                  ? "خصم حتى ١٥٪ على العلاج الشهري والروشتات"
                  : "Up to 15% off monthly treatment & prescriptions"}
              </h2>

              <p className="mt-2 max-w-2xl text-xs font-semibold leading-relaxed text-emerald-50 sm:text-sm">
                {isAr
                  ? "الخصم بيتحسب على قيمة أدوية العلاج الشهري في سلتك: من ٥٠٠ لـ٩٩٩ ج → ٥٪، من ١٠٠٠ لـ١٤٩٩ ج → ١٠٪، ومن ١٥٠٠ ج وأكثر → ١٥٪."
                  : "The discount is calculated on the medicines in your cart: 500–999 EGP → 5%, 1,000–1,499 EGP → 10%, 1,500 EGP and above → 15%."}
              </p>

              <p className="mt-1.5 text-[11px] font-medium text-emerald-100/90">
                {isAr
                  ? "بيظهر في السلة وصفحة الطلب من غير كود. المنتجات اللي عليها عرض بالفعل مش بتتحسب."
                  : "Shows up in the cart and at checkout with no code. Items already on offer are not counted."}
              </p>
            </div>

            <Link
              to={medicinesLink}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-emerald-800 shadow-md transition hover:scale-[1.03] active:scale-95"
            >
              <Pill size={17} strokeWidth={2.5} />
              {isAr ? "تسوق الأدوية والعلاجات" : "Shop medicines"}
              <ArrowLeft size={16} strokeWidth={2.5} className={isAr ? "" : "rotate-180"} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Trust stats ── */}
      <section className="mt-6 w-full bg-[#070b15] py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 grid grid-cols-3 gap-4 sm:gap-6">
          {stats.map((stat) => (
            <StatItem
              key={stat.label}
              countTarget={stat.countTarget}
              suffix={stat.suffix}
              label={stat.label}
              countStarted={countStarted}
            />
          ))}
        </div>
      </section>
    </>
  );
};

export default Hero;
