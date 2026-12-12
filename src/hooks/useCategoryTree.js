import { useEffect, useState } from "react";
import { fetchCategoryTree } from "../services/api/products";

const KEY = "catTree-v2";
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

const node = (name, path, count, pics, children) => ({
  name,
  path,
  count: count || 0,
  pics: pics || [],
  children: children || [],
});

// The API returns the whole tree (counts + a few real product photos per node)
// in one small request, so no page has to download the 17,545-product catalogue.
const fromServer = ({ parents, total }) =>
  node(
    "",
    [],
    total || (parents || []).reduce((sum, p) => sum + (p.count || 0), 0),
    [],
    (parents || []).map((p) =>
      node(
        p.name,
        [p.name],
        p.count,
        p.pics,
        (p.children || []).map((c) => node(c.name, [p.name, c.name], c.count, c.pics, []))
      )
    )
  );

// Returns { tree, products, ready }. The tree shows at once from the last visit,
// then refreshes from the server.
export function useCategoryTree() {
  const [tree, setTree] = useState(() => readCache());

  useEffect(() => {
    let off = false;
    fetchCategoryTree()
      .then((data) => {
        if (off) return;
        const next = fromServer(data);
        memo = next;
        setTree(next);
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          /* storage full: ignore */
        }
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  return { tree, products: null, ready: !!tree };
}
