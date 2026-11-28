export function formatCurrency(value, currency = "PKR", locale = "en-PK") {
  const amount = Number(value);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  });
}

export function getBookId(book) {
  return book?.bookId ?? book?.book_id ?? book?.id ?? null;
}

export function getBookAuthors(book) {
  const authors = book?.authors || book?.authorNames || book?.author_names || book?.author;
  if (Array.isArray(authors)) {
    return authors
      .map((author) => typeof author === "string" ? author : author?.name)
      .filter(Boolean)
      .join(", ") || "Unknown author";
  }
  return typeof authors === "string" && authors.trim() ? authors : "Unknown author";
}

export function getBookCover(book) {
  return book?.coverUrl || book?.cover_url || book?.imageUrl || book?.image_url ||
    book?.coverImage || book?.cover_image || book?.image?.url || "";
}

export function getCollection(payload, key) {
  const candidates = [
    payload?.[key],
    payload?.data?.[key],
    payload?.data,
  ];
  return candidates.find(Array.isArray) || [];
}

export function getPagination(payload, defaults = {}) {
  const source = payload?.pagination || payload?.data?.pagination || {};
  return {
    page: Number(source.page ?? defaults.page ?? 1),
    limit: Number(source.limit ?? defaults.limit ?? 10),
    total: Number(source.total ?? payload?.total ?? payload?.data?.total ?? 0),
    totalPages: Math.max(1, Number(source.totalPages ?? payload?.totalPages ?? payload?.data?.totalPages ?? 1)),
  };
}