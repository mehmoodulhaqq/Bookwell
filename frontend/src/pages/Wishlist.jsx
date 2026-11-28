
import { useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { getWishlistBookId } from "../services/wishlistStorage";

function Wishlist() {
  const {
    wishlist: books,
    loading,
    toggleWishlist,
  } = useWishlist();

  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  async function removeBook(book) {
    const bookId = getWishlistBookId(book);

    if (!bookId) {
      setError("This wishlist item is missing its book ID.");
      return;
    }

    setRemovingId(String(bookId));
    setError("");

    try {
      await toggleWishlist(book);
    } catch (err) {
      setError(err.message || "Unable to remove this book.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="mx-auto max-w-5xl rounded-lg border border-gray-200 bg-white p-6 sm:p-8">
      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">My Wishlist</h2>

        <span className="text-sm text-text-muted">
          {books.length} {books.length === 1 ? "book" : "books"}
        </span>
      </div>

      {error && (
        <p
          className="mb-3.5 rounded bg-red-50 p-2.5 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-text-muted" role="status">
          Loading your wishlist...
        </p>
      ) : books.length === 0 ? (
        <div className="px-2 py-6 text-center text-text-muted">
          <p>Your wishlist is empty.</p>

          <Link
            className="mt-3 inline-block font-bold text-brand"
            to="/shop"
          >
            Browse books
          </Link>
        </div>
      ) : (
        <div className="grid gap-3.5">
          {books.map((book) => {
            const id = getWishlistBookId(book);

            const title =
              book.title ||
              book.bookTitle ||
              book.book_title ||
              "Untitled book";

            const slug =
              book.slug ||
              book.bookSlug ||
              book.book_slug ||
              id;

            const cover =
              book.coverUrl ||
              book.cover_url ||
              book.coverImage ||
              book.cover_image ||
              book.cover_image_url;

            const price = Number(
              book.price ??
              book.currentPrice ??
              book.current_price ??
              0
            );

            const authors = book.authors;

            const authorText = Array.isArray(authors)
              ? authors
                  .map((author) =>
                    typeof author === "string" ? author : author?.name
                  )
                  .filter(Boolean)
                  .join(", ")
              : authors || book.author || "";

            return (
              <article
                key={id}
                className="grid grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-3.5 border-b border-gray-200 pb-3.5 max-[520px]:grid-cols-[64px_minmax(0,1fr)]"
              >
                <Link
                  to={"/books/" + encodeURIComponent(slug)}
                  aria-label={"View " + title}
                >
                  {cover ? (
                    <img
                      className="h-[104px] w-[76px] rounded object-cover max-[520px]:h-[90px] max-[520px]:w-16"
                      src={cover}
                      alt={title + " cover"}
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-[104px] w-[76px] place-items-center rounded bg-gray-50 p-1.5 text-center text-xs text-text-muted max-[520px]:h-[90px] max-[520px]:w-16">
                      No cover
                    </div>
                  )}
                </Link>

                <div className="min-w-0">
                  <Link
                    className="break-words font-extrabold"
                    to={"/books/" + encodeURIComponent(slug)}
                  >
                    {title}
                  </Link>

                  {authorText && (
                    <p className="mt-1 text-sm text-text-muted">
                      {authorText}
                    </p>
                  )}

                  <p className="mt-2 font-bold">
                    PKR {price.toLocaleString("en-PK")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeBook(book)}
                  disabled={removingId === String(id)}
                  className="rounded-md border border-gray-200 bg-white px-3 py-2 text-xs hover:border-brand disabled:cursor-not-allowed disabled:opacity-60 max-[520px]:col-start-2 max-[520px]:justify-self-start"
                >
                  {removingId === String(id)
                    ? "Removing..."
                    : "Remove"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Wishlist;
