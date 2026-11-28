
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

const MODERATION = ["pending", "approved", "rejected", "hidden"];

function dateLabel(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-PK");
}

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [applied, setApplied] = useState({
    search: "",
    status: "all",
  });

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadReviews = useCallback(
    async (requestedPage = 1) => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(requestedPage),
          limit: "15",
        });

        if (applied.search.trim()) {
          params.set("search", applied.search.trim());
        }

        if (applied.status !== "all") {
          params.set("status", applied.status);
        }

        const result = await api.get(
          "/admin/reviews?" + params.toString()
        );

        const payload = result?.data || result;

        setReviews(
          Array.isArray(payload?.reviews)
            ? payload.reviews
            : []
        );

        setPage(Number(payload?.pagination?.page || requestedPage));

        setTotalPages(
          Math.max(
            1,
            Number(payload?.pagination?.totalPages || 1)
          )
        );

        setTotal(Number(payload?.pagination?.total || 0));
      } catch (err) {
        setError(err.message || "Could not load reviews.");
        setReviews([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [applied]
  );

  useEffect(() => {
    loadReviews(1);
  }, [loadReviews]);

  function applyFilters(event) {
    event.preventDefault();

    setApplied({
      search,
      status,
    });
  }

  async function moderate(review, nextStatus) {
    setSavingId(review.id);
    setError("");
    setNotice("");

    try {
      const result = await api.patch(
        "/admin/reviews/" +
          encodeURIComponent(review.id) +
          "/moderation",
        { status: nextStatus }
      );

      const updatedReview =
        result?.review || result?.data?.review;

      if (!updatedReview) {
        throw new Error(
          "The server did not confirm the moderation update."
        );
      }

      setReviews((current) =>
        current.map((item) =>
          item.id === review.id
            ? { ...item, status: updatedReview.status }
            : item
        )
      );

      setNotice("Review marked " + nextStatus + ".");

    } catch (err) {
      setError(err.message || "Could not update review.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-screen-xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6">
        <p className="text-xs font-bold tracking-wide text-text-muted">
          CUSTOMER FEEDBACK
        </p>

        <h1 className="text-2xl font-bold">Reviews</h1>

        <p className="text-text-muted">
          Review customer feedback and manage what appears in the storefront.
        </p>
      </header>

      {notice && (
        <p
          className="mb-3 rounded-md bg-green-50 p-3 text-green-800"
          role="status"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          className="mb-3 rounded-md bg-red-50 p-3 text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <form
        className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={applyFilters}
      >
        <label className="grid flex-1 gap-1.5 text-sm font-semibold">
          Search reviews

          <input
            className="rounded-md border border-gray-300 bg-white p-2.5 font-normal focus:outline-2 focus:outline-focus"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Book, reviewer or review text"
          />
        </label>

        <label className="grid gap-1.5 text-sm font-semibold">
          Moderation status

          <select
            className="rounded-md border border-gray-300 bg-white p-2.5 font-normal focus:outline-2 focus:outline-focus"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All statuses</option>

            {MODERATION.map((item) => (
              <option key={item} value={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <button
          className="rounded-md bg-brand px-4 py-2.5 font-bold text-white hover:bg-brand/90"
          type="submit"
        >
          Apply filters
        </button>
      </form>

      <section
        className="overflow-x-auto rounded-xl border border-gray-200 bg-white"
        aria-label="Customer reviews"
      >
        <div className="p-3 text-sm text-text-muted">
          {loading
            ? "Loading reviews..."
            : `${total.toLocaleString("en-PK")} reviews · Page ${page} of ${totalPages}`}
        </div>

        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading reviews...
          </p>
        ) : reviews.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No reviews match these filters.
          </p>
        ) : (
          <div className="divide-y divide-gray-200">
            {reviews.map((review) => {
              const current = review.status || "pending";
              const isSaving = savingId === review.id;

              return (
                <article
                  className="grid gap-3 p-4 lg:grid-cols-[1fr_auto]"
                  key={review.id}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>
                        {review.book_title || "Book review"}
                      </strong>

                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs">
                        {current}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-text-muted">
                      {review.customer_name || "Customer"}
                      {" · "}
                      {dateLabel(review.created_at)}
                      {" · "}
                      {Number(review.rating || 0)}/5
                    </p>

                    <p className="mt-3 whitespace-pre-wrap text-sm">
                      {review.comment || "No review text."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-start gap-2">
                    {current !== "approved" && (
                      <button
                        className="rounded-md bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        type="button"
                        disabled={isSaving}
                        onClick={() => moderate(review, "approved")}
                      >
                        {isSaving ? "Saving..." : "Approve"}
                      </button>
                    )}

                    {current !== "rejected" && (
                      <button
                        className="rounded-md border border-gray-200 px-3 py-2 text-sm disabled:opacity-50"
                        type="button"
                        disabled={isSaving}
                        onClick={() => moderate(review, "rejected")}
                      >
                        Reject
                      </button>
                    )}

                    {current !== "hidden" && (
                      <button
                        className="rounded-md border border-gray-200 px-3 py-2 text-sm disabled:opacity-50"
                        type="button"
                        disabled={isSaving}
                        onClick={() => moderate(review, "hidden")}
                      >
                        Hide
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="flex justify-between p-3">
          <button
            className="rounded-md border border-gray-200 px-3 py-2 disabled:opacity-50"
            disabled={loading || page <= 1}
            onClick={() => loadReviews(page - 1)}
            type="button"
          >
            Previous
          </button>

          <button
            className="rounded-md border border-gray-200 px-3 py-2 disabled:opacity-50"
            disabled={loading || page >= totalPages}
            onClick={() => loadReviews(page + 1)}
            type="button"
          >
            Next
          </button>
        </div>
      </section>
    </main>
  );
}

export default Reviews;
