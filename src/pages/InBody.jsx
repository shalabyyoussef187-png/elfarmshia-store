import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, Flame, Droplets, Printer, Save, Trash2, Users,
  AlertTriangle, Utensils, Sparkles, HeartPulse, Calculator, Scale, CheckCircle2,
} from "lucide-react";
import * as C from "../utils/inbody";
import { API_BASE_URL } from "../services/api/products";

const STORE_KEY = "pharmashia_inbody_v1";
// تحت السن ده بيتعامل كطفل/مراهق: قياسات بس، من غير أي حساب سعرات أو خطة أو مكملات.
const MINOR_AGE_LIMIT = 20;
const isMinorAge = (age) => Number.isFinite(age) && age > 0 && age < MINOR_AGE_LIMIT;
const fmt = (n, d = 0) => (Number.isFinite(n) ? Number(n).toFixed(d) : "-");
const todayISO = () => new Date().toISOString().slice(0, 10);
const arDate = (iso) => {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
};

const emptyForm = {
  name: "",
  sex: "male",
  age: "",
  height: "",
  weight: "",
  bodyFat: "",
  water: "",
  muscle: "",
  visceral: "",
  activity: "moderate",
  goal: "cut",
};

const NUM_FIELDS = [
  { key: "age", label: "السن (سنة)", min: 12, max: 90, step: 1, hint: "١٢ - ٩٠" },
  { key: "height", label: "الطول (سم)", min: 120, max: 220, step: 1, hint: "١٢٠ - ٢٢٠" },
  { key: "weight", label: "الوزن (كجم)", min: 30, max: 250, step: 0.1, hint: "٣٠ - ٢٥٠" },
  { key: "bodyFat", label: "نسبة الدهون (%)", min: 3, max: 65, step: 0.1, hint: "٣ - ٦٥" },
  { key: "water", label: "نسبة المية (%)", min: 20, max: 75, step: 0.1, hint: "٢٠ - ٧٥" },
  { key: "muscle", label: "الكتلة العضلية (كجم) — اختياري", min: 5, max: 80, step: 0.1, hint: "٥ - ٨٠", optional: true },
  { key: "visceral", label: "الدهون الحشوية (مستوى) — اختياري", min: 1, max: 30, step: 1, hint: "١ - ٣٠", optional: true },
];

const colorMap = {
  emerald: { text: "text-emerald-700", bg: "bg-emerald-50", ring: "ring-emerald-200", bar: "bg-emerald-500" },
  amber: { text: "text-amber-700", bg: "bg-amber-50", ring: "ring-amber-200", bar: "bg-amber-500" },
  rose: { text: "text-rose-700", bg: "bg-rose-50", ring: "ring-rose-200", bar: "bg-rose-500" },
  sky: { text: "text-sky-700", bg: "bg-sky-50", ring: "ring-sky-200", bar: "bg-sky-500" },
};

function useProducts() {
  const [products, setProducts] = useState({});
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const groups = [
      ...C.SUPPLEMENTS.map((s) => ({ id: s.id, searches: s.searches, fallbackIds: s.fallbackIds, exclude: s.exclude })),
      { id: "fatBurner", searches: C.FAT_BURNERS.searches, fallbackIds: C.FAT_BURNERS.fallbackIds, exclude: C.FAT_BURNERS.exclude },
    ];
    const blocked = (name, ex) => (ex || []).some((x) => String(name).toLowerCase().includes(x));
    const pick = (p) => ({
      id: p.id,
      name: p.name,
      price: Number(p.price) || 0,
      image: p.imageUrl || p.image || "",
    });
    const byId = async (id, exclude) => {
      try {
        const r = await fetch(`${API_BASE_URL}/products/${id}`);
        const b = await r.json();
        const item = b?.data && b?.success ? b.data : b;
        if (item?.id && !blocked(item.name, exclude)) return pick(item);
      } catch {
        /* تجاهل: هنخفي المنتج بدل ما نعرض لينك مكسور */
      }
      return null;
    };
    (async () => {
      const out = {};
      await Promise.all(
        groups.map(async (g) => {
          for (const q of g.searches) {
            try {
              const r = await fetch(
                `${API_BASE_URL}/products?search=${encodeURIComponent(q)}&limit=12&isAvailable=true`
              );
              const b = await r.json();
              const rows = (b?.data || []).filter(
                (p) => (p.imageUrl || p.image) && Number(p.price) > 0 && !blocked(p.name, g.exclude)
              );
              if (rows.length) {
                out[g.id] = rows.slice(0, 2).map(pick);
                return;
              }
            } catch {
              /* جرّب البحث اللي بعده */
            }
          }
          const fallback = [];
          for (const id of g.fallbackIds || []) {
            const p = await byId(id, g.exclude);
            if (p) fallback.push(p);
            if (fallback.length >= 2) break;
          }
          out[g.id] = fallback;
        })
      );
      if (alive) {
        setProducts(out);
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  return { products, loading };
}

function ProductCard({ product }) {
  if (!product) return null;
  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-2.5 transition hover:border-emerald-300 hover:shadow-sm"
    >
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-emerald-100"
          loading="lazy"
        />
      ) : (
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-500">
          <Sparkles size={20} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-emerald-950">{product.name}</p>
        <p className="mt-1 text-sm font-black text-emerald-700">
          {product.price > 0 ? `${fmt(product.price)} ج.م` : "اسأل الصيدلي"}
        </p>
      </div>
    </Link>
  );
}

function MinorMeasurements({ report }) {
  const rows = [
    { label: "الوزن", value: `${fmt(report.weightKg, 1)} كجم` },
    { label: "الطول", value: `${fmt(report.heightCm)} سم` },
    { label: "نسبة الدهون", value: `${fmt(report.bodyFat, 1)}%` },
    { label: "نسبة المية", value: `${fmt(report.water, 1)}%` },
  ];
  if (report.muscle) rows.push({ label: "الكتلة العضلية (من الجهاز)", value: `${fmt(report.muscle, 1)} كجم` });
  if (report.visceral) rows.push({ label: "الدهون الحشوية (من الجهاز)", value: fmt(report.visceral) });
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map((r) => (
          <div key={r.label} className="rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200">
            <p className="text-[11px] font-bold text-neutral-500">{r.label}</p>
            <p className="mt-1 text-2xl font-black text-neutral-800">{r.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 shrink-0 text-amber-700" size={18} />
          <p className="text-sm font-black leading-relaxed text-amber-900">
            تقييم الأطفال والمراهقين لازم يكون مع طبيب أو أخصائي تغذية. الأرقام دي مش محسوبة.
          </p>
        </div>
        <p className="mt-2 text-[12px] font-semibold leading-relaxed text-amber-900">
          السن أقل من ٢٠ سنة، فاللي فوق ده القياسات اللي اتسجلت على الجهاز بس. معايير BMI ومعادلات
          السعرات والماكروز والوزن المستهدف معمولة للبالغين ومش بتنفع في السن ده، وعلشان كده متحسبتش
          خالص. توصيات الأكل والمكملات متوقفة لحد ما الطبيب أو أخصائي التغذية يراجع الحالة.
        </p>
        <p className="mt-2 text-[11px] font-semibold leading-relaxed text-amber-800">
          خد القياسات دي للطبيب أو أخصائي التغذية، وهو اللي يحدد الخطة المناسبة.
        </p>
      </div>
    </>
  );
}

export default function InBody() {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [report, setReport] = useState(null);
  const [activeDay, setActiveDay] = useState(0);
  const [clients, setClients] = useState(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) || {} : {};
    } catch {
      return {};
    }
  });
  const [selectedClient, setSelectedClient] = useState("");
  const [saved, setSaved] = useState("");
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiped, setWiped] = useState(false);
  const printRef = useRef(null);
  const { products, loading: productsLoading } = useProducts();
  const formMinor = isMinorAge(Number(form.age));

  const persist = (next) => {
    setClients(next);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      /* التخزين ممكن يكون مقفول */
    }
  };

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSaved("");
  };

  const validate = () => {
    const errs = {};
    NUM_FIELDS.forEach((f) => {
      const raw = form[f.key];
      if (raw === "" || raw === null) {
        if (!f.optional) errs[f.key] = "مطلوب";
        return;
      }
      const v = Number(raw);
      if (!Number.isFinite(v) || v < f.min || v > f.max) errs[f.key] = `لازم بين ${f.min} و ${f.max}`;
    });
    if (form.water !== "" && form.bodyFat !== "" && Number(form.water) + Number(form.bodyFat) > 100) {
      errs.water = "الدهون + المية أكتر من ١٠٠٪ — راجع القياس";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const calculate = (e) => {
    e?.preventDefault();
    if (!validate()) {
      setReport(null);
      return;
    }
    const sex = form.sex;
    const age = Number(form.age);
    const heightCm = Number(form.height);
    const weightKg = Number(form.weight);
    const bodyFat = Number(form.bodyFat);
    const water = Number(form.water);
    const muscle = form.muscle === "" ? null : Number(form.muscle);
    const visceral = form.visceral === "" ? null : Number(form.visceral);
    const minor = isMinorAge(age);

    const base = {
      name: form.name.trim(),
      date: todayISO(),
      sex, age, heightCm, weightKg, bodyFat, water, muscle, visceral,
      minor,
    };

    // تحت ٢٠ سنة: قياسات بس. مفيش BMI بمعايير البالغين، ولا سعرات، ولا ماكروز، ولا وزن مستهدف،
    // ولا خطة أكل، ولا توصيات مكملات — التقييم لازم يكون مع طبيب أو أخصائي تغذية.
    const next = minor
      ? {
          ...base,
          activity: null,
          goal: null,
          bmi: null, bmr: null, tdee: null, kcal: null, macros: null, plan: null,
          bmiCat: null, bfCat: null, visceralCat: null,
          waterTarget: null, ideal: null, target: null,
        }
      : (() => {
          const factor = C.activityFactor(form.activity);
          const bmi = C.bmiOf(weightKg, heightCm);
          const bmr = C.bmrMifflin({ sex, age, heightCm, weightKg });
          const tdee = C.tdeeOf(bmr, factor);
          const kcal = C.targetCaloriesOf({ tdee, bmr, goal: form.goal, sex });
          const macros = C.macrosOf({ weightKg, targetKcal: kcal, goal: form.goal });
          const plan = C.buildWeekPlan({
            targetKcal: kcal,
            proteinG: macros.proteinG,
            carbG: macros.carbG,
            fatG: macros.fatG,
          });
          return {
            ...base,
            activity: form.activity,
            goal: form.goal,
            bmi, bmr, tdee, kcal, macros, plan,
            bmiCat: C.bmiCategory(bmi),
            bfCat: C.bfCategory(sex, age, bodyFat),
            visceralCat: C.visceralCategory(visceral),
            waterTarget: C.waterTargetOf(weightKg, factor),
            ideal: C.idealWeightRangeOf(heightCm),
            target: C.targetWeightByBodyFat({ weightKg, bodyFat, sex, age }),
          };
        })();
    setReport(next);
    setActiveDay(0);
    setSaved("");
    setTimeout(() => {
      document.getElementById("inbody-print-root")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const saveMeasurement = () => {
    // السن أقل من ٢٠: مفيش حفظ خالص — التقرير للطباعة بس.
    if (!report || report.minor) return;
    const name = (form.name || "").trim() || "عميل بدون اسم";
    const entry = {
      date: report.date,
      sex: report.sex, age: report.age, heightCm: report.heightCm, weightKg: report.weightKg,
      bodyFat: report.bodyFat, water: report.water, muscle: report.muscle, visceral: report.visceral,
      activity: report.activity, goal: report.goal,
      bmi: report.bmi, bfLabel: report.bfCat ? report.bfCat.label : "", kcal: report.kcal,
    };
    const list = clients[name] ? [...clients[name]] : [];
    list.push(entry);
    const next = { ...clients, [name]: list };
    persist(next);
    setSelectedClient(name);
    setSaved(name);
  };

  const deleteClient = (name) => {
    const next = { ...clients };
    delete next[name];
    persist(next);
    if (selectedClient === name) setSelectedClient("");
  };

  const deleteEntry = (name, date) => {
    const list = (clients[name] || []).filter((e) => e.date !== date);
    const next = { ...clients, [name]: list };
    if (!list.length) delete next[name];
    persist(next);
  };

  const wipeAllData = () => {
    setClients({});
    setSelectedClient("");
    setSaved("");
    setConfirmWipe(false);
    setWiped(true);
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("pharmashia_inbody"))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* التخزين ممكن يكون مقفول */
    }
  };

  const doPrint = () => {
    if (!report) return;
    window.print();
  };

  // قياسات السن أقل من ٢٠ مش بتتحفظ. أي قياس قديم منها بيتخفي من قايمة المتابعة (مش بيتمسح من الجهاز).
  const visibleClients = Object.fromEntries(
    Object.entries(clients)
      .map(([name, list]) => [name, (Array.isArray(list) ? list : []).filter((e) => !isMinorAge(Number(e && e.age)))])
      .filter(([, list]) => list.length)
  );
  const selectedHistory = selectedClient && visibleClients[selectedClient] ? visibleClients[selectedClient] : [];
  const clientNames = Object.keys(visibleClients).sort((a, b) => {
    const la = visibleClients[a][visibleClients[a].length - 1]?.date || "";
    const lb = visibleClients[b][visibleClients[b].length - 1]?.date || "";
    return lb.localeCompare(la);
  });
  const totalEntries = clientNames.reduce((sum, n) => sum + (visibleClients[n]?.length || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/60 via-white to-white" dir="rtl">
      <style>{`
        @media print {
          @page { size: A4; margin: 10mm; }
          body { background: #fff !important; }
          body * { visibility: hidden !important; }
          #inbody-print-root, #inbody-print-root * { visibility: visible !important; }
          #inbody-print-root { position: absolute; inset: 0 auto auto 0; width: 100%; }
          body, .min-h-screen { min-height: 0 !important; }
          header, footer { display: none !important; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .print-day { display: block !important; }
          .avoid-break { break-inside: avoid; page-break-inside: avoid; }
          .page-break { break-before: page; page-break-before: always; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
        .print-only { display: none; }
      `}</style>

      {/* ---------------- الهيدر ---------------- */}
      <section className="no-print relative overflow-hidden bg-gradient-to-l from-emerald-950 via-teal-900 to-emerald-800 text-white">
        <div className="absolute -left-16 -top-20 h-64 w-64 rounded-full bg-amber-300/10 blur-2xl" />
        <div className="absolute -right-10 bottom-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-2xl" />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/15 px-3.5 py-1.5 text-[11px] font-black tracking-wide text-amber-200">
            <HeartPulse size={14} /> صيدلية الفرمشية — خدمة جديدة داخل الصيدلية
          </div>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
            تحليل جسمك وخطتك الغذائية
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
            ادخل بيانات قياس InBody مرة واحدة، واطلع بتقرير كامل: نسبة الدهون والمية، معدل الحرق،
            سعراتك اليومية، ماكروز بالجرام، خطة أكل ٧ أيام بأكل مصري، وتوصيات من المتجر — وتقدر
            تطبع التقرير وتاخده معاك.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-bold text-emerald-50">
            {["حساب علمي (Mifflin-St Jeor)", "خطة أكل مصرية", "متابعة شهرية", "طباعة / PDF"].map((t) => (
              <span key={t} className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">{t}</span>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* ---------------- الفورم ---------------- */}
        <form id="inbody-form" onSubmit={calculate} className="no-print rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Calculator className="text-emerald-700" size={20} />
            <h2 className="text-lg font-black text-emerald-950">بيانات القياس</h2>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-xs font-bold text-neutral-600">اسم العميل (للمتابعة)</span>
              <input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="مثال: أحمد محمود"
                className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-400 focus:bg-white"
              />
            </label>

            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-xs font-bold text-neutral-600">النوع</span>
              <div className="grid grid-cols-2 gap-2">
                {[{ id: "male", label: "ذكر" }, { id: "female", label: "أنثى" }].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setField("sex", s.id)}
                    className={`rounded-2xl border px-4 py-3 text-sm font-black transition ${
                      form.sex === s.id
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-emerald-300"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {NUM_FIELDS.map((f) => (
              <label key={f.key}>
                <span className="mb-1.5 block text-xs font-bold text-neutral-600">{f.label}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={form[f.key]}
                  onChange={(e) => setField(f.key, e.target.value)}
                  placeholder={f.hint}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm font-bold outline-none focus:bg-white ${
                    errors[f.key]
                      ? "border-rose-300 bg-rose-50 focus:border-rose-400"
                      : "border-neutral-200 bg-neutral-50 focus:border-emerald-400"
                  }`}
                />
                {errors[f.key] && <span className="mt-1 block text-[11px] font-bold text-rose-600">{errors[f.key]}</span>}
              </label>
            ))}

            {!formMinor && (
            <>
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-xs font-bold text-neutral-600">مستوى النشاط</span>
              <select
                value={form.activity}
                onChange={(e) => setField("activity", e.target.value)}
                className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-bold outline-none focus:border-emerald-400 focus:bg-white"
              >
                {C.ACTIVITY_LEVELS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </label>

            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-xs font-bold text-neutral-600">الهدف</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {C.GOALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setField("goal", g.id)}
                    className={`rounded-2xl border px-3 py-3 text-right transition ${
                      form.goal === g.id
                        ? "border-amber-400 bg-amber-50 ring-1 ring-amber-200"
                        : "border-neutral-200 bg-neutral-50 hover:border-amber-200"
                    }`}
                  >
                    <span className="block text-sm font-black text-emerald-950">{g.label}</span>
                    <span className="mt-0.5 block text-[11px] font-semibold leading-snug text-neutral-500">{g.note}</span>
                  </button>
                ))}
              </div>
            </div>
            </>
            )}
          </div>

          {formMinor && (
            <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-bold leading-relaxed text-amber-900">
              السن أقل من ٢٠ سنة: هنعرض القياسات بس. السعرات والماكروز وخطة الأكل والوزن المستهدف
              وتوصيات المكملات متوقفة، والتقييم لازم يكون مع طبيب أو أخصائي تغذية.
            </p>
          )}

          <button
            type="submit"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-4 text-base font-black text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 active:scale-[0.99]"
          >
            <Activity size={18} /> احسب التقرير
          </button>
        </form>

        {/* ---------------- التقرير ---------------- */}
        {report && (
          <div id="inbody-print-root" ref={printRef} className="mt-6" style={{ scrollMarginTop: 120 }}>
            {/* هيدر الطباعة */}
            <div className="print-only mb-4 border-b-2 border-emerald-800 pb-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img src="/logo.png" alt="صيدلية الفرمشية" className="h-14 w-14 rounded-xl object-contain" />
                  <div>
                    <p className="text-lg font-black text-emerald-900">صيدلية الفرمشية</p>
                    <p className="text-[11px] font-bold text-emerald-700">
                    {report.minor ? "تقرير قياسات الجسم" : "تقرير تحليل جسم وخطة غذائية"}
                  </p>
                  </div>
                </div>
                <div className="text-left text-[11px] font-bold text-neutral-600">
                  <p>التاريخ: {arDate(report.date)}</p>
                  <p>العميل: {report.name || "—"}</p>
                </div>
              </div>
            </div>

            {/* ملخص */}
            <section className="avoid-break rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-emerald-950">
                    تقرير {report.name || "العميل"}
                  </h2>
                  <p className="mt-1 text-xs font-bold text-neutral-500">
                    {arDate(report.date)} • {report.sex === "female" ? "أنثى" : "ذكر"} • {report.age} سنة •{" "}
                    {fmt(report.heightCm)} سم • {fmt(report.weightKg, 1)} كجم
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button onClick={doPrint} className="flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-sm font-black text-white hover:bg-emerald-800">
                    <Printer size={16} /> طباعة / PDF
                  </button>
                  {!report.minor && (
                    <button onClick={saveMeasurement} className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-black text-emerald-800 hover:bg-emerald-100">
                      <Save size={16} /> حفظ القياس
                    </button>
                  )}
                </div>
              </div>
              {report.minor && (
                <p className="no-print mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold leading-relaxed text-amber-900">
                  <Printer size={14} className="mt-0.5 shrink-0" /> القياس ده مش بيتحفظ في متابعة العملاء. اطبع التقرير أو صوّره لو محتاجه.
                </p>
              )}
              {saved && (
                <p className="no-print mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 size={14} /> اتحفظ قياس {saved} بتاريخ {arDate(report.date)}
                </p>
              )}

              {report.minor ? (
                <MinorMeasurements report={report} />
              ) : (
              <>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className={`rounded-2xl p-3.5 ring-1 ${colorMap[report.bmiCat.color].bg} ${colorMap[report.bmiCat.color].ring}`}>
                  <p className="text-[11px] font-bold text-neutral-500">مؤشر كتلة الجسم (BMI)</p>
                  <p className={`mt-1 text-2xl font-black ${colorMap[report.bmiCat.color].text}`}>{fmt(report.bmi, 1)}</p>
                  <p className={`mt-0.5 text-[11px] font-black ${colorMap[report.bmiCat.color].text}`}>{report.bmiCat.label}</p>
                </div>
                <div className={`rounded-2xl p-3.5 ring-1 ${colorMap[report.bfCat.color].bg} ${colorMap[report.bfCat.color].ring}`}>
                  <p className="text-[11px] font-bold text-neutral-500">نسبة الدهون</p>
                  <p className={`mt-1 text-2xl font-black ${colorMap[report.bfCat.color].text}`}>{fmt(report.bodyFat, 1)}%</p>
                  <p className={`mt-0.5 text-[11px] font-black ${colorMap[report.bfCat.color].text}`}>{report.bfCat.label}</p>
                  <p className="mt-1 text-[10px] font-semibold text-neutral-500">
                    الصحي لسنك: {report.bfCat.range.low}% - {report.bfCat.range.high}%
                  </p>
                </div>
                <div className="rounded-2xl bg-sky-50 p-3.5 ring-1 ring-sky-200">
                  <p className="text-[11px] font-bold text-neutral-500">نسبة المية</p>
                  <p className="mt-1 text-2xl font-black text-sky-700">{fmt(report.water, 1)}%</p>
                  <p className="mt-0.5 text-[11px] font-black text-sky-700">
                    {report.sex === "female"
                      ? report.water < 45 ? "أقل من المعدل" : report.water <= 60 ? "في المعدل" : "أعلى من المعدل"
                      : report.water < 50 ? "أقل من المعدل" : report.water <= 65 ? "في المعدل" : "أعلى من المعدل"}
                  </p>
                </div>
                <div className="rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200">
                  <p className="text-[11px] font-bold text-neutral-500">الكتلة العضلية</p>
                  <p className="mt-1 text-2xl font-black text-neutral-800">
                    {report.muscle ? `${fmt(report.muscle, 1)}` : "—"}
                    {report.muscle ? <span className="text-sm font-bold"> كجم</span> : null}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-neutral-500">
                    {report.muscle ? `${fmt((report.muscle / report.weightKg) * 100, 0)}% من الوزن` : "مش مسجّلة على الجهاز"}
                  </p>
                </div>
              </div>

              {report.visceralCat && (
                <div className={`mt-3 rounded-2xl p-3.5 ring-1 ${colorMap[report.visceralCat.color].bg} ${colorMap[report.visceralCat.color].ring}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-neutral-600">الدهون الحشوية (حول الأعضاء)</p>
                    <p className={`text-sm font-black ${colorMap[report.visceralCat.color].text}`}>
                      مستوى {fmt(report.visceral)} — {report.visceralCat.label}
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-neutral-600">
                    الطبيعي من ١ لـ ٩. من ١٠ لـ ١٤ مرتفع، وأكتر من ١٥ مرتفع جدًا وبيحتاج متابعة مع طبيب.
                  </p>
                </div>
              )}
              </>
              )}
            </section>

            {!report.minor && (
            <>
            {/* الطاقة */}
            <section className="avoid-break mt-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <Flame className="text-amber-600" size={20} />
                <h3 className="text-lg font-black text-emerald-950">الطاقة اليومية</h3>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200">
                  <p className="text-[11px] font-bold text-neutral-500">معدل الحرق الأساسي (BMR)</p>
                  <p className="mt-1 text-2xl font-black text-neutral-800">{fmt(report.bmr)} <span className="text-xs font-bold">سعرة</span></p>
                  <p className="mt-1 text-[10px] font-semibold text-neutral-500">لو قعدت مرتاح اليوم كله</p>
                </div>
                <div className="rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200">
                  <p className="text-[11px] font-bold text-neutral-500">احتياجك اليومي (TDEE)</p>
                  <p className="mt-1 text-2xl font-black text-neutral-800">{fmt(report.tdee)} <span className="text-xs font-bold">سعرة</span></p>
                  <p className="mt-1 text-[10px] font-semibold text-neutral-500">
                    مع نشاط: {C.ACTIVITY_LEVELS.find((a) => a.id === report.activity)?.short}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-700 p-3.5 text-white ring-1 ring-emerald-800">
                  <p className="text-[11px] font-bold text-emerald-100">هدفك اليومي</p>
                  <p className="mt-1 text-2xl font-black">{fmt(report.kcal)} <span className="text-xs font-bold">سعرة</span></p>
                  <p className="mt-1 text-[10px] font-semibold text-emerald-100">
                    {report.goal === "cut"
                      ? `عجز ${fmt(report.tdee - report.kcal)} سعرة في اليوم`
                      : report.goal === "bulk"
                      ? `زيادة ${fmt(report.kcal - report.tdee)} سعرة في اليوم`
                      : "تثبيت الوزن"}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] font-semibold leading-relaxed text-neutral-500">
                الحساب بمعادلة Mifflin-St Jeor. العجز في التخسيس متحدد بحد أقصى ٥٠٠ سعرة وفي نفس الوقت
                مش بينزل تحت معدل الحرق الأساسي، عشان الجسم ميدخلش في وضع الجوع.
              </p>
            </section>

            {/* الماكروز */}
            <section className="avoid-break mt-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <Utensils className="text-emerald-700" size={20} />
                <h3 className="text-lg font-black text-emerald-950">توزيع الماكروز والمية</h3>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "بروتين", value: report.macros.proteinG, kcal: report.macros.proteinG * 4, color: "bg-emerald-500" },
                  { label: "كربوهيدرات", value: report.macros.carbG, kcal: report.macros.carbG * 4, color: "bg-amber-500" },
                  { label: "دهون", value: report.macros.fatG, kcal: report.macros.fatG * 9, color: "bg-rose-400" },
                ].map((m) => (
                  <div key={m.label} className="rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200">
                    <p className="text-[11px] font-bold text-neutral-500">{m.label}</p>
                    <p className="mt-1 text-2xl font-black text-neutral-800">{m.value} <span className="text-xs font-bold">جم</span></p>
                    <p className="mt-1 text-[10px] font-semibold text-neutral-500">{fmt(m.kcal)} سعرة</p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div className={`h-full ${m.color}`} style={{ width: `${Math.min(100, (m.kcal / report.kcal) * 100)}%` }} />
                    </div>
                  </div>
                ))}
                <div className="rounded-2xl bg-sky-50 p-3.5 ring-1 ring-sky-200">
                  <p className="text-[11px] font-bold text-neutral-500">المية اليومية</p>
                  <p className="mt-1 text-2xl font-black text-sky-700">{(report.waterTarget / 1000).toFixed(1)} <span className="text-xs font-bold">لتر</span></p>
                  <p className="mt-1 text-[10px] font-semibold text-neutral-500">حوالي {Math.round(report.waterTarget / 250)} كوباية</p>
                  <Droplets className="mt-2 text-sky-400" size={16} />
                </div>
              </div>
              <p className="mt-3 text-[11px] font-semibold leading-relaxed text-neutral-500">
                البروتين {C.PROTEIN_PER_KG[report.goal]} جم لكل كجم من وزنك حسب الهدف، والدهون ٢٧٪ من السعرات،
                والباقي كربوهيدرات. المية: ٣٥ مل لكل كجم + بدل المجهود.
              </p>
            </section>

            {/* الأوزان */}
            <section className="avoid-break mt-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <Scale className="text-emerald-700" size={20} />
                <h3 className="text-lg font-black text-emerald-950">الوزن المثالي والهدف</h3>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-emerald-50 p-3.5 ring-1 ring-emerald-200">
                  <p className="text-[11px] font-bold text-neutral-600">نطاق الوزن الصحي (BMI ١٨.٥ - ٢٤.٩)</p>
                  <p className="mt-1 text-xl font-black text-emerald-800">{fmt(report.ideal.min, 1)} - {fmt(report.ideal.max, 1)} كجم</p>
                </div>
                <div className="rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200">
                  <p className="text-[11px] font-bold text-neutral-600">الكتلة العضلية الصافية (LBM)</p>
                  <p className="mt-1 text-xl font-black text-neutral-800">{fmt(report.target.leanMassKg, 1)} كجم</p>
                  <p className="mt-0.5 text-[10px] font-semibold text-neutral-500">الدهون الحالية: {fmt(report.target.fatMassKg, 1)} كجم</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3.5 ring-1 ring-amber-200">
                  <p className="text-[11px] font-bold text-neutral-600">الوزن المستهدف على نسبة دهون {fmt(report.target.targetBf, 1)}%</p>
                  <p className="mt-1 text-xl font-black text-amber-800">{fmt(report.target.targetWeight, 1)} كجم</p>
                  <p className="mt-0.5 text-[10px] font-bold text-amber-700">
                    {report.target.deltaKg === 0
                      ? "إنت عند الهدف"
                      : report.target.deltaKg < 0
                      ? `محتاج تنزل ${fmt(Math.abs(report.target.deltaKg), 1)} كجم`
                      : `محتاج تزود ${fmt(report.target.deltaKg, 1)} كجم`}
                  </p>
                </div>
              </div>
            </section>

            {/* خطة ٧ أيام */}
            <section className="mt-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <Utensils className="text-amber-600" size={20} />
                <h3 className="text-lg font-black text-emerald-950">خطة الأكل — ٧ أيام</h3>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-neutral-500">
                الكميات محسوبة على هدفك {fmt(report.kcal)} سعرة و{report.macros.proteinG} جم بروتين. الأكل مصري ومتاح
                في أي سوق. الجرامات مطبوخة، والزيت بالملعقة الصغيرة.
              </p>

              <div className="no-print mt-3 flex flex-wrap gap-2">
                {report.plan.map((d, i) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setActiveDay(i)}
                    className={`rounded-xl px-3 py-2 text-xs font-black transition ${
                      activeDay === i ? "bg-emerald-700 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-emerald-50"
                    }`}
                  >
                    {d.day}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-4">
                {report.plan.map((d, i) => (
                  <div
                    key={d.day}
                    className={`print-day avoid-break rounded-2xl border border-neutral-100 p-3 ${activeDay === i ? "block" : "hidden"}`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-black text-emerald-900">{d.day}</h4>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">
                        {fmt(d.totals.kcal)} سعرة • {fmt(d.totals.p)} جم بروتين
                      </span>
                    </div>
                    <div className="mt-2 space-y-2">
                      {d.meals.map((m) => (
                        <div key={m.key} className="rounded-xl bg-neutral-50 p-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-neutral-700">{m.label}</p>
                            <p className="text-[10px] font-bold text-neutral-500">{fmt(m.totals.kcal)} سعرة</p>
                          </div>
                          <p className="mt-1 text-[12px] font-semibold leading-relaxed text-neutral-600">
                            {m.items.map((it) => `${it.name} ${fmt(it.grams)}${it.unit === "جم" ? " جم" : ` (${it.units} ${it.unit})`}`).join(" + ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* المكملات */}
            <section className="mt-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <Sparkles className="text-amber-600" size={20} />
                <h3 className="text-lg font-black text-emerald-950">مكملات ممكن تفيدك</h3>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-neutral-500">
                المكمل مش بديل عن أكل متوازن. اختارنا لك اللي ليه فايدة حقيقية، ومنتجات متاحة في المتجر.
              </p>
              <div className="mt-3 space-y-3">
                {C.SUPPLEMENTS.filter((s) =>
                  s.show({ goal: report.goal, activity: report.activity, sex: report.sex, bmi: report.bmi })
                ).map((s) => (
                  <div key={s.id} className="avoid-break rounded-2xl border border-neutral-100 p-3">
                    <p className="text-sm font-black text-emerald-900">{s.title}</p>
                    <p className="mt-1 text-[12px] font-semibold leading-relaxed text-neutral-600">{s.benefit}</p>
                    <p className="mt-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold leading-relaxed text-amber-800">
                      {s.caution}
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {(products[s.id] || []).map((p) => <ProductCard key={p.id} product={p} />)}
                    </div>
                  </div>
                ))}
                {productsLoading && <p className="text-[11px] font-bold text-neutral-400">بيتم تحميل المنتجات من المتجر…</p>}
              </div>
            </section>

            {/* حرق الدهون */}
            <section className="mt-4 rounded-3xl border border-amber-200 bg-amber-50/60 p-4 sm:p-6">
              <div className="flex items-center gap-2">
                <Flame className="text-amber-700" size={20} />
                <h3 className="text-lg font-black text-amber-900">{C.FAT_BURNERS.title}</h3>
              </div>
              <ul className="mt-3 space-y-2">
                {C.FAT_BURNERS.honest.map((line, i) => (
                  <li key={i} className="flex gap-2 text-[12px] font-semibold leading-relaxed text-amber-900">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(products.fatBurner || []).map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>

            </>
            )}

            {/* تنبيه */}
            <section className="mt-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 sm:p-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="text-rose-600" size={20} />
                <h3 className="text-base font-black text-rose-900">تنبيه مهم</h3>
              </div>
              <p className="mt-2 text-[12px] font-semibold leading-relaxed text-rose-900">
                التقرير ده إرشاد عام مبني على الأرقام اللي اتسجلت، ومش تشخيص طبي ومش بديل عن زيارة الطبيب.
                لو عندك سكري، ارتفاع ضغط، أمراض كلى أو كبد، مشاكل في الغدة، أو لو إنت حامل أو بترضعي — لازم
                ترجع للطبيب قبل ما تمشي على أي نظام أو تاخد أي مكمل. الصيدلي يقدر يساعدك في اختيار المنتج
                المناسب، لكن الجرعات والأدوية قرار الطبيب المعالج.
              </p>
              <p className="mt-2 text-[11px] font-semibold leading-relaxed text-rose-800">
                لو بتاخد أدوية بشكل منتظم، متبدأش أي مكمل قبل ما تسأل الصيدلي عن التداخلات.
              </p>
            </section>

            <p className="print-only mt-4 text-center text-[10px] font-bold text-neutral-500">
              {report.minor
                ? "صيدلية الفرمشية — القياسات دي مسجلة على جهاز InBody. تقييم السن ده لازم يكون مع طبيب أو أخصائي تغذية."
                : "صيدلية الفرمشية — التقرير محسوب بمعادلة Mifflin-St Jeor ونطاقات نسبة دهون معتمدة على السن."}
            </p>
          </div>
        )}

        {/* ---------------- المتابعة ---------------- */}
        <section className="no-print mt-6 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Users className="text-emerald-700" size={20} />
            <h3 className="text-lg font-black text-emerald-950">متابعة العملاء</h3>
          </div>
          <p className="mt-1 text-[11px] font-semibold leading-relaxed text-neutral-500">
            كل قياس بيتحفظ على الجهاز ده بس، جوه المتصفح اللي إنت شغال عليه — مش على السيرفر ومش بيتزامن
            مع جهاز تاني. تقدر ترجع للعميل في الشهر الجاي وتقارن التغيير.
          </p>
          <p className="mt-1 text-[11px] font-bold leading-relaxed text-amber-800">
            قياسات السن أقل من ٢٠ مش بتتحفظ ومش بتتعرض هنا.
          </p>

          <div className="mt-3 rounded-2xl border border-rose-100 bg-rose-50/70 p-3">
            {!confirmWipe ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold leading-relaxed text-rose-900">
                  لو الجهاز مشترك أو هيتسلم لحد تاني، امسح بيانات العملاء من عليه.
                  محفوظ حاليًا: {clientNames.length} عميل / {totalEntries} قياس.
                </p>
                <button
                  type="button"
                  onClick={() => { setConfirmWipe(true); setWiped(false); }}
                  className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[11px] font-black text-white hover:bg-rose-700"
                >
                  <Trash2 size={13} /> مسح بيانات العملاء
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-black leading-relaxed text-rose-900">
                  متأكد؟ ده هيمسح كل بيانات العملاء المحفوظة على الجهاز ومش هينفع ترجعها.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={wipeAllData}
                    className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[11px] font-black text-white hover:bg-rose-700"
                  >
                    <Trash2 size={13} /> أيوه، امسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-[11px] font-black text-neutral-700 hover:bg-neutral-50"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
            {wiped && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-black text-emerald-800">
                <CheckCircle2 size={13} /> اتمسحت كل بيانات العملاء من الجهاز.
              </p>
            )}
          </div>

          {!clientNames.length ? (
            <p className="mt-4 rounded-2xl bg-neutral-50 px-3 py-4 text-center text-xs font-bold text-neutral-400">
              مفيش قياسات محفوظة لسه. اعمل تقرير واضغط «حفظ القياس».
            </p>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap gap-2">
                {clientNames.map((name) => (
                  <button
                    key={name}
                    onClick={() => setSelectedClient(name === selectedClient ? "" : name)}
                    className={`rounded-xl px-3 py-2 text-xs font-black transition ${
                      selectedClient === name ? "bg-emerald-700 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-emerald-50"
                    }`}
                  >
                    {name} ({clients[name].length})
                  </button>
                ))}
              </div>

              {selectedClient && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-right text-[11px]">
                    <thead>
                      <tr className="bg-emerald-50 text-emerald-900">
                        {["التاريخ", "الوزن", "الدهون", "العضل", "BMI", "الهدف", ""].map((h) => (
                          <th key={h} className="px-2 py-2 font-black">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {selectedHistory.map((e, idx) => {
                        const prev = selectedHistory[idx - 1];
                        const dW = prev ? e.weightKg - prev.weightKg : null;
                        const dB = prev ? e.bodyFat - prev.bodyFat : null;
                        return (
                          <tr key={e.date + idx} className="border-b border-neutral-100">
                            <td className="px-2 py-2 font-bold text-neutral-700">{arDate(e.date)}</td>
                            <td className="px-2 py-2 font-black text-neutral-800">
                              {fmt(e.weightKg, 1)} {dW != null && <span className={dW <= 0 ? "text-emerald-600" : "text-rose-600"}>({dW > 0 ? "+" : ""}{fmt(dW, 1)})</span>}
                            </td>
                            <td className="px-2 py-2 font-bold text-neutral-700">
                              {fmt(e.bodyFat, 1)}% {dB != null && <span className={dB <= 0 ? "text-emerald-600" : "text-rose-600"}>({dB > 0 ? "+" : ""}{fmt(dB, 1)})</span>}
                            </td>
                            <td className="px-2 py-2 font-bold text-neutral-700">{e.muscle ? fmt(e.muscle, 1) : "—"}</td>
                            <td className="px-2 py-2 font-bold text-neutral-700">{fmt(e.bmi, 1)}</td>
                            <td className="px-2 py-2 font-bold text-neutral-700">{C.GOALS.find((g) => g.id === e.goal)?.label}</td>
                            <td className="px-2 py-2">
                              <button onClick={() => deleteEntry(selectedClient, e.date)} className="text-rose-500 hover:text-rose-700">
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <button
                    onClick={() => deleteClient(selectedClient)}
                    className="mt-3 flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-black text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 size={13} /> حذف كل قياسات {selectedClient}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <p className="no-print mx-auto mt-6 max-w-3xl text-center text-[11px] font-semibold leading-relaxed text-neutral-400">
          الأرقام بتتحسب على الجهاز من غير ما تتبعت لأي مكان. المعلومات اللي بتسجلها للعميل مسؤوليتك،
          وخليها بعلم العميل.
        </p>
      </div>
    </div>
  );
}
