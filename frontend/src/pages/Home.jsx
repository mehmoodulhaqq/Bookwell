
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import BookCard from "../components/BookCard";
import SearchBar from "../components/SearchBar";
import { useCart } from "../context/CartContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const fallbackCategories = [
  { name: "Fiction", slug: "fiction" },
  { name: "Classics", slug: "classics" },
  { name: "Fantasy & Science Fiction", slug: "fantasy-science-fiction" },
  { name: "Mystery & Thriller", slug: "mystery-thriller" },
  { name: "Romance", slug: "romance" },
  { name: "Non-Fiction", slug: "non-fiction" },
];

function getItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.books)) return data.books;
  if (Array.isArray(data?.categories)) return data.categories;
  if (Array.isArray(data?.data?.books)) return data.data.books;
  if (Array.isArray(data?.data?.categories)) return data.data.categories;

  return [];
}

async function getBooks(query) {
  const response = await fetch(`${API_URL}/books?${query}`);

  if (!response.ok) {
    throw new Error("Unable to load books.");
  }

  return getItems(await response.json());
}

function BookSection({
  title,
  description,
  books,
  loading,
  error,
  link,
  onAddToCart,
}) {
  return (
    <section className="py-7 sm:py-9">
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
        <div>
          <h2 className="mb-1 text-xl font-bold sm:text-2xl">
            {title}
          </h2>

          {description && (
            <p className="text-xs text-text-muted sm:text-sm">
              {description}
            </p>
          )}
        </div>

        {link && (
          <Link
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand sm:text-sm"
            to={link}
          >
            View all
            <ArrowRight aria-hidden="true" size={15} />
          </Link>
        )}
      </div>

      {loading ? (
        <p className="py-6 text-sm text-text-muted" role="status">
          Loading books...
        </p>
      ) : error ? (
        <p className="py-6 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : books.length === 0 ? (
        <p className="py-6 text-sm text-text-muted">
          No books are available here yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {books.map((book) => (
            <BookCard
              key={book.id || book._id || book.slug}
              book={book}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function Home() {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [featured, setFeatured] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [categories, setCategories] = useState(fallbackCategories);

  const [loading, setLoading] = useState({
    featured: true,
    bestsellers: true,
    newArrivals: true,
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;

    async function loadSection(key, query, setter) {
      try {
        const books = await getBooks(query);

        if (active) {
          setter(books);
        }
      } catch (error) {
        if (active) {
          setErrors((current) => ({
            ...current,
            [key]: error.message,
          }));
        }
      } finally {
        if (active) {
          setLoading((current) => ({
            ...current,
            [key]: false,
          }));
        }
      }
    }

    async function loadCategories() {
      try {
        const response = await fetch(`${API_URL}/categories`);

        if (!response.ok) {
          throw new Error("Unable to load categories.");
        }

        const items = getItems(await response.json());

        if (active && items.length) {
          setCategories(items);
        }
      } catch {
        // Keep fallback categories if the API is unavailable.
      }
    }

    loadSection(
      "featured",
      "featured=true&limit=8",
      setFeatured
    );

    loadSection(
      "bestsellers",
      "sort=bestselling&limit=8",
      setBestsellers
    );

    loadSection(
      "newArrivals",
      "sort=newest&limit=8",
      setNewArrivals
    );

    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  function handleSearch(query) {
    if (query) {
      navigate(`/search?q=${encodeURIComponent(query)}`);
    }
  }

  const categoriesToShow = categories.slice(0, 6);

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="bg-[#f5eee3] py-9 sm:py-14">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-7 px-4 sm:px-6 min-[851px]:grid-cols-[minmax(0,1.1fr)_minmax(260px,0.9fr)] min-[851px]:gap-12">
          <div>
            <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand sm:text-xs">
              A good book changes everything
            </p>

            <h1 className="mb-4 max-w-[620px] text-[clamp(2rem,5vw,4rem)] font-bold leading-tight">
              Find your next favourite book.
            </h1>

            <p className="mb-6 max-w-[540px] text-sm leading-6 text-text-muted sm:text-base sm:leading-7">
              Explore stories, ideas, and new perspectives. Discover books
              across genres and find something worth keeping.
            </p>

            <div className="max-w-[560px]">
              <SearchBar onSearch={handleSearch} />
            </div>
          </div>

          {/* Decorative Book Illustration */}
          <div
            className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-2xl border border-[#e6d4bc] bg-[#fff9f0] px-4 py-7 sm:min-h-[260px] min-[851px]:min-h-[300px]"
            aria-label="Illustration of three books"
          >
            <div
              className="absolute left-8 top-8 h-14 w-14 rounded-full bg-[#f5eee3] sm:h-16 sm:w-16"
              aria-hidden="true"
            />

            <div
              className="absolute bottom-7 right-10 h-9 w-9 rounded-full bg-[#e6d4bc]"
              aria-hidden="true"
            />

            <div
              className="relative flex items-end justify-center -space-x-3 sm:-space-x-4"
              aria-hidden="true"
            >
              <div className="relative z-0 flex h-32 w-[78px] -rotate-[11deg] flex-col items-center justify-between rounded-md border border-[#493126] bg-[#493126] px-2 py-3 text-center text-white shadow-[0_12px_22px_rgba(73,49,38,0.18)] sm:h-36 sm:w-[88px] min-[851px]:h-44 min-[851px]:w-[108px]">
                <span className="h-1 w-8 rounded-full bg-white/50" />
                <span className="font-heading text-sm font-bold leading-tight min-[851px]:text-base">
                  The art of
                  <br />
                  wonder
                </span>
                <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/75">
                  Bookwell press
                </span>
              </div>

              <div className="relative z-10 flex h-36 w-[86px] flex-col items-center justify-between rounded-md border border-[#a77b59] bg-[#c49a72] px-2 py-3 text-center text-[#493126] shadow-[0_16px_28px_rgba(73,49,38,0.2)] sm:h-40 sm:w-[96px] min-[851px]:h-52 min-[851px]:w-[120px]">
                <span className="h-1 w-9 rounded-full bg-[#49392e]/30" />
                <span className="font-heading text-base font-extrabold leading-tight min-[851px]:text-lg">
                  Small
                  <br />
                  beginnings
                </span>
                <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-[#49392e]/70">
                  A collection
                </span>
              </div>

              <div className="relative z-0 flex h-32 w-[78px] rotate-[10deg] flex-col items-center justify-between rounded-md border border-[#76513b] bg-[#a77b59] px-2 py-3 text-center text-white shadow-[0_12px_22px_rgba(73,49,38,0.18)] sm:h-36 sm:w-[88px] min-[851px]:h-44 min-[851px]:w-[108px]">
                <span className="h-1 w-8 rounded-full bg-white/50" />
                <span className="font-heading text-sm font-bold leading-tight min-[851px]:text-base">
                  Beyond
                  <br />
                  the blue
                </span>
                <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/75">
                  New worlds
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">

        {/* Categories */}
        <section className="pb-3 pt-7 sm:pt-10">
          <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
            <div>
              <h2 className="mb-1 text-xl font-bold sm:text-2xl">
                Explore categories
              </h2>

              <p className="text-xs text-text-muted sm:text-sm">
                Find books that match your interests.
              </p>
            </div>

            <Link
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand sm:text-sm"
              to="/shop"
            >
              Shop all
              <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            {categoriesToShow.map((category) => (
              <Link
                key={category.id || category.slug || category.name}
                className="flex min-h-[54px] items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-3 text-xs font-semibold transition-colors hover:border-brand hover:bg-gray-50 sm:min-h-[62px] sm:px-4 sm:text-sm"
                to={`/categories/${category.slug}`}
              >
                <span>{category.name}</span>

                <ArrowRight
                  className="shrink-0 text-brand"
                  aria-hidden="true"
                  size={15}
                />
              </Link>
            ))}
          </div>
        </section>

        {/* Book Sections */}
        <BookSection
          title="Featured books"
          description="Handpicked reads worth discovering."
          books={featured}
          loading={loading.featured}
          error={errors.featured}
          link="/shop?featured=true"
          onAddToCart={addItem}
        />

        <BookSection
          title="Bestsellers"
          description="Popular choices among readers."
          books={bestsellers}
          loading={loading.bestsellers}
          error={errors.bestsellers}
          link="/shop?sort=bestselling"
          onAddToCart={addItem}
        />

        <BookSection
          title="New arrivals"
          description="Fresh additions to the shelves."
          books={newArrivals}
          loading={loading.newArrivals}
          error={errors.newArrivals}
          link="/shop?sort=newest"
          onAddToCart={addItem}
        />

        {/* Bottom CTA */}
        <section className="my-9 mb-10 rounded-xl bg-brand-light px-4 py-6 text-center sm:my-12 sm:mb-16 sm:p-9">
          <h2 className="mb-2 text-xl font-bold sm:text-2xl">
            There is always another story.
          </h2>

          <p className="mb-4 text-sm text-text-muted">
            Browse the collection and find your next read.
          </p>

          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand/90"
            to="/shop"
          >
            Explore all books
          </Link>
        </section>
      </div>
    </div>
  );
}

export default Home;
