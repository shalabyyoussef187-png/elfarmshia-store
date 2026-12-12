import { Link } from "react-router-dom";
import { pathToUrl } from "../../utils/categoryTree";
import { subcategoryLabel } from "../../utils/subcategoryLabels";
import { categoryIcon } from "../../utils/categoryIcons";

// A tile needs at least three real product photos to read as a basket of this
// category's products. With fewer it shows the category's icon instead: one
// stray photo (often a product filed in the wrong section) or an empty box is
// worse than a clean icon in the store's own colours.
const MIN_PHOTOS = 3;

function Glyph({ name, parent }) {
  const Icon = categoryIcon(name, parent);
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <span className="absolute -top-7 -left-7 h-20 w-20 rounded-full bg-emerald-100/70" aria-hidden="true" />
      <span className="absolute -right-5 -bottom-8 h-24 w-24 rounded-full bg-amber-100/60" aria-hidden="true" />
      <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-amber-200/80">
        <Icon size={42} strokeWidth={1.5} className="text-emerald-800" aria-hidden="true" />
      </span>
    </div>
  );
}

// Tile with a 2x2 basket of real product photos from the category.
// Fewer than four photos fill the same grid without leaving an empty square.
function Collage({ pics, name, parent }) {
  const list = (pics || []).filter(Boolean).slice(0, 4);
  if (list.length < MIN_PHOTOS) {
    return <Glyph name={name} parent={parent} />;
  }
  if (list.length === 1) {
    return (
      <img
        src={list[0]}
        alt={name}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-contain p-3"
      />
    );
  }
  return (
    <div
      className={`grid grid-cols-2 w-full h-full gap-1 p-2 ${
        list.length > 2 ? "grid-rows-2" : "grid-rows-1"
      }`}
    >
      {list.map((src, i) => (
        <div
          key={i}
          className={`rounded-xl bg-white overflow-hidden flex items-center justify-center ${
            list.length === 3 && i === 2 ? "col-span-2" : ""
          }`}
        >
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain"
          />
        </div>
      ))}
    </div>
  );
}

export default function CategoryTiles({ nodes, isRtl, countLabel, hrefFor }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {nodes.map((n) => {
        const path = n.path || [n.name];
        const name = path[path.length - 1] || n.name;
        const parent = path.length > 1 ? path[0] : "";
        return (
          <Link
            key={path.join("/")}
            to={hrefFor ? hrefFor(path) : pathToUrl(path)}
            className="group block rounded-2xl bg-white border border-teal-100 shadow-sm active:scale-[0.98] transition overflow-hidden"
          >
            <div className="aspect-square w-full bg-gradient-to-br from-teal-50 to-emerald-50">
              <Collage pics={n.pics} name={name} parent={parent} />
            </div>
            <div className="px-3 py-2.5 text-center" dir={isRtl ? "rtl" : "ltr"}>
              <p className="text-[13px] sm:text-sm font-extrabold text-emerald-950 leading-snug line-clamp-2 min-h-[2.4em]">
                {subcategoryLabel(n.name, isRtl)}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-teal-700">{countLabel(n.count)}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
