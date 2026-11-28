
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { api } from "../services/api";

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      setLoading(true);
      setError("");

      try {
        const data = await api.get("/reviews/my-reviews?page=1&limit=20", {
          signal: controller.signal,
        });

        const list =
          data.reviews || data.data?.reviews || data.data || [];

        setReviews(Array.isArray(list) ? list : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load your reviews.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReviews();
    return () => controller.abort();
  }, []);

  function formatDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleDateString("en-PK", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 min-[481px]:p-[22px]">
      <h2 className="mb-[18px] text-xl font-bold">My Reviews</h2>

      {loading ? (
        <p className="text-sm text-text-muted" role="status">
          Loading your reviews...
        </p>
      ) : error ? (
        <div className="grid gap-2 text-sm" role="alert">
          <p>{error}</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="grid gap-2 text-sm">
          <p>You haven't written a review yet.</p>
          <Link className="font-bold text-brand" to="/shop">
            Explore books
          </Link>
        </div>
      ) : (
        <div className="grid gap-3.5">
          {reviews.map((review) => {
            const book = review.book || {};
            const bookTitle =
              review.bookTitle ||
              review.book_title ||
              book.title ||
              "Book";

            const rating = Math.min(
              5,
              Math.max(0, Number(review.rating) || 0)
            );

            const created = review.createdAt || review.created_at;

            const status =
              review.status ||
              review.moderationStatus ||
              review.moderation_status ||
              "published";

            const bookSlug =
              review.bookSlug ||
              review.book_slug ||
              book.slug;

            return (
              <article
                key={review.id}
                className="rounded border border-gray-200 p-4"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-extrabold">{bookTitle}</p>
                    <p className="mt-1 text-xs text-text-muted">
                      Submitted {formatDate(created)}
                    </p>
                  </div>

                  <span
                    className="inline-flex gap-0.5 text-amber-700"
                    aria-label={rating + " out of 5 stars"}
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star
                        key={index}
                        aria-hidden="true"
                        size={15}
                        strokeWidth={1.5}
                        fill={index < rating ? "currentColor" : "none"}
                      />
                    ))}
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words leading-7">
                  {review.comment || review.body || review.text || ""}
                </p>

                <span className="mt-3 inline-block rounded-full bg-brand-light px-2 py-1 text-xs font-bold capitalize text-brand">
                  {String(status).replaceAll("_", " ")}
                </span>

                {bookSlug && (
                  <p className="mt-3">
                    <Link
                      className="text-sm font-bold text-brand"
                      to={"/books/" + encodeURIComponent(bookSlug)}
                    >
                      View book
                    </Link>
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Reviews;
