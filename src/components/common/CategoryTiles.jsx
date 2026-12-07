import { Link } from "react-router-dom";
import { pathToUrl } from "../../utils/categoryTree";

// Tile with ONE real product photo from the category. No collage: a category card
// shows a single image, and shows nothing when the category has no photo yet.
function Collage({ pics, name }) {
  const src = pics && pics[0];
  if (!src) {
    return <div className="w-full h-full bg-teal-50" />;
  }
  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      className="w-full h-full object-contain p-3"
    />
  );
}

export default function CategoryTiles({ nodes, isRtl, countLabel, hrefFor }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {nodes.map((n) => (
        <Link
          key={n.path.join("/")}
          to={hrefFor ? hrefFor(n.path) : pathToUrl(n.path)}
          className="group block rounded-2xl bg-white border border-teal-100 shadow-sm active:scale-[0.98] transition overflow-hidden"
        >
          <div className="aspect-square w-full bg-gradient-to-br from-teal-50 to-emerald-50">
            <Collage pics={n.pics} name={n.name} />
          </div>
          <div className="px-3 py-2.5 text-center" dir={isRtl ? "rtl" : "ltr"}>
            <p className="text-[13px] sm:text-sm font-extrabold text-emerald-950 leading-snug line-clamp-2 min-h-[2.4em]">
              {n.name}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-teal-700">{countLabel(n.count)}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
