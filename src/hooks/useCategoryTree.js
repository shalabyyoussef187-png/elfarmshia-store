import { useEffect, useState } from "react";
import { loadCatalog } from "../services/api/products";
import { buildTree, summarize } from "../utils/categoryTree";

const KEY = "catTree-v1";
let memo = null;

function readCache() {
  if (memo) return memo;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) memo = JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return memo;
}

// Returns { tree, products, ready }. The tree shows at once from the last visit,
// then refreshes when the catalog arrives.
export function useCategoryTree(enabled = true) {
  const [tree, setTree] = useState(() => readCache());
  const [products, setProducts] = useState(null);

  useEffect(() => {
    // A search page does not need the catalog for this: it is answered by the server.
    if (!enabled) return undefined;
    let off = false;
    loadCatalog()
      .then((all) => {
        if (off) return;
        const s = summarize(buildTree(all));
        memo = s;
        setTree(s);
        setProducts(all);
        try {
          localStorage.setItem(KEY, JSON.stringify(s));
        } catch {
          /* storage full: ignore */
        }
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [enabled]);

  return { tree, products, ready: !!products };
}
