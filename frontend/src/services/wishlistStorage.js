export const WISHLIST_STORAGE_KEY = "bookwell_wishlist_v1";
export const WISHLIST_UPDATED_EVENT = "bookwell:wishlist-updated";

export function getWishlistBookId(book) {
  const value = book?.id ?? book?._id ?? book?.bookId ?? book?.book_id ?? book?.slug;
  return value == null ? "" : String(value);
}

export function readWishlist() {
  try {
    const stored = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function saveWishlist(books) {
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(books));
  window.dispatchEvent(new Event(WISHLIST_UPDATED_EVENT));
}

export function toggleWishlistBook(book) {
  const bookId = getWishlistBookId(book);
  if (!bookId) return readWishlist();

  const current = readWishlist();
  const exists = current.some((item) => getWishlistBookId(item) === bookId);
  const next = exists
    ? current.filter((item) => getWishlistBookId(item) !== bookId)
    : [...current, book];

  saveWishlist(next);
  return next;
}
