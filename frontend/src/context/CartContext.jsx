/* eslint-disable react-refresh/only-export-components -- Context provider and hook intentionally share this module. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const CartContext = createContext(null);
const CART_KEY = "bookwell_guest_cart_v1";
const CART_EVENT = "bookwell:cart-updated";

function readCart() {
  try {
    const items = JSON.parse(window.localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Keep the cart usable in memory if browser storage is unavailable.
  }
}

function bookIdOf(book) {
  return book?.bookId ?? book?.book_id ?? book?.id;
}

function quantityLimit(item) {
  const stock = Number(item.stock ?? item.quantityAvailable ?? 0);
  return stock > 0 ? stock : 99;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => typeof window === "undefined" ? [] : readCart());
  const sourceId = useRef({});

  const commit = useCallback((nextItems) => {
    setItems(nextItems);
    writeCart(nextItems);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { source: sourceId.current } }));
    }
  }, []);

  useEffect(() => {
    function refreshFromStorage(event) {
      if (event?.detail?.source === sourceId.current) return;
      setItems(readCart());
    }
    window.addEventListener("storage", refreshFromStorage);
    window.addEventListener(CART_EVENT, refreshFromStorage);
    return () => {
      window.removeEventListener("storage", refreshFromStorage);
      window.removeEventListener(CART_EVENT, refreshFromStorage);
    };
  }, []);

  const addItem = useCallback((book, quantity = 1) => {
    const id = bookIdOf(book);
    if (id == null) throw new Error("A book ID is required to add it to the cart.");
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));

    setItems((current) => {
      const existing = current.find((item) => String(item.bookId) === String(id));
      const next = existing
        ? current.map((item) => String(item.bookId) === String(id)
          ? { ...item, quantity: Math.min(quantityLimit(item), Number(item.quantity || 0) + amount) }
          : item)
        : [...current, {
          bookId: id,
          slug: book.slug || "",
          title: book.title || "Untitled book",
          authors: book.authors || book.authorNames || book.author_names || book.author || "",
          coverUrl: book.coverUrl || book.cover_url || book.imageUrl || book.image_url || "",
          price: Number(book.price) || 0,
          stock: Number(book.stock ?? book.quantityAvailable ?? 0),
          quantity: Math.min(quantityLimit(book), amount),
        }];

      writeCart(next);
      window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { source: sourceId.current } }));
      return next;
    });
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    const nextQuantity = Math.floor(Number(quantity));
    if (!Number.isFinite(nextQuantity) || nextQuantity < 1) return;

    setItems((current) => {
      const next = current.map((item) => String(item.bookId) === String(id)
        ? { ...item, quantity: Math.min(quantityLimit(item), nextQuantity) }
        : item);
      writeCart(next);
      window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { source: sourceId.current } }));
      return next;
    });
  }, []);

  const removeItem = useCallback((id) => {
    setItems((current) => {
      const next = current.filter((item) => String(item.bookId) !== String(id));
      writeCart(next);
      window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { source: sourceId.current } }));
      return next;
    });
  }, []);

  const clearCart = useCallback(() => commit([]), [commit]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    [items]
  );

  const value = useMemo(() => ({
    items,
    itemCount,
    count: itemCount,
    subtotal,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  }), [items, itemCount, subtotal, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside a CartProvider.");
  return context;
}