// Shared product matching, used by the header suggestions and the products page,
// so both always agree.
//
// The rule is deliberately strict: a product is a search result only when the
// typed text (Arabic or English, after normalization) appears inside its NAME as
// a consecutive run of characters. No sound-alike guessing, no brand/description
// matches: those turned "Actirap" into 773 unrelated products.

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export const norm = (t) =>
  String(t || "")
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // harakat + tatweel
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();

// How Arabic speakers write the vitamin letters (spelled-out letter -> letter).
const VITAMIN_LETTERS = {
  دي: "d",
  سي: "c",
  اي: "e",
  ايه: "a",
  كي: "k",
  بي: "b",
};

// "فيتامين دي 3" -> the exact vitamin, i.e. "vitamin d3" (whole letter, not any "d").
// Returns a RegExp, or null when the query is not a spelled-out vitamin letter.
function vitaminPattern(query) {
  const q = norm(query);
  // "فيتامين دي 3", "vitamin d3", "دي 3", "d3", "b12"
  let m = q.match(/^(?:فيتامين|vitamin)\s+(\S+?)\s*(\d{1,2})?$/);
  let letter = null;
  let num = null;
  if (m) {
    letter = VITAMIN_LETTERS[m[1]] || (/^[a-ek]$/.test(m[1]) ? m[1] : null);
    num = m[2];
  } else if ((m = q.match(/^(دي|سي|اي|ايه|كي|بي)\s*(\d{1,2})$/))) {
    letter = VITAMIN_LETTERS[m[1]];
    num = m[2];
  } else if ((m = q.match(/^([a-ek])\s*(\d{1,2})$/))) {
    letter = m[1];
    num = m[2];
  }
  if (!letter) return null;
  return new RegExp(`vitamin\\s*${letter}${num ? "\\s*" + num : ""}(?![a-z])`);
}

export function buildEntry(p) {
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    img: p.imageThumbnailUrl || p.imageUrl || null,
    out: p.isAvailable === false || p.quantity === 0,
    n: norm(p.name),
    b: norm(p.brand),
    rest: norm([p.brand, p.category, (p.description || "").slice(0, 300)].join(" ")),
    c: norm(p.category),
  };
}

export function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

// Hard ceiling on how many products a search may return, whatever the caller asks for.
export const MAX_RESULTS = 60;
// When nothing contains the typed text, at most this many near names are offered as
// "closest matches" — clearly marked, never mixed into a normal result list.
const NEAR_MAX = 5;

const nameWords = (n) => n.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);

// 0 = the name starts with the whole query, 1 = the query starts a word in the name,
// 2 = the query sits somewhere inside the name, -1 = no match at all.
function rankOf(name, q, tokens) {
  if (!tokens.every((t) => name.includes(t))) return -1;
  if (name.startsWith(q)) return 0;
  const words = nameWords(name);
  if (words.some((w) => w.startsWith(q))) return 1;
  if (tokens.every((t) => words.some((w) => w.startsWith(t)))) return 2;
  return 3;
}

// A short list of very close names, only used when the strict search finds nothing
// (so a typo like "Actirap" can still point at "Actrapid"). Bounded: at most one or
// two letters apart, never a sound-alike guess.
function nearNames(index, tokens, limit) {
  const scored = [];
  for (const p of index) {
    const words = nameWords(p.n);
    let total = 0;
    let ok = true;
    for (const t of tokens) {
      if (t.length < 4) {
        ok = false;
        break;
      }
      const max = t.length >= 7 ? 2 : 1;
      let best = Infinity;
      for (const w of words) {
        if (!w.startsWith(t[0])) continue; // same first letter, or it is not the same drug
        best = Math.min(best, editDistance(t, w.slice(0, Math.max(t.length, 4))));
        if (best === 0) break;
      }
      if (best > max) {
        ok = false;
        break;
      }
      total += best;
    }
    if (ok) scored.push({ p, total });
  }
  scored.sort((x, y) => x.total - y.total);
  return scored.slice(0, limit).map((s) => s.p);
}

export function searchIndex(index, query, limit = 6) {
  const q = norm(query);
  const tokens = q.split(" ").filter(Boolean);
  const cap = Math.min(Number.isFinite(limit) ? limit : MAX_RESULTS, MAX_RESULTS);
  if (!tokens.length || cap < 1) return { items: [], approx: false };

  // Spelled-out vitamins ("فيتامين دي 3") still resolve to the exact vitamin name.
  const pat = vitaminPattern(query);
  if (pat) {
    const vit = index.filter((p) => pat.test(p.n));
    if (vit.length) {
      vit.sort((x, y) => (pat.test(y.n) ? 2 : 0) + (y.out ? 0 : 1) - ((pat.test(x.n) ? 2 : 0) + (x.out ? 0 : 1)));
      return { items: vit.slice(0, cap), approx: false };
    }
  }

  const hits = [];
  for (const p of index) {
    const rank = rankOf(p.n, q, tokens);
    if (rank < 0) continue;
    hits.push({ p, rank, out: p.out ? 1 : 0, len: p.n.length });
  }
  if (hits.length) {
    hits.sort((x, y) => x.rank - y.rank || x.out - y.out || x.len - y.len);
    return { items: hits.slice(0, cap).map((h) => h.p), approx: false };
  }

  const near = nearNames(index, tokens, Math.min(NEAR_MAX, cap));
  return { items: near, approx: near.length > 0 };
}
