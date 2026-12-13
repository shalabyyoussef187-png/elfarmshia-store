import { createElement } from "react";
import { categoryIcon } from "../../utils/categoryIcons";

// A category's icon in the store's own colours, used wherever a real photo is
// missing: category tiles and product cards. Sizes: sm for cart rows,
// md for product cards, lg for the product page.
const PLATE = {
  sm: "h-12 w-12",
  md: "h-20 w-20 sm:h-24 sm:w-24",
  lg: "h-28 w-28 sm:h-36 sm:w-36",
};
const ICON = { sm: 22, md: 42, lg: 58 };
const BLOB = {
  sm: { a: "h-10 w-10 -top-4 -left-4", b: "h-12 w-12 -right-3 -bottom-5" },
  md: { a: "h-20 w-20 -top-7 -left-7", b: "h-24 w-24 -right-5 -bottom-8" },
  lg: { a: "h-28 w-28 -top-10 -left-10", b: "h-32 w-32 -right-8 -bottom-12" },
};

export default function CategoryGlyph({ name = "", parent = "", size = "md", className = "" }) {
  const Icon = categoryIcon(name, parent);
  const plate = PLATE[size] || PLATE.md;
  const blob = BLOB[size] || BLOB.md;
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
    >
      <span className={`absolute rounded-full bg-emerald-100/70 ${blob.a}`} aria-hidden="true" />
      <span className={`absolute rounded-full bg-amber-100/60 ${blob.b}`} aria-hidden="true" />
      <span
        className={`relative flex items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-amber-200/80 ${plate}`}
      >
        {createElement(Icon, {
          size: ICON[size] || ICON.md,
          strokeWidth: 1.5,
          className: "text-emerald-800",
          "aria-hidden": "true",
        })}
      </span>
    </div>
  );
}
