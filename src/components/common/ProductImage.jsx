import { useState } from "react";
import { PLACEHOLDER_IMAGE } from "../../utils/placeholder";
import { categoryOfProduct } from "../../utils/productCategory";
import CategoryGlyph from "./CategoryGlyph";

// Most of the catalogue has no photo, so a product shows its category's icon
// instead of an empty square. The catalogue itself is never touched: this is
// display only.
export default function ProductImage({
  product,
  alt,
  className = "",
  glyphSize = "md",
  glyphClassName = "",
  ...rest
}) {
  const [failed, setFailed] = useState(false);
  const src = product?.image;
  const usable = Boolean(src) && src !== PLACEHOLDER_IMAGE && !failed;

  if (!usable) {
    const { name, parent } = categoryOfProduct(product);
    return <CategoryGlyph name={name} parent={parent} size={glyphSize} className={glyphClassName} />;
  }

  return (
    <img
      src={src}
      alt={alt ?? product?.name ?? ""}
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
