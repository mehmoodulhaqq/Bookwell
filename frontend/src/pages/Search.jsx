
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ListFilter } from "lucide-react";
import BookCard from "../components/BookCard";
import SearchBar from "../components/SearchBar";
import FilterPanel from "../components/FilterPanel";
import Pagination from "../components/Pagination";
import { useCart } from "../context/CartContext";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const LIMIT = 12;

const EMPTY_FILTERS = {
  category: "",
  minPrice: "",
  maxPrice: "",
  author: "",
  publisher: "",
  language: "",
  year: "",
  format: "",
  minRating: "",
  inStockOnly: false,
};

function parseResults(data) {
  const rows = Array.isArray(data)
    ? data
    : data?.books || data?.data?.books || data?.data || [];

  return {
    books: Array.isArray(rows) ? rows : [],
    total: Number(
      data?.total ??
      data?.pagination?.total ??
      data?.data?.total ??
      rows.length
    ),
    pages: Number(
      data?.totalPages ??
      data?.pagination?.totalPages ??
      data?.data?.totalPages ??
      1
    ),
  };
}

function Search() {
  const [params, setParams] = useSearchParams();
  const { addItem } = useCart();

  const [query, setQuery] = useState(params.get("q") || "");
  const [submitted, setSubmitted] = useState(params.get("q") || "");

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [formats, setFormats] = useState([
    "Paperback",
    "Hardcover",
    "E-book",
  ]);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [sort, setSort] = useState(
    params.get("sort") || "newest"
  );

  const [page, setPage] = useState(
    Math.max(1, Number(params.get("page")) || 1)
  );

  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasFilters = Object.values(filters).some(
    (value) => value !== "" && value !== false
  );

  const activeFilterCount = Object.values(filters).filter(
    (value) => value !== "" && value !== false
  ).length;

  // Load Filter Options
  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const [categoryResponse, filterResponse] = await Promise.all([
          fetch(`${API}/categories`),
          fetch(`${API}/books/filters`),
        ]);

        if (categoryResponse.ok) {
          const data = await categoryResponse.json();

          const rows = Array.isArray(data)
            ? data
            : data?.categories ||
              data?.data?.categories ||
              data?.data ||
              [];

          if (active && Array.isArray(rows)) {
            setCategories(rows);
          }
        }

        if (filterResponse.ok) {
          const data = await filterResponse.json();

          if (active && Array.isArray(data.languages)) {
            setLanguages(data.languages);
          }

          if (
            active &&
            Array.isArray(data.formats) &&
            data.formats.length
          ) {
            setFormats(data.formats);
          }
        }
      } catch {
        // Optional filter metadata.
      }
    }

    loadOptions();

    return () => {
      active = false;
    };
  }, []);

  // Sync with Browser Back/Forward Navigation
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Sync editable search state with browser navigation.
    setQuery(params.get("q") || "");
    setSubmitted(params.get("q") || "");
    setSort(params.get("sort") || "newest");
    setPage(Math.max(1, Number(params.get("page")) || 1));
  }, [params]);

  // Load Search Results
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      if (!submitted.trim() && !hasFilters) {
        setBooks([]);
        setTotal(0);
        setPages(1);
        setLoading(false);
        setError("");
        return;
      }

      setLoading(true);
      setError("");

      const queryParams = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
        sort,
      });

      if (submitted.trim()) {
        queryParams.set("q", submitted.trim());
      }

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== false && value != null) {
          queryParams.set(key, String(value));
        }
      });

      try {
        const response = await fetch(
          `${API}/books?${queryParams.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            "Search could not be completed. Please try again."
          );
        }

        const result = parseResults(await response.json());

        if (active) {
          setBooks(result.books);
          setTotal(result.total);
          setPages(Math.max(1, result.pages));
        }
      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(err.message);
          setBooks([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [submitted, page, sort, filters, hasFilters]);

  // Submit Search
  function submit(value = query) {
    const clean = value.trim();

    setQuery(clean);
    setSubmitted(clean);
    setPage(1);

    const next = new URLSearchParams();

    if (clean) {
      next.set("q", clean);
    }

    if (sort !== "newest") {
      next.set("sort", sort);
    }

    setParams(next);
  }

  const stateClass =
    "rounded-lg border border-gray-200 px-4 py-10 text-center text-sm text-text-muted sm:px-5 sm:py-12";

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10 sm:pb-[60px]">
      {/* Page Header */}
      <header className="mb-5 sm:mb-6">
        <h1 className="mb-2 text-2xl font-bold sm:text-[clamp(1.8rem,4vw,2.5rem)]">
          Search Books
        </h1>

        <p className="text-sm text-text-muted">
          Search by book title, author, ISBN, or publisher.
        </p>
      </header>

      {/* Search Bar */}
      <div className="mb-5 max-w-[760px]">
        <SearchBar
          initialValue={query}
          onSearch={submit}
          placeholder="What would you like to read?"
        />
      </div>

      {/* Filters and Sorting */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#e6d4bc] bg-white px-3.5 text-xs font-semibold text-text hover:bg-[#f5eee3] sm:text-sm"
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="search-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <ListFilter
            aria-hidden="true"
            size={17}
            strokeWidth={1.8}
          />

          {filtersOpen ? "Hide filters" : "Filters"}

          {hasFilters ? ` (${activeFilterCount})` : ""}
        </button>

        {(submitted.trim() || hasFilters) && (
          <label className="flex items-center gap-2 text-xs text-text-muted sm:text-sm">
            <span>Sort by</span>

            <select
              className="min-h-10 rounded-lg border border-[#e6d4bc] bg-white px-2.5 text-xs text-text sm:px-3 sm:text-sm"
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
        )}
      </div>

      {/* Filter Panel */}
      {filtersOpen && (
        <div className="mb-6 max-w-[850px]" id="search-filters">
          <FilterPanel
            filters={filters}
            categories={categories}
            languages={languages}
            formats={formats}
            onChange={(next) => {
              setFilters(next);
              setPage(1);
            }}
          />
        </div>
      )}

      {/* Empty Search State */}
      {!submitted.trim() && !hasFilters ? (
        <div className={stateClass}>
          <h2 className="mb-2 text-lg font-bold text-text sm:text-xl">
            What are you looking for?
          </h2>

          <p>
            Enter a title, author, ISBN, or publisher to search our collection.
          </p>

          <Link
            className="mt-3 inline-block font-bold text-brand"
            to="/shop"
          >
            Browse all books
          </Link>
        </div>
      ) : (
        <section className="min-w-0" aria-label="Search results">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted sm:mb-5 sm:text-sm">
            <span>
              {loading
                ? "Searching..."
                : `${total} results for "${submitted}"`}
            </span>
          </div>

          {loading ? (
            <div className={stateClass} role="status">
              Searching books...
            </div>
          ) : error ? (
            <div className={`${stateClass} text-red-700`} role="alert">
              {error}
            </div>
          ) : books.length === 0 ? (
            <div className={stateClass}>
              <h2 className="mb-2 text-lg font-bold text-text sm:text-xl">
                No matching books found
              </h2>

              <p>
                Try another search term or adjust your filters.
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
                totalPages={pages}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}
    </main>
  );
}

export default Search;
