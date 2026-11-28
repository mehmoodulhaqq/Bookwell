import { useId, useState } from "react";
import { Search, X } from "lucide-react";

function SearchBar({
  onSearch,
  initialValue = "",
  placeholder = "Search books, authors, or ISBN...",
  ariaLabel = "Search books",
}) {
  const [draft, setDraft] = useState({ source: initialValue, value: initialValue });
  const query = draft.source === initialValue ? draft.value : initialValue;
  const inputId = useId();

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (trimmedQuery) onSearch?.(trimmedQuery);
  }

  function handleClear() {
    setDraft({ source: initialValue, value: "" });
    onSearch?.("");
  }

  return (
    <form className="flex w-full min-w-0 items-center gap-2" role="search" onSubmit={handleSubmit}>
      <div className="flex min-h-[46px] min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
        <label className="shrink-0 text-text-muted" htmlFor={inputId} aria-hidden="true"><Search size={18} strokeWidth={1.8} /></label>
        <input
          id={inputId}
          className="w-full min-w-0 bg-transparent py-2.5 text-sm text-text outline-none placeholder:text-text-muted focus-visible:outline-none"
          type="search"
          value={query}
          onChange={(event) => setDraft({ source: initialValue, value: event.target.value })}
          placeholder={placeholder}
          aria-label={ariaLabel}
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full p-0 text-text-muted hover:bg-gray-50 hover:text-text"
            aria-label="Clear search"
            onClick={handleClear}
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        )}
      </div>
      <button
        type="submit"
        className="min-h-[46px] shrink-0 rounded-lg bg-brand px-3.5 text-sm font-bold text-white transition-colors hover:bg-brand/90 min-[421px]:px-[18px]"
      >
        Search
      </button>
    </form>
  );
}

export default SearchBar;
