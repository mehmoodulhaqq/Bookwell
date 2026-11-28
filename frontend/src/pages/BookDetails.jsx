
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Minus, Plus, ShoppingCart, Star } from "lucide-react";
import BookCard from "../components/BookCard";
import { useCart } from "../context/CartContext";

const API = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

function unwrapBook(data) {
  return data?.book || data?.data?.book || data?.data || data;
}

function getPrice(book) {
  const value = Number(book?.price ?? book?.sale_price ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function getCover(book) {
  return book?.coverUrl || book?.cover_url || book?.imageUrl || book?.image_url || "";
}

function getAuthors(book) {
  if (Array.isArray(book?.authors)) {
    return book.authors.map((item) => typeof item === "string" ? item : item?.name).filter(Boolean).join(", ");
  }
  return book?.author || book?.author_name || book?.authors || "Unknown author";
}

function BookDetails() {
  const { slug } = useParams();
  const { addItem } = useCart();

  const [book, setBook] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");
      setBook(null);
      setRelated([]);

      try {
        const response = await fetch(API + "/books/" + encodeURIComponent(slug), { signal: controller.signal });
        if (response.status === 404) throw new Error("This book could not be found.");
        if (!response.ok) throw new Error("Unable to load this book.");

        const result = unwrapBook(await response.json());
        if (!result || typeof result !== "object") throw new Error("The book response was invalid.");
        if (!active) return;

        setBook(result);
        setQuantity(1);

        const category = Array.isArray(result.categories)
          ? result.categories[0]?.slug || result.categories[0]?.name
          : result.category?.slug || result.category;

        if (category) {
          try {
            const relatedResponse = await fetch(
              API + "/books?category=" + encodeURIComponent(category) + "&limit=4",
              { signal: controller.signal }
            );

            if (relatedResponse.ok) {
              const data = await relatedResponse.json();
              const rows = Array.isArray(data) ? data : data?.books || data?.data?.books || data?.data || [];

              if (active && Array.isArray(rows)) {
                setRelated(rows.filter((item) => item.id !== result.id && item.slug !== result.slug).slice(0, 4));
              }
            }
          } catch {
            /* Related books are optional. */
          }
        }
      } catch (err) {
        if (active && err.name !== "AbortError") setError(err.message || "Something went wrong.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug]);

  function addToCart() {
    if (!book) return;

    const stock = Number(book.stockQuantity ?? book.stock_quantity ?? book.stock ?? 0);

    const cartBook = {
      ...book,
      id: book.id || book._id || book.slug,
      title: book.title || "Untitled book",
      authors: getAuthors(book),
      price: getPrice(book),
      coverUrl: getCover(book),
      stock,
    };

    addItem(cartBook, quantity);

    setMessage("Added to your cart.");
    window.setTimeout(() => setMessage(""), 2500);
  }

  const stateClass = "mx-auto my-14 max-w-[700px] px-5 py-10 text-center text-text-muted";

  if (loading) return <div className={stateClass} role="status">Loading book details...</div>;

  if (error || !book) {
    return (
      <div className={stateClass} role="alert">
        <h1 className="mb-2.5 text-2xl font-bold text-text">Book unavailable</h1>
        <p>{error || "This book could not be found."}</p>
        <Link className="mt-3.5 inline-block font-bold text-brand" to="/shop">Back to Shop</Link>
      </div>
    );
  }

  const price = getPrice(book);
  const oldPrice = Number(book.originalPrice ?? book.original_price ?? 0);
  const cover = getCover(book);
  const stock = Number(book.stockQuantity ?? book.stock_quantity ?? book.stock ?? 0);
  const available = book.inStock ?? book.in_stock ?? stock > 0;
  const title = book.title || "Untitled book";
  const category = Array.isArray(book.categories) ? book.categories[0] : book.category;
  const rating = book.averageRating ?? book.average_rating ?? book.rating;
  const reviews = book.reviewCount ?? book.review_count;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 min-[651px]:py-9 min-[651px]:pb-[60px]">
      <nav className="mb-[26px] flex flex-wrap gap-2 text-sm text-text-muted" aria-label="Breadcrumb">
        <Link className="text-brand" to="/">Home</Link><span>/</span>
        <Link className="text-brand" to="/shop">Shop</Link><span>/</span><span>{title}</span>
      </nav>

      <div className="grid items-start gap-6 min-[651px]:grid-cols-2 min-[851px]:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.2fr)] min-[851px]:gap-11">
        <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-gray-200 bg-gray-50 p-6 min-[651px]:min-h-[390px]">
          {cover ? (
            <img className="max-h-[340px] w-full object-contain shadow-lg min-[651px]:max-h-[440px] min-[651px]:max-w-[300px]" src={cover} alt={"Cover of " + title} />
          ) : (
            <div className="flex min-h-[260px] w-[220px] items-center justify-center bg-brand-light p-5 text-center font-heading text-2xl">
              {title}
            </div>
          )}
        </div>

        <section>
          <h1 className="mb-2.5 text-[clamp(1.9rem,4vw,2.8rem)] font-bold leading-tight">{title}</h1>
          <p className="mb-4 text-text-muted">by {getAuthors(book)}</p>

          {rating != null && (
            <p className="mb-4 inline-flex items-center gap-1.5 text-text-muted"><Star aria-hidden="true" className="text-amber-600" size={16} fill="currentColor" strokeWidth={1.5} /> {Number(rating).toFixed(1)}{reviews ? " · " + reviews + " reviews" : ""}</p>
          )}

          <div className="my-5 flex items-baseline gap-3">
            <span className="text-[1.7rem] font-extrabold">PKR {price.toLocaleString("en-PK")}</span>
            {oldPrice > price && <span className="text-text-muted line-through">PKR {oldPrice.toLocaleString("en-PK")}</span>}
          </div>

          <p className={`mb-[18px] text-sm font-bold ${available ? "text-green-700" : "text-red-700"}`}>
            {available ? stock > 0 ? "In stock · " + stock + " available" : "Available" : "Currently out of stock"}
          </p>

          <div className="flex flex-wrap items-center gap-3">

<div
  className="inline-flex h-11 items-center overflow-hidden rounded-lg border border-gray-300 bg-white"
  aria-label="Quantity"
>
  <button
    className="inline-flex h-full w-11 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-text transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
    type="button"
    aria-label="Decrease quantity"
    disabled={quantity <= 1}
    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
  >
    <Minus aria-hidden="true" size={17} strokeWidth={2} />
  </button>

  <span className="flex h-full min-w-10 items-center justify-center text-sm font-semibold tabular-nums text-text">
    {quantity}
  </span>

  <button
    className="inline-flex h-full w-11 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-text transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
    type="button"
    aria-label="Increase quantity"
    disabled={!available || (stock > 0 && quantity >= stock)}
    onClick={() => setQuantity((value) => value + 1)}
  >
    <Plus aria-hidden="true" size={17} strokeWidth={2} />
  </button>
</div>


            <button className="inline-flex min-h-[46px] items-center rounded-lg bg-brand px-6 font-bold text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-55" type="button" disabled={!available} onClick={addToCart}>
              <ShoppingCart aria-hidden="true" className="mr-2" size={17} />
              Add to Cart
            </button>
          </div>

          {message && <p className="mt-3 font-bold text-green-700" role="status">{message} <Link className="text-brand" to="/cart">View cart</Link></p>}

          <div className="mt-7 border-t border-gray-200 pt-[22px]">
            <h2 className="mb-2.5 text-xl font-bold">About this book</h2>
            <p className="whitespace-pre-line leading-7 text-text-muted">{book.description || "No description is available for this book yet."}</p>
          </div>

          <dl className="mt-[22px] grid grid-cols-2 gap-x-5 gap-y-3">
            <div className="border-b border-gray-200 py-2.5"><dt className="mb-1 text-xs text-text-muted">ISBN</dt><dd className="text-sm font-semibold">{book.isbn || "Not provided"}</dd></div>
            <div className="border-b border-gray-200 py-2.5"><dt className="mb-1 text-xs text-text-muted">Publisher</dt><dd className="text-sm font-semibold">{book.publisher?.name || book.publisher || "Not provided"}</dd></div>
            <div className="border-b border-gray-200 py-2.5"><dt className="mb-1 text-xs text-text-muted">Publication year</dt><dd className="text-sm font-semibold">{book.publicationYear || book.publication_year || (book.publication_date ? String(book.publication_date).slice(0, 4) : "Not provided")}</dd></div>
            <div className="border-b border-gray-200 py-2.5"><dt className="mb-1 text-xs text-text-muted">Language</dt><dd className="text-sm font-semibold">{book.language || "Not provided"}</dd></div>
            <div className="border-b border-gray-200 py-2.5"><dt className="mb-1 text-xs text-text-muted">Format</dt><dd className="text-sm font-semibold">{book.format || "Not provided"}</dd></div>
            <div className="border-b border-gray-200 py-2.5"><dt className="mb-1 text-xs text-text-muted">Category</dt><dd className="text-sm font-semibold">{category?.name || category || "Not provided"}</dd></div>
          </dl>
        </section>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-bold">You may also like</h2>
          <div className="grid grid-cols-2 gap-3 min-[651px]:grid-cols-3 min-[851px]:grid-cols-4 min-[851px]:gap-[18px]">
            {related.map((item) => (
              <BookCard
                key={item.id || item._id || item.slug}
                book={item}
                onAddToCart={addItem}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default BookDetails;
