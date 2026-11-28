
import { Link } from "react-router-dom";
import { BookOpen, Heart, ShoppingCart, Star } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "Price unavailable";

  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function BookCard({
  book,
  onAddToCart,
  onToggleWishlist,
  isWishlisted = false,
}) {
  const { isWishlisted: checkWishlist, toggleWishlist, pendingIds } =
    useWishlist();

  if (!book) return null;

  const bookId = book.id ?? book._id ?? book.bookId ?? book.book_id;
  const bookSlug = book.slug || bookId;
  const title = book.title || "Untitled book";
  const cover =
    book.coverUrl || book.cover_url || book.coverImage || "";

  const price = book.price;
  const originalPrice = book.originalPrice ?? book.original_price;

  const authors = Array.isArray(book.authors)
    ? book.authors
        .map((author) =>
          typeof author === "string" ? author : author?.name
        )
        .filter(Boolean)
        .join(", ")
    : book.author || "";

  const rating = Number(book.averageRating ?? book.average_rating);
  const reviewCount = Number(book.reviewCount ?? book.review_count ?? 0);

  const stockValue =
    book.stockQuantity ?? book.stock_quantity ?? book.stock;

  const isInStock =
    book.inStock ??
    (stockValue === undefined || stockValue === null
      ? true
      : Number(stockValue) > 0);

  const detailsPath = bookSlug ? `/books/${bookSlug}` : "/shop";

  const hasDiscount =
    originalPrice !== undefined &&
    originalPrice !== null &&
    Number(originalPrice) > Number(price);

  const isBookWishlisted = isWishlisted || checkWishlist(book);

  const isWishlistPending = pendingIds.some(
    (id) => String(id) === String(bookId)
  );

  function handleWishlistToggle() {
    if (isWishlistPending) return;

    if (onToggleWishlist) {
      onToggleWishlist(book);
      return;
    }

    toggleWishlist(book);
  }

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-gray-300 hover:shadow-lg">

      {/* Book Cover */}
      <div className="relative flex aspect-[4/4.8] items-center justify-center overflow-hidden bg-gray-50 p-3 sm:p-4">
        <Link
          to={detailsPath}
          aria-label={`View ${title}`}
          className="flex size-full items-center justify-center"
        >
          {cover ? (
            <img
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
              src={cover}
              alt={`Cover of ${title}`}
              loading="lazy"
            />
          ) : (
            <BookOpen
              size={38}
              strokeWidth={1.25}
              className="text-gray-400"
              aria-hidden="true"
            />
          )}
        </Link>

        {hasDiscount && (
          <span className="absolute left-2 top-2 rounded-md bg-brand px-2 py-1 text-[10px] font-bold text-white sm:text-xs">
            Sale
          </span>
        )}

        <button
          type="button"
          className={`absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-wait ${
            isBookWishlisted ? "text-red-600" : "text-gray-600"
          }`}
          aria-label={
            isBookWishlisted
              ? `Remove ${title} from wishlist`
              : `Add ${title} to wishlist`
          }
          aria-pressed={isBookWishlisted}
          disabled={isWishlistPending}
          onClick={handleWishlistToggle}
        >
          <Heart
            size={16}
            strokeWidth={1.8}
            fill={isBookWishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Book Information */}
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-3">

        <Link
          to={detailsPath}
          className="line-clamp-2 min-h-[2.5em] text-[13px] font-bold leading-snug text-gray-900 transition-colors hover:text-brand sm:text-sm"
        >
          {title}
        </Link>

        {authors && (
          <p className="truncate text-[11px] text-gray-500 sm:text-xs">
            by {authors}
          </p>
        )}

        {Number.isFinite(rating) && rating > 0 && (
          <div
            className="flex items-center gap-1 text-[11px] text-gray-500"
            aria-label={`Rated ${rating.toFixed(1)} out of 5`}
          >
            <Star
              size={13}
              className="text-amber-500"
              fill="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            />

            <span className="font-semibold text-gray-700">
              {rating.toFixed(1)}
            </span>

            {reviewCount > 0 && (
              <span>({reviewCount})</span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1">
          <span className="text-sm font-extrabold text-gray-900 sm:text-base">
            {formatPrice(price)}
          </span>

          {hasDiscount && (
            <span className="text-[10px] text-gray-400 line-through sm:text-xs">
              {formatPrice(originalPrice)}
            </span>
          )}
        </div>

        {/* Stock */}
        <span
          className={`text-[10px] font-semibold sm:text-xs ${
            isInStock ? "text-green-700" : "text-red-600"
          }`}
        >
          {isInStock ? "In stock" : "Out of stock"}
        </span>

        {/* Add to Cart */}
        <button
          type="button"
          className="mt-1 flex w-full items-center justify-center rounded-lg bg-brand px-2 py-2 text-xs font-bold text-white transition-colors hover:bg-brand/90 disabled:cursor-wait disabled:bg-gray-200 disabled:text-gray-500 sm:py-2.5 sm:text-sm"
          disabled={!isInStock || !onAddToCart}
          onClick={() => onAddToCart?.(book)}
        >
          <ShoppingCart
            size={14}
            strokeWidth={1.8}
            className="mr-1.5"
            aria-hidden="true"
          />
          Add to Cart
        </button>
      </div>
    </article>
  );
}

export default BookCard;
