import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import { Link } from "react-router-dom";

const defaultCategories = [
  { name: "Fiction", slug: "fiction" },
  { name: "Classics", slug: "classics" },
  { name: "Fantasy & Science Fiction", slug: "fantasy-science-fiction" },
  { name: "Mystery & Thriller", slug: "mystery-thriller" },
  { name: "Romance", slug: "romance" },
  { name: "Horror", slug: "horror" },
  { name: "Non-Fiction", slug: "non-fiction" },
  { name: "Biography & Memoir", slug: "biography-memoir" },
  { name: "Self-Help & Personal Development", slug: "self-help" },
  { name: "Business & Economics", slug: "business-economics" },
  { name: "Science & Technology", slug: "science-technology" },
  { name: "Academic & Education", slug: "academic-education" },
  { name: "Children & Young Adults", slug: "children-young-adults" },
];

function CategorySidebar({ categories = defaultCategories }) {
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();

  function closeSidebar() {
    setIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") closeSidebar();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#e6d4bc] bg-[#fff9f0] p-0 text-text transition-colors hover:bg-[#f5eee3]"
        aria-label="Open book categories"
        aria-expanded={isOpen}
        aria-controls={titleId}
        onClick={() => setIsOpen(true)}
      >
        <Menu aria-hidden="true" size={20} strokeWidth={1.8} />
      </button>

      {createPortal(<div
        className={`fixed inset-0 z-50 bg-black/40 transition-opacity duration-[250ms] ${
          isOpen ? "visible opacity-100" : "invisible pointer-events-none opacity-0"
        }`}
        aria-hidden={!isOpen}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeSidebar();
        }}
      >
        <aside
          id={titleId}
          className={`absolute inset-y-0 left-0 flex w-[min(340px,88vw)] flex-col bg-white shadow-xl transition-transform duration-[250ms] ${
            isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${titleId}-heading`}
          inert={!isOpen}
        >
          <div className="flex min-h-[72px] items-center justify-between gap-4 border-b border-gray-200 px-5 py-4">
            <h2 id={`${titleId}-heading`} className="text-lg font-bold text-text">
              Browse Categories
            </h2>
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-full bg-gray-50 p-0 text-text hover:bg-gray-100"
              aria-label="Close categories"
              onClick={closeSidebar}
            >
              <X aria-hidden="true" size={18} strokeWidth={1.8} />
            </button>
          </div>

          <div className="overflow-y-auto p-3">
            <Link
              to="/shop"
              className="mb-2 block rounded bg-gray-50 p-3 font-bold text-brand"
              onClick={closeSidebar}
            >
              Shop All Books
            </Link>
            {categories.map((category) => (
              <Link
                key={category.slug}
                to={`/categories/${category.slug}`}
                className="block rounded px-3 py-2.5 text-[0.93rem] text-text transition-colors hover:bg-gray-50 hover:text-brand"
                onClick={closeSidebar}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </aside>
      </div>, document.body)}
    </>
  );
}

export default CategorySidebar;
