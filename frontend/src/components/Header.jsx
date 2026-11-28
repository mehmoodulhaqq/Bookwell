
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  Search as SearchIcon,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import CategorySidebar from "./CategorySidebar";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const categories = [
  { name: "Fiction", slug: "fiction" },
  { name: "Classics", slug: "classics" },
  { name: "Fantasy & Science Fiction", slug: "fantasy-science-fiction" },
  { name: "Mystery & Thriller", slug: "mystery-thriller" },
  { name: "Romance", slug: "romance" },
  { name: "Horror", slug: "horror" },
  { name: "Non-Fiction", slug: "non-fiction" },
  { name: "Biography & Memoir", slug: "biography-memoir" },
  { name: "Self-Help", slug: "self-help" },
  { name: "Business & Economics", slug: "business-economics" },
  { name: "Science & Technology", slug: "science-technology" },
  { name: "Academic & Education", slug: "academic-education" },
  { name: "Children & Young Adults", slug: "children-young-adults" },
];

function Header() {
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const { itemCount } = useCart();
  const { wishlist } = useWishlist();

  const wishlistCount = wishlist.length;

  function handleSearch(event) {
    event.preventDefault();
    const query = searchQuery.trim();

    if (!query) return;

    navigate(`/search?q=${encodeURIComponent(query)}`);
    setSearchQuery("");
  }

  function closeCategories() {
    setCategoriesOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#e6d4bc] bg-[#fff9f0]/95 shadow-[0_2px_12px_rgba(73,49,38,0.06)] backdrop-blur">
      <div className="mx-auto flex min-h-[64px] max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:gap-6 sm:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <div className="min-[601px]:hidden">
            <CategorySidebar />
          </div>

          <Link
            to="/"
            className="shrink-0 font-heading text-[1.4rem] font-bold tracking-tight text-text min-[601px]:text-2xl"
            aria-label="Bookwell home"
          >
            Book<span className="text-brand">well</span>
          </Link>
        </div>

        <nav className="order-3 hidden w-full items-center justify-center gap-5 whitespace-nowrap min-[601px]:flex min-[1051px]:order-none min-[1051px]:w-auto">
          <Link to="/" className="text-sm font-medium text-text transition-colors hover:text-brand">
            Home
          </Link>

          <Link to="/shop" className="text-sm font-medium text-text transition-colors hover:text-brand">
            Shop All
          </Link>

          <div className="relative">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 border-0 bg-transparent text-sm font-medium text-text transition-colors hover:text-brand"
              aria-expanded={categoriesOpen}
              aria-haspopup="true"
              onClick={() => setCategoriesOpen((open) => !open)}
            >
              Categories
              <ChevronDown aria-hidden="true" size={15} strokeWidth={1.8} />
            </button>

            {categoriesOpen && (
              <div className="absolute left-0 top-[calc(100%+18px)] z-30 max-h-[420px] w-[260px] overflow-y-auto rounded-lg border border-gray-200 bg-white p-2 shadow-lg">
                {categories.map((category) => (
                  <Link
                    key={category.slug}
                    to={`/categories/${category.slug}`}
                    className="block rounded px-3 py-2.5 text-sm text-text hover:bg-gray-50 hover:text-brand"
                    onClick={closeCategories}
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/about" className="text-sm font-medium text-text transition-colors hover:text-brand">
            About
          </Link>
        </nav>

        <form
          className="order-3 flex min-w-0 basis-full items-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 sm:flex-1 min-[601px]:order-none min-[601px]:basis-auto min-[1051px]:max-w-[360px]"
          role="search"
          onSubmit={handleSearch}
        >
          <input
            type="search"
            placeholder="Search books, authors, ISBN..."
            aria-label="Search books"
            className="min-w-0 flex-1 border-0 bg-transparent px-3.5 py-2.5 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-4"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />

          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 bg-brand px-3.5 py-2.5 text-sm text-white transition-colors hover:bg-brand/90"
          >
            <SearchIcon aria-hidden="true" size={15} strokeWidth={2} />
            Search
          </button>
        </form>

        <div className="flex shrink-0 items-center gap-3 whitespace-nowrap sm:gap-4">
          <Link
            to="/wishlist"
            className="flex flex-col items-center gap-0.5 text-xs text-text transition-colors hover:text-brand max-[600px]:hidden"
            aria-label={`Wishlist, ${wishlistCount} items`}
          >
            <span className="relative">
              <Heart aria-hidden="true" size={18} strokeWidth={1.8} />

              {wishlistCount > 0 && (
                <span className="absolute -right-2 -top-2 flex size-[18px] items-center justify-center rounded-full bg-brand text-[10px] font-bold leading-none text-white">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </span>

            <span>Wishlist</span>
          </Link>

          <Link
            to="/account"
            className="flex flex-col items-center gap-0.5 text-xs text-text transition-colors hover:text-brand max-[600px]:hidden"
          >
            <UserRound aria-hidden="true" size={18} strokeWidth={1.8} />
            <span>Account</span>
          </Link>

          <Link
            to="/cart"
            className="flex flex-col items-center gap-0.5 text-xs text-text transition-colors hover:text-brand"
            aria-label={`Cart, ${itemCount} items`}
          >
            <span className="relative">
              <ShoppingCart aria-hidden="true" size={20} strokeWidth={1.8} />

              {itemCount > 0 && (
                <span className="absolute -right-2 -top-2 flex size-[18px] items-center justify-center rounded-full bg-brand text-[10px] font-bold leading-none text-white">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </span>

            <span>Cart</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Header;
