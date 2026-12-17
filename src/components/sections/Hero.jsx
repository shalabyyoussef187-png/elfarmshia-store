import { useState, useEffect } from "react";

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

/* ═══════════════════════ HERO ═══════════════════════
   The old full-screen category hero was removed from the
   home page. Only the trust stats band is kept here. */
const Hero = ({ language = "en" }) => {
  const [countStarted, setCountStarted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setCountStarted(true), 500);
    return () => clearTimeout(t);
  }, []);

  const isAr = language === "ar";

  const stats = [
    { countTarget: 500, suffix: "+", label: isAr ? "منتج متاح" : "PRODUCTS" },
    { countTarget: 24, suffix: "/7", label: isAr ? "توصيل سريع" : "AVAILABLE" },
    { countTarget: 100, suffix: "%", label: isAr ? "منتجات أصلية" : "AUTHENTIC" },
  ];

  return (
    <section className="w-full bg-[#070b15] py-8 sm:py-10">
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
  );
};

export default Hero;
