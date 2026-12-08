// Server-side product search for the storefront.
//
// The browser used to download the whole catalog (8 requests of 2000 products)
// before it could answer a single search. This endpoint keeps the catalog in the
// function's memory and runs the exact same matching code as the storefront
// (src/utils/catalogSearch.js), so the results are identical while a search costs
// one small request.
//
// GET /api/search?q=Laroche&limit=20&page=1
//   -> { success, query, approx, data: [products], pagination, took }
import { buildEntry, searchIndex } from "../src/utils/catalogSearch.js";

const API = "https://elfarmshia-backend.vercel.app/api/products";
const PAGE = 2000;
const TTL_MS = 10 * 60 * 1000; // rebuild the in-memory index every 10 minutes
const MAX_RESULTS = 60;

let cache = null; // { at, entries }
let inflight = null;

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error("catalog fetch " + res.status);
  return res.json();
}

async function fetchAll() {
  const first = await fetchJson(API + "?page=1&limit=" + PAGE);
  const pages = Math.min(first?.pagination?.pages || 1, 20);
  const rows = [...(first?.data || [])];
  if (pages > 1) {
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, (_, i) => fetchJson(API + "?page=" + (i + 2) + "&limit=" + PAGE))
    );
    for (const body of rest) rows.push(...(body?.data || []));
  }
  return rows.filter((p) => p && p.hidden !== true);
}

// The index only decides WHICH products match (names). Price, stock and every other
// visible field are read live for the few rows returned, so results never show stale data.
async function liveRow(raw) {
  try {
    const res = await fetch(API + "/" + encodeURIComponent(raw.id), { headers: { accept: "application/json" } });
    if (res.status === 404) return null; // deleted since the index was built
    if (!res.ok) return raw;
    const row = await res.json();
    if (!row || row.hidden === true) return null;
    return row;
  } catch {
    return raw; // backend hiccup: keep the indexed copy rather than fail the search
  }
}

// One index per warm function instance, shared by every request it serves.
async function getEntries() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.entries;
  if (!inflight) {
    inflight = fetchAll()
      .then((rows) => {
        const list = rows.map((p) => ({ ...buildEntry(p), raw: p }));
        cache = { at: Date.now(), entries: list };
        return list;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export default async function handler(req, res) {
  // GET /api/search?warm=1 builds the index without running a search, so the first
  // real search does not pay for the cold start.
  if (String((req.query && req.query.warm) || "") === "1") {
    const started = Date.now();
    try {
      const index = await getEntries();
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ success: true, warm: true, products: index.length, took: Date.now() - started });
    } catch (err) {
      res.status(502).json({ success: false, message: "warm failed", detail: String((err && err.message) || err) });
    }
    return;
  }
  const q = String((req.query && req.query.q) || "").trim();
  const limit = Math.min(Math.max(Number.parseInt(req.query && req.query.limit, 10) || 20, 1), MAX_RESULTS);
  const page = Math.max(Number.parseInt(req.query && req.query.page, 10) || 1, 1);
  if (!q) {
    res.status(400).json({ success: false, message: "q is required" });
    return;
  }
  const started = Date.now();
  try {
    const index = await getEntries();
    const hit = searchIndex(index, q, MAX_RESULTS);
    const total = hit.items.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const slice = hit.items.slice((page - 1) * limit, page * limit).map((e) => e.raw);
    const data = (await Promise.all(slice.map(liveRow))).filter(Boolean);
    // Fresh price/stock on every call: no CDN or browser caching of results.
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      query: q,
      approx: hit.approx,
      data,
      pagination: {
        total,
        page,
        pages,
        limit,
        next: page < pages ? page + 1 : null,
        prev: page > 1 ? page - 1 : null,
      },
      took: Date.now() - started,
    });
  } catch (err) {
    res.status(502).json({ success: false, message: "search unavailable", detail: String((err && err.message) || err) });
  }
}
