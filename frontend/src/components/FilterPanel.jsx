
import { SlidersHorizontal, RotateCcw, Star, BookOpen, Tag } from "lucide-react";

const emptyFilters = {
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

function getOption(option) {
  if (typeof option === "string" || typeof option === "number") {
    return { value: String(option), label: String(option) };
  }

  return {
    value: String(option.value ?? option.slug ?? option.id ?? ""),
    label: String(option.label ?? option.name ?? option.title ?? ""),
  };
}

function FilterPanel({
  filters = {},
  categories = [],
  languages = [],
  formats = [],
  onChange,
}) {
  const currentFilters = { ...emptyFilters, ...filters };

  const activeCount = Object.values(currentFilters).filter(
    (value) => value !== "" && value !== false && value != null
  ).length;

  function updateFilter(name, value) {
    onChange?.({ ...currentFilters, [name]: value });
  }

  function clearFilters() {
    onChange?.({ ...emptyFilters });
  }

  const inputClass =
    "min-h-10 w-full min-w-0 rounded-lg border border-[#e8ded0] bg-[#fffdfa] px-3 py-2 text-sm text-[#40372f] placeholder:text-[#aa9d8d] outline-none transition focus:border-[#a77b50] focus:ring-2 focus:ring-[#a77b50]/10";

  const labelClass =
    "mb-1.5 block text-[12px] font-semibold tracking-wide text-[#55483c]";

  function renderSelect(name, label, options, placeholder) {
    return (
      <label className="block min-w-0" key={name}>
        <span className={labelClass}>{label}</span>
        <select
          className={inputClass}
          value={currentFilters[name]}
          onChange={(event) => updateFilter(name, event.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((item) => {
            const option = getOption(item);
            return (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            );
          })}
        </select>
      </label>
    );
  }

  return (
    <section
      className="w-full overflow-hidden rounded-xl border border-[#e9dfd2] bg-white shadow-[0_3px_14px_rgba(75,55,35,0.045)]"
      aria-labelledby="bw-filter-title"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#eee5da] bg-[#faf7f1] px-4 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#eee4d6] text-[#79583c]">
            <SlidersHorizontal size={17} strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <h2
              id="bw-filter-title"
              className="text-sm font-bold tracking-wide text-[#40372f]"
            >
              Refine your search
            </h2>
            <p className="mt-0.5 text-[11px] text-[#958575]">
              Find your next favourite book
            </p>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-[#916b49] transition hover:bg-[#eee4d6] hover:text-[#68472d]"
          onClick={clearFilters}
        >
          <RotateCcw size={13} />
          Clear all
        </button>
      </div>

      <div className="space-y-5 p-4">
        {/* Category */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <BookOpen size={15} className="text-[#9a7959]" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8c7560]">
              Book details
            </h3>
          </div>

          <div className="grid gap-3">
            {renderSelect(
              "category",
              "Category",
              categories,
              "All categories"
            )}

            {renderSelect(
              "language",
              "Language",
              languages,
              "All languages"
            )}

            {renderSelect(
              "format",
              "Book format",
              formats,
              "All formats"
            )}

            <label className="block min-w-0">
              <span className={labelClass}>Publication year</span>
              <input
                className={inputClass}
                type="number"
                min="0"
                max="2100"
                inputMode="numeric"
                placeholder="e.g. 2024"
                value={currentFilters.year}
                onChange={(event) =>
                  updateFilter("year", event.target.value)
                }
              />
            </label>
          </div>
        </div>

        <div className="h-px bg-[#eee7de]" />

        {/* Price */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Tag size={15} className="text-[#9a7959]" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8c7560]">
              Price range
            </h3>
          </div>

          <p className="mb-2 text-xs text-[#9b8d7e]">
            Set your budget (PKR)
          </p>

          <div className="grid grid-cols-2 gap-2">
            <input
              className={inputClass}
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Minimum"
              aria-label="Minimum price in PKR"
              value={currentFilters.minPrice}
              onChange={(event) =>
                updateFilter("minPrice", event.target.value)
              }
            />

            <input
              className={inputClass}
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Maximum"
              aria-label="Maximum price in PKR"
              value={currentFilters.maxPrice}
              onChange={(event) =>
                updateFilter("maxPrice", event.target.value)
              }
            />
          </div>
        </div>

        <div className="h-px bg-[#eee7de]" />

        {/* Authors and publishers */}
        <div>
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8c7560]">
            Author & publisher
          </h3>

          <div className="grid gap-3">
            <label className="block min-w-0">
              <span className={labelClass}>Author</span>
              <input
                className={inputClass}
                type="text"
                placeholder="Enter author name"
                value={currentFilters.author}
                onChange={(event) =>
                  updateFilter("author", event.target.value)
                }
              />
            </label>

            <label className="block min-w-0">
              <span className={labelClass}>Publisher</span>
              <input
                className={inputClass}
                type="text"
                placeholder="Enter publisher"
                value={currentFilters.publisher}
                onChange={(event) =>
                  updateFilter("publisher", event.target.value)
                }
              />
            </label>
          </div>
        </div>

        <div className="h-px bg-[#eee7de]" />

        {/* Rating */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Star size={15} className="text-[#b18a53]" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8c7560]">
              Reader ratings
            </h3>
          </div>

          <label className="block min-w-0">
            <span className={labelClass}>Minimum rating</span>
            <select
              className={inputClass}
              value={currentFilters.minRating}
              onChange={(event) =>
                updateFilter("minRating", event.target.value)
              }
            >
              <option value="">Any rating</option>
              <option value="4">4 stars & up</option>
              <option value="3">3 stars & up</option>
              <option value="2">2 stars & up</option>
              <option value="1">1 star & up</option>
            </select>
          </label>
        </div>

        {/* Availability */}
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#eee5da] bg-[#faf7f1] px-3 py-3 transition hover:bg-[#f5eee4]">
          <input
            className="size-4 shrink-0 cursor-pointer accent-[#896644]"
            type="checkbox"
            checked={Boolean(currentFilters.inStockOnly)}
            onChange={(event) =>
              updateFilter("inStockOnly", event.target.checked)
            }
          />

          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#55483c]">
              In-stock books only
            </span>
            <span className="mt-0.5 block text-[11px] text-[#9b8d7e]">
              Show books currently available
            </span>
          </span>
        </label>

        {activeCount > 0 && (
          <p className="text-center text-[11px] text-[#9b8d7e]">
            {activeCount} active {activeCount === 1 ? "filter" : "filters"}
          </p>
        )}
      </div>
    </section>
  );
}

export default FilterPanel;
