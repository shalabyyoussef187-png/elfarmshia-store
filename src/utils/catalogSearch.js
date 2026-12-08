// Shared product matching, used by the header suggestions, the products page and the
// API layer, so all three always agree.
//
// The owner's rules:
//   - every typed word must match (no partial noise)
//   - ranked, name-starts-with first, capped at 60
//   - one mistyped word must not empty the page
//
// Tiers, in order:
//   1) Exact: normalized + compacted text, every word required. Return normally.
//      A consonant skeleton bridges the two alphabets here too, so "لاورش" reaches
//      "La Roche-posay" and "sun block" reaches "صن بلوك" — same quality of match.
//   2) Close: nothing exact, so the words are matched loosely (prefix and edit
//      distance, which absorbs "anethel" -> "anthelios"). Best results first, up to
//      60, flagged `approx` so the page says they are close matches.
//   3) Nothing at all: at most 5 near names, flagged `approx`, with the "no exact
//      match" line.
//
// Normalizing and compacting means spacing, hyphens, dots, harakat and the Arabic
// letter variants stop mattering: "Laroche" = "la roche" = "La Roche-posay".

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

// Same text with every separator removed: spaces, hyphens, dots, brackets, plus signs.
// Substring matching runs on this, so "la roche-posay" and "laroche" meet.
export const compact = (t) => norm(t).replace(/[^a-z0-9\u0621-\u064A]/g, "");

const ARABIC_RE = /[\u0621-\u064A]/;

/** Which alphabet the text is written in ("ar" or "lat"). */
export const scriptOf = (t) => (ARABIC_RE.test(String(t || "")) ? "ar" : "lat");

// One consonant skeleton shared by both alphabets, so the same brand typed in Arabic
// and in Latin reduces to the same letters. Vowels and soft letters drop out.
const AR_TO_SKEL = {
  ا: "", أ: "", إ: "", آ: "", ء: "", ؤ: "", ئ: "", ى: "", ي: "", و: "",
  ب: "b", ت: "t", ث: "s", ج: "j", ح: "h", خ: "k", د: "d", ذ: "z", ر: "r",
  ز: "z", س: "s", ش: "S", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "", غ: "g",
  ف: "f", ق: "k", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", ة: "h",
};

const LAT_PAIRS = [
  ["ph", "f"], ["ch", "S"], ["sh", "S"], ["th", "t"],
  ["kh", "k"], ["gh", "g"], ["ck", "k"], ["qu", "k"], ["x", "ks"],
];
const LAT_DROP = new Set(["a", "e", "i", "o", "u", "y"]);
const LAT_TO_SKEL = {
  b: "b", c: "k", d: "d", f: "f", g: "g", h: "h", j: "j", k: "k", l: "l",
  m: "m", n: "n", p: "p", q: "k", r: "r", s: "s", t: "t", v: "f", w: "w",
  z: "z",
};

/** Consonant skeleton of a word or a whole name, comparable across alphabets. */
export function skeleton(text) {
  let s = compact(text);
  if (!s) return "";
  if (scriptOf(s) === "ar") {
    let out = "";
    for (const ch of s) out += AR_TO_SKEL[ch] !== undefined ? AR_TO_SKEL[ch] : ch;
    return out;
  }
  for (const [from, to] of LAT_PAIRS) s = s.split(from).join(to);
  let out = "";
  for (const ch of s) {
    if (LAT_DROP.has(ch)) continue;
    out += LAT_TO_SKEL[ch] !== undefined ? LAT_TO_SKEL[ch] : ch;
  }
  return out;
}

const latinPart = (s) => s.replace(/[^a-z]/g, "");
const arabicPart = (s) => s.replace(/[^\u0621-\u064A]/g, "");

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

const nameWords = (n) => n.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);

export function buildEntry(p) {
  const name = norm(p.name);
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    img: p.imageThumbnailUrl || p.imageUrl || null,
    out: p.isAvailable === false || p.quantity === 0,
    n: name,
    nc: compact(name),
    words: nameWords(name),
    // One skeleton per alphabet, so an Arabic word can be compared with the Latin
    // name of the same product (and the other way round) without mixing the two.
    skLat: skeleton(latinPart(name)),
    skAr: skeleton(arabicPart(name)),
    b: norm(p.brand),
    rest: norm([p.brand, p.category, (p.description || "").slice(0, 300)].join(" ")),
    c: norm(p.category),
  };
}

export function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  // Optimal string alignment: a swapped pair ("anethel" -> "anthel") counts as one edit.
  let prev2 = null;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1);
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
      }
    }
    prev2 = prev;
    prev = cur;
  }
  return prev[n];
}

// Hard ceiling on how many products a search may return, whatever the caller asks for.
export const MAX_RESULTS = 60;
// When nothing matches, at most this many near names are offered as "closest matches".
const NEAR_MAX = 5;
// Skeletons shorter than this are too weak to compare across alphabets.
const SKELETON_MIN = 3;
// A loose word match needs this much of the typed word inside the name word.
const LOOSE_FLOOR = 0.45;
// Only results close to the best one are worth showing as "close matches".
const LOOSE_KEEP = 0.9;

// A one or two letter word ("لا") would otherwise match inside any longer word, so
// short words only count at the start of a name word.
function tokenInName(p, t) {
  if (t.length <= 2) return p.words.some((w) => w.startsWith(t));
  return p.nc.includes(t);
}

// 0 = the name starts with the whole query, 1 = the query starts a word in the name,
// 2 = every word starts a word in the name, 3 = every word sits somewhere inside it,
// -1 = no match at all.
function rankOf(p, qc, tokens) {
  if (!tokens.every((t) => tokenInName(p, t))) return -1;
  if (p.nc.startsWith(qc)) return 0;
  if (p.words.some((w) => w.startsWith(qc))) return 1;
  if (tokens.every((t) => p.words.some((w) => w.startsWith(t)))) return 2;
  return 3;
}

// Share of the typed word's letter pairs that also appear in the name word, in the
// same order. This is what puts "actrapid" above "actifast" for "actirap".
function pairOverlap(t, w) {
  const total = t.length - 1;
  if (total < 1 || w.length < 2) return 0;
  let hit = 0;
  for (let i = 0; i < total; i++) {
    const a = t[i];
    const b = t[i + 1];
    for (let j = 0; j < w.length - 1; j++) {
      if (w[j] === a && w[j + 1] === b) {
        hit += 1;
        break;
      }
    }
  }
  return hit / total;
}

// How close one typed word is to one name word: shared opening letters, the number
// of edits, and the shared letter pairs.
function similarity(t, w) {
  const max = Math.max(t.length, w.length);
  const d = editDistance(t, w);
  if (d / max > 0.55) return 0;
  let prefix = 0;
  while (prefix < t.length && prefix < w.length && t[prefix] === w[prefix]) prefix++;
  return 0.15 * (prefix / t.length) + 0.5 * (1 - d / max) + 0.35 * pairOverlap(t, w);
}

// 0 = the word is not there, 1 = it is literally inside the name, in between = loose.
function looseScore(p, t) {
  if (tokenInName(p, t)) return 1;
  for (const w of p.words) if (t.length >= 3 && w.startsWith(t)) return 0.9;
  if (t.length < 4) return 0;
  let best = 0;
  for (const w of p.words) {
    if (w.length < 3 || w.charCodeAt(0) !== t.charCodeAt(0)) continue;
    if (Math.abs(w.length - t.length) > 3) continue;
    const s = similarity(t, w);
    if (s > best) best = s;
  }
  return best;
}

// The same word with one pair of letters swapped: "لاروش" for "لاورش". Used so an
// Arabic name that only carries the brand in Arabic is still found, without letting
// a different brand in ("بينادول" must not answer "بانادول").
function sameWordUpToSwap(w, q) {
  if (w.length !== q.length) return false;
  let i = 0;
  while (i < w.length && w[i] === q[i]) i += 1;
  if (i === w.length) return true;
  if (i + 1 >= w.length || w[i] !== q[i + 1] || w[i + 1] !== q[i]) return false;
  return w.slice(i + 2) === q.slice(i + 2);
}

const byAvailability = (x, y) => (x.out ? 1 : 0) - (y.out ? 1 : 0) || x.nc.length - y.nc.length;

// A short list of very close names, only used when nothing else matches at all.
// Bounded: at most one or two letters apart, never a sound-alike guess.
function nearNames(index, tokens, limit) {
  const scored = [];
  for (const p of index) {
    let total = 0;
    let ok = true;
    for (const t of tokens) {
      if (t.length < 4) {
        ok = false;
        break;
      }
      const max = t.length >= 7 ? 2 : 1;
      let best = Infinity;
      for (const w of p.words) {
        if (w.charCodeAt(0) !== t.charCodeAt(0)) continue; // same first letter, or it is not the same drug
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
  // Match on the compacted words, so "La Roche-posay" typed with a hyphen still matches.
  const tokens = q.split(" ").map(compact).filter(Boolean);
  const cap = Math.min(Number.isFinite(limit) ? limit : MAX_RESULTS, MAX_RESULTS);
  if (!tokens.length || cap < 1) return { items: [], approx: false };

  // Spelled-out vitamins ("فيتامين دي 3") still resolve to the exact vitamin name.
  const pat = vitaminPattern(query);
  if (pat) {
    const vit = index.filter((p) => pat.test(p.n) || pat.test(p.rest));
    if (vit.length) {
      vit.sort((x, y) => (pat.test(y.n) ? 2 : 0) + (y.out ? 0 : 1) - ((pat.test(x.n) ? 2 : 0) + (x.out ? 0 : 1)));
      return { items: vit.slice(0, cap), approx: false };
    }
  }

  const qc = compact(q);
  const queryScript = scriptOf(q);
  const joined = tokens.join("");

  // ---- Tier 1: exact. The compacted name holds every typed word. ----
  const exact = [];
  const taken = new Set();
  for (const p of index) {
    const rank = rankOf(p, qc, tokens);
    if (rank < 0) continue;
    exact.push({ p, rank });
    taken.add(p.id);
  }

  // ---- Tier 1b: the same words written in the other alphabet, compared as
  // consonant skeletons: "لاورش" / "لا روش" -> "La Roche-posay", "sun block" ->
  // "صن بلوك". Same quality of match, so it is merged into the exact results. ----
  const qs = skeleton(joined);
  const crossed = [];
  if (qs.length >= SKELETON_MIN) {
    // A 3-letter Latin skeleton is too generic to match as a prefix ("anethel" ->
    // "ntl" would pull unrelated Arabic names), so Latin queries need 4 there; a
    // whole-word match is specific enough at 3.
    const prefixOk = queryScript === "ar" || qs.length >= SKELETON_MIN + 1;
    for (const p of index) {
      if (taken.has(p.id)) continue;
      const other = queryScript === "ar" ? p.skLat : p.skAr;
      if (other && prefixOk && other.startsWith(qs)) {
        crossed.push(p);
      } else if (queryScript === "ar" && p.words.some((w) => sameWordUpToSwap(w, joined))) {
        crossed.push(p);
      }
    }
    crossed.sort(byAvailability);
  }

  if (exact.length || crossed.length) {
    exact.sort((x, y) => x.rank - y.rank || byAvailability(x.p, y.p));
    const items = [...exact.map((h) => h.p), ...crossed].slice(0, cap);
    return { items, approx: false };
  }

  // ---- Tier 2: close. One mistyped word must not empty the page, so each word is
  // allowed a loose match. Ranked by how well the words matched, capped, flagged. ----
  const loose = [];
  let bestMean = 0;
  for (const p of index) {
    let total = 0;
    let ok = true;
    for (const t of tokens) {
      const sc = looseScore(p, t);
      if (!sc) {
        ok = false;
        break;
      }
      total += sc;
    }
    if (!ok) continue;
    const mean = total / tokens.length;
    if (mean < LOOSE_FLOOR) continue;
    loose.push({ p, mean });
    if (mean > bestMean) bestMean = mean;
  }
  if (loose.length) {
    const keep = Math.max(LOOSE_FLOOR, bestMean * LOOSE_KEEP);
    loose.sort((x, y) => y.mean - x.mean || byAvailability(x.p, y.p));
    const items = loose.filter((h) => h.mean >= keep).slice(0, cap).map((h) => h.p);
    if (items.length) return { items, approx: true };
  }

  // ---- Tier 3: nothing at all. A few very close names, clearly marked. ----
  const near = nearNames(index, tokens, Math.min(NEAR_MAX, cap));
  return { items: near, approx: near.length > 0 };
}
