import { Link } from "react-router-dom";
import { Activity, ArrowLeft, ArrowRight, Flame, Ruler, Utensils } from "lucide-react";

/**
 * Home-page entry point for the InBody body-analysis tool (/inbody).
 * The page used to be reachable from a footer link only, so it gets a visible
 * banner near the top of the home page. Pure CSS + icons, no images.
 */
const InBodyBanner = ({ language = "en" }) => {
  const isRtl = language === "ar";
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const points = [
    { icon: Ruler, label: isRtl ? "وزن وطول ونسبة دهون" : "Weight, height & body fat" },
    { icon: Flame, label: isRtl ? "حرق وسعرات وماكروز" : "BMR, calories & macros" },
    { icon: Utensils, label: isRtl ? "خطة أكل ٧ أيام" : "7-day meal plan" },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4" dir={isRtl ? "rtl" : "ltr"}>
      <Link
        to="/inbody"
        className="group relative block overflow-hidden rounded-3xl bg-gradient-to-l from-emerald-950 via-teal-900 to-emerald-800 p-5 text-white shadow-lg shadow-emerald-900/15 transition hover:shadow-xl active:scale-[0.995] sm:p-7"
      >
        <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-amber-300/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-2xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1 text-[10px] font-black tracking-wide text-amber-200">
              <Activity size={12} strokeWidth={2.4} />
              {isRtl ? "خدمة جديدة داخل الصيدلية" : "New in-store service"}
            </span>
            <h2 className="mt-2.5 text-xl font-black leading-tight sm:text-2xl">
              {isRtl ? "تحليل الجسم وخطة غذائية" : "Body analysis & diet plan"}
            </h2>
            <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-emerald-100/90 sm:text-sm">
              {isRtl
                ? "ادخل وزنك وطولك ونسبة الدهون، واعرف معدل الحرق وسعراتك اليومية وماكروزك بالجرام، مع خطة أكل ٧ أيام بأكل مصري وتقرير تقدر تطبعه."
                : "Enter your weight, height and body fat to get your BMR, daily calories and macros in grams, plus a 7-day Egyptian meal plan and a printable report."}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold text-emerald-50">
              {points.map((p) => {
                const Icon = p.icon;
                return (
                  <span
                    key={p.label}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15"
                  >
                    <Icon size={12} strokeWidth={2.4} className="text-amber-200" />
                    {p.label}
                  </span>
                );
              })}
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-3 text-sm font-black text-emerald-950 shadow-sm transition group-hover:bg-amber-200">
            {isRtl ? "احسب تحليلك" : "Calculate now"}
            <Arrow size={16} strokeWidth={2.6} />
          </span>
        </div>
      </Link>
    </section>
  );
};

export default InBodyBanner;
