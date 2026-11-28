
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ListFilter } from "lucide-react";
import BookCard from "../components/BookCard";
import FilterPanel from "../components/FilterPanel";
import Pagination from "../components/Pagination";
import { useCart } from "../context/CartContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const PAGE_SIZE = 12;

const initialFilters = {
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

function normalizeList(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function Category() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem } = useCart();

  const [category, setCategory] = useState(null);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [formats, setFormats] = useState([
    "Paperback",
    "Hardcover",
    "E-book",
  ]);

  const [filters, setFilters] = useState(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [sort, setSort] = useState(
    searchParams.get("sort") || "newest"
  );

  const [page, setPage] = useState(
    Math.max(1, Number(searchParams.get("page")) || 1)
  );

  const [totalPages, setTotalPages] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);

  const [loading, setLoading] = useState(true);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  const activeFilterCount = Object.values(filters).filter(
    (value) => value !== "" && value !== false && value != null
  ).length;

  // Load Category and Filter Options
  useEffect(() => {
    let active = true;

    async function loadCategory() {
      setCategoryLoading(true);
      setCategoryError("");

      try {
        const response = await fetch(
          `${API_URL}/categories/${encodeURIComponent(slug)}`
        );

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("This category could not be found.");
          }

          throw new Error("Unable to load this category.");
        }

        const data = await response.json();
        const result =
          data.category || data.data?.category || data.data || data;

        if (active) {
          setCategory(result);
        }
      } catch (err) {
        if (active) {
          setCategoryError(err.message);
        }
      } finally {
        if (active) {
          setCategoryLoading(false);
        }
      }
    }

    async function loadOptions() {
      try {
        const [categoryResponse, filterResponse] = await Promise.all([
          fetch(`${API_URL}/categories`),
          fetch(`${API_URL}/books/filters`),
        ]);

        if (categoryResponse.ok) {
          const items = normalizeList(
            await categoryResponse.json(),
            "categories"
          );

          if (active) {
            setCategories(items);
          }
        }

        if (filterResponse.ok) {
          const data = await filterResponse.json();

          if (active) {
            if (Array.isArray(data.languages)) {
              setLanguages(data.languages);
            }

            if (Array.isArray(data.formats) && data.formats.length) {
              setFormats(data.formats);
            }
          }
        }
      } catch {
        // Keep the page usable with available filter options.
      }
    }

    loadCategory();
    loadOptions();

    return () => {
      active = false;
    };
  }, [slug]);

  // Load Category Books
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadBooks() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        category: slug,
        page: String(page),
        limit: String(PAGE_SIZE),
        sort,
      });

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== false && value != null) {
          params.set(key, String(value));
        }
      });

      try {
        const response = await fetch(
          `${API_URL}/books?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Could not load books for this category.");
        }

        const data = await response.json();
        const result =
          data.books || data.data?.books || data.data || [];

        const items = Array.isArray(result) ? result : [];

        if (active) {
          setBooks(items);

          setTotalPages(
            Math.max(
              1,
              Number(
                data.totalPages ??
                data.pagination?.totalPages ??
                data.data?.totalPages ??
                1
              )
            )
          );

          setTotalBooks(
            Number(
              data.total ??
              data.pagination?.total ??
              data.data?.total ??
              items.length
            )
          );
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
  }, [slug, page, sort, filters]);

  // Synchronize URL Parameters
  useEffect(() => {
    const next = new URLSearchParams();

    if (sort !== "newest") {
      next.set("sort", sort);
    }

    if (page > 1) {
      next.set("page", String(page));
    }

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== false && value != null) {
        next.set(key, String(value));
      }
    });

    setSearchParams(next, { replace: true });
  }, [sort, page, filters, setSearchParams]);

  function changeFilters(nextFilters) {
    setFilters(nextFilters);
    setPage(1);
  }

  function clearFilters() {
    setFilters(initialFilters);
    setSort("newest");
    setPage(1);
  }

  const categoryName =
    category?.name ||
    category?.title ||
    slug
      ?.split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const stateClass =
    "rounded-lg border border-gray-200 px-4 py-10 text-center text-sm text-text-muted sm:px-5 sm:py-12";

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9 sm:pb-[60px]">
      {/* Breadcrumb */}
      <nav
        className="mb-4 flex flex-wrap gap-2 text-xs text-text-muted sm:mb-5 sm:text-sm"
        aria-label="Breadcrumb"
      >
        <Link className="text-brand" to="/">
          Home
        </Link>

        <span aria-hidden="true">/</span>

        <Link className="text-brand" to="/shop">
          Shop All
        </Link>

        <span aria-hidden="true">/</span>

        <span>{categoryName}</span>
      </nav>

      {categoryLoading ? (
        <div className={stateClass} role="status">
          Loading category...
        </div>
      ) : categoryError ? (
        <div className={`${stateClass} text-red-700`} role="alert">
          <h2 className="mb-2 text-lg font-bold text-text sm:text-xl">
            Category unavailable
          </h2>

          <p>{categoryError}</p>

          <Link
            className="mt-3 inline-block font-bold text-brand"
            to="/shop"
          >
            Browse all books
          </Link>
        </div>
      ) : (
        <>
          {/* Category Header */}
          <header className="mb-6 rounded-xl bg-gray-50 p-4 sm:mb-7 sm:p-7">
            <h1 className="mb-2 text-2xl font-bold sm:text-[clamp(1.8rem,4vw,2.5rem)]">
              {categoryName}
            </h1>

            <p className="max-w-[720px] text-sm leading-6 text-text-muted sm:text-base sm:leading-7">
              {category?.description ||
                `Explore books in ${categoryName}. Discover stories, authors, and ideas from this collection.`}
            </p>
          </header>

          <div className="grid items-start gap-4 sm:gap-5 min-[651px]:grid-cols-[220px_minmax(0,1fr)] min-[901px]:grid-cols-[250px_minmax(0,1fr)] min-[901px]:gap-[26px]">
            {/* Filters */}
            <aside className="min-w-0">
              <button
                className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#e6d4bc] bg-white px-3.5 text-sm font-semibold text-text hover:bg-[#f5eee3] min-[651px]:hidden"
                type="button"
                aria-expanded={filtersOpen}
                aria-controls="category-filters"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <ListFilter
                  aria-hidden="true"
                  size={17}
                  strokeWidth={1.8}
                />

                {filtersOpen ? "Hide filters" : "Filters"}

                {activeFilterCount > 0
                  ? ` (${activeFilterCount})`
                  : ""}
              </button>

              <div
                id="category-filters"
                className={`${filtersOpen ? "block" : "hidden"} min-[651px]:block`}
              >
                <FilterPanel
                  filters={filters}
                  categories={categories}
                  languages={languages}
                  formats={formats}
                  onChange={changeFilters}
                />
              </div>
            </aside>

            {/* Category Books */}
            <section
              className="min-w-0"
              aria-label={`${categoryName} books`}
            >
              <div className="mb-4 flex flex-col items-start justify-between gap-3 sm:mb-5 min-[651px]:flex-row min-[651px]:items-center">
                <span className="text-xs text-text-muted sm:text-sm">
                  {loading
                    ? "Loading books..."
                    : `${totalBooks} books found`}
                </span>

                <label className="flex items-center gap-2 text-xs text-text-muted sm:text-sm">
                  <span>Sort by</span>

                  <select
                    className="min-h-10 rounded border border-gray-200 bg-white py-1.5 pl-2 pr-7 text-xs text-text sm:text-sm"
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
                    No books in this category yet
                  </h2>

                  <p>
                    Try another category or change your filters.
                  </p>

                  <button
                    type="button"
                    className="mt-3 border-0 bg-transparent font-bold text-brand"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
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
          </div>
        </>
      )}
    </main>
  );
}

export default Category;
