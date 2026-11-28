import { ChevronLeft, ChevronRight } from "lucide-react";

function getPageNumbers(currentPage, totalPages, maxVisiblePages) {
  const pages = [];
  const visibleCount = Math.max(3, maxVisiblePages);
  const half = Math.floor(visibleCount / 2);

  let start = Math.max(1, currentPage - half);
  let end = Math.min(totalPages, start + visibleCount - 1);
  start = Math.max(1, end - visibleCount + 1);

  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push("start-ellipsis");
  }

  for (let page = start; page <= end; page += 1) pages.push(page);

  if (end < totalPages) {
    if (end < totalPages - 1) pages.push("end-ellipsis");
    pages.push(totalPages);
  }

  return pages;
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  maxVisiblePages = 5,
}) {
  const safeTotalPages = Math.max(0, Number(totalPages) || 0);
  const safeCurrentPage = Math.min(
    Math.max(1, Number(currentPage) || 1),
    Math.max(1, safeTotalPages)
  );

  if (safeTotalPages <= 1) return null;

  const pages = getPageNumbers(safeCurrentPage, safeTotalPages, maxVisiblePages);

  function goToPage(page) {
    if (page >= 1 && page <= safeTotalPages && page !== safeCurrentPage) {
      onPageChange?.(page);
    }
  }

  const buttonClass =
    "inline-flex h-[38px] min-w-[38px] items-center justify-center rounded border px-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45";

  return (
    <nav className="my-7 flex flex-wrap items-center justify-center gap-1.5" aria-label="Book results pages">
      <button
        type="button"
        className={`${buttonClass} border-gray-200 bg-white text-text hover:border-brand hover:text-brand`}
        aria-label="Previous page"
        disabled={safeCurrentPage === 1}
        onClick={() => goToPage(safeCurrentPage - 1)}
      >
        <ChevronLeft aria-hidden="true" size={17} />
      </button>

      {pages.map((page) =>
        typeof page === "number" ? (
          <button
            key={page}
            type="button"
            className={`${buttonClass} ${
              page === safeCurrentPage
                ? "border-brand bg-brand font-bold text-white"
                : "border-gray-200 bg-white text-text hover:border-brand hover:text-brand"
            }`}
            aria-label={`Page ${page}`}
            aria-current={page === safeCurrentPage ? "page" : undefined}
            onClick={() => goToPage(page)}
          >
            {page}
          </button>
        ) : (
          <span key={page} className="inline-flex h-[38px] min-w-6 items-center justify-center text-text-muted" aria-hidden="true">
            …
          </span>
        )
      )}

      <button
        type="button"
        className={`${buttonClass} border-gray-200 bg-white text-text hover:border-brand hover:text-brand`}
        aria-label="Next page"
        disabled={safeCurrentPage === safeTotalPages}
        onClick={() => goToPage(safeCurrentPage + 1)}
      >
        <ChevronRight aria-hidden="true" size={17} />
      </button>
    </nav>
  );
}

export default Pagination;

