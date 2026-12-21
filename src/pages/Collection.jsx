import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, AlertCircle, Scale } from "lucide-react";
import ProductCard from "../components/common/ProductCard";
import { useLanguage } from "../context/LanguageContext";
import { fetchCollection } from "../services/api/collections";

const PAGE_SIZE = 24;
const SORTS = [
  { key: "", ar: "مقترح", en: "Recommended" },
  { key: "price_asc", ar: "السعر: من الأقل", en: "Price: low to high" },
  { key: "price_desc", ar: "السعر: من الأعلى", en: "Price: high to low" },
];

/**
 * صفحة تجميع (collection) — قسم جامع من غير ما المنتج يخرج من قسمه الطبي.
 * أول استخدام: «التخسيس» (/collection/weight-loss).
 */
const Collection = () => {
  const { slug } = useParams();
  const { language } = useLanguage();
  const isRtl = language === "ar";

  const [collection, setCollection] = useState(null);
  const [groups, setGroups] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [group, setGroup] = useState("");
  const [sort, setSort] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPage(1);
  }, [group, sort, slug]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      page === 1 ? setLoading(true) : setLoadingMore(true);
      try {
        const res = await fetchCollection(slug, { group, page, limit: PAGE_SIZE, sort });
        if (!alive) return;
        setCollection(res.collection);
        setGroups(res.groups);
        setTotal(res.total);
        setProducts((prev) => (page === 1 ? res.data : [...prev, ...res.data]));
        setError("");
      } catch (e) {
        if (alive) setError(isRtl ? "تعذّر تحميل القسم" : "Could not load this collection");
      } finally {
        if (alive) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [slug, group, sort, page, isRtl]);

  const allCount = useMemo(() => total, [total]);
  const title = collection?.name || (isRtl ? "التخسيس" : "Weight Loss");

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-primary-200 border-t-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <nav className="flex items-center gap-2 text-sm text-neutral-500 mb-4">
          <Link to="/" className="hover:text-primary-600">{isRtl ? "الرئيسية" : "Home"}</Link>
          <ChevronLeft size={14} className={isRtl ? "" : "rotate-180"} />
          <span className="text-neutral-700 font-semibold">{title}</span>
        </nav>

        <div className="bg-white rounded-3xl border border-neutral-100 p-6 md:p-8 mb-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
              <Scale size={22} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-neutral-900">{title}</h1>
              {collection?.subtitle && (
                <p className="text-neutral-500 mt-1 leading-relaxed">{collection.subtitle}</p>
              )}
            </div>
          </div>
        </div>

        {collection?.description && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 mb-5 text-sm leading-relaxed">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <p>{collection.description}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setGroup("")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                group === "" ? "bg-primary-600 text-white" : "bg-white text-neutral-600 border border-neutral-200 hover:border-primary-300"
              }`}
            >
              {isRtl ? "الكل" : "All"} {allCount ? <span className="opacity-70"> · {allCount}</span> : null}
            </button>
            {groups.map((g) => (
              <button
                key={g.name}
                onClick={() => setGroup(g.name)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                  group === g.name ? "bg-primary-600 text-white" : "bg-white text-neutral-600 border border-neutral-200 hover:border-primary-300"
                }`}
              >
                {g.name} <span className="opacity-70">· {g.count}</span>
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-white border border-neutral-200 rounded-full px-4 py-2 text-sm font-semibold text-neutral-700"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>{isRtl ? s.ar : s.en}</option>
            ))}
          </select>
        </div>

        {error && (
          <div className="bg-white border border-red-100 text-red-600 rounded-2xl p-6 text-center">{error}</div>
        )}

        {!error && products.length === 0 && (
          <div className="bg-white border border-neutral-100 rounded-2xl p-10 text-center text-neutral-500">
            {isRtl ? "مفيش منتجات في القسم ده دلوقتي" : "No products in this collection yet"}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} language={language} />
          ))}
        </div>

        {products.length < total && (
          <div className="flex justify-center mt-8">
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={loadingMore}
              className="px-6 py-3 rounded-full bg-primary-600 text-white font-semibold disabled:opacity-60"
            >
              {loadingMore ? (isRtl ? "بيحمّل…" : "Loading…") : (isRtl ? "عرض المزيد" : "Show more")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Collection;
