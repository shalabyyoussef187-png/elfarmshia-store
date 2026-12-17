import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    // Load cart from localStorage on init
    const savedCart = localStorage.getItem("pharma-cart");
    // Drop items saved from the old demo products (real catalog ids are UUIDs).
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    try {
      const list = savedCart ? JSON.parse(savedCart) : [];
      return list.filter((i) => UUID.test(String(i._id || i.id)));
    } catch {
      return [];
    }
  });

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("pharma-cart", JSON.stringify(cartItems));
  }, [cartItems]);

  // Add item to cart
  const addToCart = (product, quantity = 1) => {
    setCartItems((prevItems) => {
      // Normalize product ID (handle both _id and id)
      const productId = product._id || product.id;
      const normalizedProduct = { ...product, id: productId };

      // Debug: Check image URL
      console.log("Adding to cart:", {
        productId,
        image: normalizedProduct.image,
        imageType: typeof normalizedProduct.image,
      });

      const existingItem = prevItems.find((item) => item.id === productId);

      if (existingItem) {
        // Update quantity if item already exists
        return prevItems.map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      } else {
        // Add new item with normalized id
        return [...prevItems, { ...normalizedProduct, quantity }];
      }
    });
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item.id !== productId),
    );
  };

  // Update item quantity
  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.id === productId ? { ...item, quantity } : item,
      ),
    );
  };

  // Clear entire cart
  const clearCart = () => {
    setCartItems([]);
  };

  // Calculate totals
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  // ── خصم العلاج الشهري والروشتات ──
  // شريحة واحدة تُحسب على قيمة أدوية السلة (قسم الأدوية والعلاجات).
  // الأدوية اللي عليها عرض بالفعل مستثناة عشان مفيش خصم مركب.
  const MONTHLY_DISCOUNT_TIERS = [
    { min: 1500, percent: 15 },
    { min: 1000, percent: 10 },
    { min: 500, percent: 5 },
  ];
  const isMonthlyMedicine = (item) =>
    String(item?.category || "").trim().startsWith("الأدوية والعلاجات") &&
    !item?.isOffer;
  const monthlyEligibleSubtotal = cartItems
    .filter(isMonthlyMedicine)
    .reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0);
  const monthlyDiscountPercent = (
    MONTHLY_DISCOUNT_TIERS.find(
      (tier) => monthlyEligibleSubtotal >= tier.min,
    ) || { percent: 0 }
  ).percent;
  const monthlyDiscountAmount =
    Math.round(monthlyEligibleSubtotal * monthlyDiscountPercent) / 100;
  const totalAfterMonthlyDiscount = Math.max(
    0,
    totalPrice - monthlyDiscountAmount,
  );

  // Get item quantity
  const getItemQuantity = (productId) => {
    const item = cartItems.find((item) => item.id === productId);
    return item ? item.quantity : 0;
  };

  // Check if item is in cart
  const isInCart = (productId) => {
    return cartItems.some((item) => item.id === productId);
  };

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice,
    monthlyEligibleSubtotal,
    monthlyDiscountPercent,
    monthlyDiscountAmount,
    totalAfterMonthlyDiscount,
    getItemQuantity,
    isInCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
