
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BookCard from "../components/BookCard";
import Pagination from "../components/Pagination";
import { useCart } from "../context/CartContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const PAGE_SIZE = 12;

function getBooksResponse(data) {
  const books = Array.isArray(data)
    ? data
    : data?.books || data?.data?.books || data?.data || [];

  return {
    books: Array.isArray(books) ? books : [],
    totalPages: Number(
      data?.totalPages ??
      data?.pagination?.totalPages ??
      data?.data?.totalPages ??
      1
    ),
    total: Number(
      data?.total ??
      data?.pagination?.total ??
      data?.data?.total ??
      books.length
    ),
  };
}

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem } = useCart();

  const [books, setBooks] = useState([]);
  const [sort, setSort] = useState(
    searchParams.get("sort") || "newest"
  );
  const [page, setPage] = useState(
    Math.max(1, Number(searchParams.get("page")) || 1)
  );

  const [totalPages, setTotalPages] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadBooks() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort,
      });

      try {
        const response = await fetch(
          `${API_URL}/books?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Could not load books. Please try again.");
        }

        const result = getBooksResponse(await response.json());

        if (active) {
          setBooks(result.books);
          setTotalPages(Math.max(1, result.totalPages || 1));
          setTotalBooks(result.total);
        }
      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(
            err.message || "Something went wrong while loading books."
          );
          setBooks([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBooks();

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, sort]);

  useEffect(() => {
    const next = new URLSearchParams();

    if (sort !== "newest") {
      next.set("sort", sort);
    }

    if (page > 1) {
      next.set("page", String(page));
    }

    setSearchParams(next, { replace: true });
  }, [sort, page, setSearchParams]);

  const stateClass =
    "rounded-lg border border-gray-200 px-4 py-10 text-center text-sm text-text-muted sm:px-5 sm:py-12";

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10 sm:pb-[60px]">
      {/* Page Header */}
      <header className="mb-6 sm:mb-7">
        <h1 className="mb-2 text-2xl font-bold sm:text-[clamp(1.8rem,4vw,2.5rem)]">
          Shop All Books
        </h1>

        <p className="text-sm text-text-muted sm:text-[0.95rem]">
          Explore our collection and find your next great read.
        </p>
      </header>

      {/* Sorting */}
      <div className="mb-5 flex justify-end sm:mb-6">
        <label className="flex items-center gap-2 whitespace-nowrap text-xs text-text-muted sm:text-sm">
          <span>Sort by</span>

          <select
            aria-label="Sort books"
            className="min-h-10 rounded-lg border border-[#e6d4bc] bg-white py-2 pl-2.5 pr-7 text-xs text-text sm:pl-3 sm:pr-8 sm:text-sm"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest arrivals</option>
            <option value="bestselling">Bestselling</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Highest rated</option>
            <option value="title_asc">Alphabetical</option>
          </select>
        </label>
      </div>

      {/* Book Results */}
      <section className="min-w-0" aria-label="Book results">
        <div className="mb-4 flex items-center justify-between gap-3 text-xs text-text-muted sm:text-sm">
          <span>
            {loading ? "Loading results..." : `${totalBooks} books found`}
          </span>
        </div>

        {loading ? (
          <div className={stateClass} role="status">
            Loading books...
          </div>
        ) : error ? (
          <div className={`${stateClass} text-red-700`} role="alert">
            {error}
          </div>
        ) : books.length === 0 ? (
          <div className={stateClass}>
            <h2 className="mb-2 text-lg font-bold text-text sm:text-xl">
              No books found
            </h2>

            <p>
              There are no books to show right now. Please check back soon.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
              {books.map((book) => (
                <BookCard
                  key={book.id || book._id || book.slug}
                  book={book}
                  onAddToCart={addItem}
                />
              ))}
            </div>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </main>
  );
}

export default Shop;
