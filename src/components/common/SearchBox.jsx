import SourceRequest from "./SourceRequest";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { fetchProducts } from "../../services/api/products";

const FALLBACK_IMG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><rect width='80' height='80' fill='%23f1f5f4'/></svg>";

// ---- Suggestions come from the API: one small request per typed term, no
// catalogue download. ----
const loadSuggestions = async (term) => {
  const { data } = await fetchProducts({ page: 1, limit: 8, search: term });
  return data.map((p) => ({
    id: p.id,
    name: p.name,
    price: parseFloat(p.price) || 0,
    img: p.imageThumbnailUrl || p.imageUrl || null,
    out: p.isAvailable === false || p.quantity === 0,
  }));
};

/**
 * Search box with live suggestions.
 * - Suggestions come from the product catalog (loaded once on first use):
 *   partial words, brand, category and Arabic description text all match.
 * - If nothing matches, close spellings are tried so small typos still work.
 * - Enter opens the full results page, tapping a suggestion opens the product.
 * Text direction follows the typed text (dir="auto") so Arabic and English
 * both display correctly.
 */
export default function SearchBox({
  language = "en",
  autoFocus = false,
  onDone,
  className = "",
  inputClassName = "",
  inline = false,
}) {
  const navigate = useNavigate();
  const isRtl = language === "ar";
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [approx, setApprox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef(null);
  const panelRef = useRef(null);
  const [maxH, setMaxH] = useState(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const list = await loadSuggestions(term);
        if (cancelled) return;
        setItems(list);
        setApprox(false);
        setActive(-1);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  useEffect(() => {
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const finish = () => {
    setOpen(false);
    if (onDone) onDone();
  };
  const goResults = () => {
    const term = q.trim();
    if (!term) return;
    navigate("/products?search=" + encodeURIComponent(term));
    finish();
  };
  const goProduct = (id) => {
    navigate("/product/" + id);
    finish();
  };
  const onSubmit = (e) => {
    e.preventDefault();
    if (active >= 0 && items[active]) goProduct(items[active].id);
    else goResults();
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp" && items.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showPanel = open && q.trim().length >= 2;

  // Keep the panel inside the visible screen (phone keyboards shrink it) and let the list scroll inside.
  useEffect(() => {
    if (!showPanel) return undefined;
    const fit = () => {
      const el = panelRef.current;
      if (!el) return;
      const vv = window.visualViewport;
      const vh = vv ? vv.height : window.innerHeight;
      const top = el.getBoundingClientRect().top - (vv ? vv.offsetTop : 0);
      setMaxH(Math.max(180, Math.floor(vh - top - 12)));
    };
    fit();
    const vv = window.visualViewport;
    window.addEventListener("resize", fit);
    if (vv) vv.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      if (vv) vv.removeEventListener("resize", fit);
    };
  }, [showPanel, items.length]);
  const L = isRtl
    ? {
        ph: "ابحث عن المنتجات...",
        none: "لا توجد نتائج مطابقة",
        all: "عرض كل النتائج عن",
        close: "نتائج قريبة من بحثك",
        out: "غير متوفر",
        egp: "ج.م",
        loading: "جاري البحث...",
      }
    : {
        ph: "Search products...",
        none: "No matching products",
        all: "See all results for",
        close: "Closest matches",
        out: "Out of stock",
        egp: "EGP",
        loading: "Searching...",
      };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form onSubmit={onSubmit} role="search" className="relative">
        <button
          type="submit"
          aria-label="Search"
          className={`absolute top-1/2 -translate-y-1/2 text-gray-400 ${isRtl ? "right-3.5" : "left-3.5"}`}
        >
          <Search size={17} strokeWidth={2} />
        </button>
        <input
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoFocus={autoFocus}
          dir="auto"
          value={q}
          placeholder={L.ph}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={`w-full h-11 text-sm text-gray-800 bg-gray-100/80 border border-gray-200/60 rounded-full outline-none focus:bg-white focus:ring-2 focus:ring-teal-500/30 placeholder-gray-400 ${
            isRtl ? "pr-10 pl-4" : "pl-10 pr-4"
          } ${inputClassName}`}
        />
      </form>

      {showPanel && (
        <div
          ref={panelRef}
          dir={isRtl ? "rtl" : "ltr"}
          style={maxH ? { maxHeight: maxH } : undefined}
          className={`${
            inline ? "mt-2" : "absolute z-[60] mt-2 left-0 right-0"
          } bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden flex flex-col`}
        >
          {items.length === 0 ? (
            loading ? (
            <p className="px-4 py-3 text-sm text-gray-500">{L.loading}</p>
          ) : (
            <>
              <p className="px-4 pt-3 text-sm text-gray-500">{L.none}</p>
              <SourceRequest language={language} product={q.trim()} variant="inline" />
            </>
          )
          ) : (
            <>
              {approx && <p className="px-4 pt-3 text-xs text-gray-400">{L.close}</p>}
              <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {items.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => goProduct(p.id)}
                      onMouseEnter={() => setActive(i)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-start ${
                        i === active ? "bg-teal-50" : "hover:bg-gray-50"
                      }`}
                    >
                      <img
                        src={p.img || FALLBACK_IMG}
                        alt=""
                        loading="lazy"
                        className="w-11 h-11 rounded-lg object-contain bg-gray-50 border border-gray-100 shrink-0"
                      />
                      <span className="min-w-0 flex-1">
                        <span dir="auto" className="block text-sm font-bold text-gray-900 truncate">
                          {p.name}
                        </span>
                        <span className="block text-xs text-gray-500">
                          {p.out ? (
                            <span className="text-gray-400">{L.out}</span>
                          ) : (
                            <span className="font-semibold text-teal-700">
                              {p.price} {L.egp}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={goResults}
                className="w-full shrink-0 px-4 py-2.5 text-xs font-bold text-teal-700 bg-gray-50 border-t border-gray-100 text-start"
              >
                {L.all} “<bdi>{q.trim()}</bdi>”
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
