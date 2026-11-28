
import { useCallback, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { api } from "../services/api";

const EMPTY = {
  title: "",
  isbn: "",
  authorNames: "",
  publisher: "",
  categoryId: "",
  description: "",
  price: "",
  stock: "0",
  language: "English",
  format: "Paperback",
  publicationDate: "",
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const STATUSES = ["all", "active", "inactive"];

function money(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getErrorMessage(err) {
  const fieldErrors = err?.data?.errors;

  if (fieldErrors && typeof fieldErrors === "object") {
    const firstError = Object.values(fieldErrors)
      .flat()
      .find(Boolean);

    if (firstError) return firstError;
  }

  return err?.message || "Something went wrong. Please try again.";
}

function getBookAuthors(book) {
  return (
    book.authorNames ||
    book.author_names ||
    book.author ||
    ""
  );
}

function getBookStock(book) {
  return Number(
    book.stock ??
    book.stock_quantity ??
    book.quantity ??
    0
  );
}

function getBookCategory(book) {
  return (
    book.categoryId ||
    book.category_id ||
    book.categories?.[0]?.id ||
    ""
  );
}

function Books() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: "",
    status: "all",
  });

  const [applied, setApplied] = useState({
    search: "",
    status: "all",
  });

  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [image, setImage] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBooks = useCallback(async (requestedPage = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(requestedPage),
        limit: "10",
      });

      if (applied.search.trim()) {
        params.set("search", applied.search.trim());
      }

      if (applied.status !== "all") {
        params.set("status", applied.status);
      }

      const result = await api.get(
        "/admin/books?" + params.toString()
      );

      const payload = result?.data || result;

      setBooks(
        Array.isArray(payload?.books) ? payload.books : []
      );

      setPage(
        Number(payload?.pagination?.page || requestedPage)
      );

      setTotalPages(
        Math.max(
          1,
          Number(payload?.pagination?.totalPages || 1)
        )
      );

      setTotal(
        Number(payload?.pagination?.total ?? payload?.total ?? 0)
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setBooks([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    loadBooks(1);
  }, [loadBooks]);

  const loadCategories = useCallback(async () => {
    setCategoriesError("");

    try {
      const result = await api.get("/categories");

      const payload = result?.data || result;
      const list = Array.isArray(payload)
        ? payload
        : payload?.categories || [];

      if (!Array.isArray(list)) {
        throw new Error("Invalid categories response.");
      }

      setCategories(list);
    } catch (err) {
      setCategories([]);
      setCategoriesError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function startCreate() {
    setEditing(null);
    setForm({ ...EMPTY });
    setImage(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function startEdit(book) {
    setEditing(book);

    setForm({
      title: book.title || "",
      isbn: book.isbn || "",
      authorNames: getBookAuthors(book),
      publisher: book.publisher || "",
      categoryId: getBookCategory(book),
      description: book.description || "",
      price: String(book.price ?? ""),
      stock: String(getBookStock(book)),
      language: book.language || "English",
      format: book.format || "Paperback",
      publicationDate: String(
        book.publicationDate ||
        book.publication_date ||
        ""
      ).slice(0, 10),
    });

    setImage(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0] || null;

    if (!file) {
      setImage(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Cover image must be JPEG, PNG, WebP or AVIF.");
      event.target.value = "";
      setImage(null);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Cover image must be 5 MB or smaller.");
      event.target.value = "";
      setImage(null);
      return;
    }

    setError("");
    setImage(file);
  }

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditing(null);
    setForm({ ...EMPTY });
    setImage(null);
    setError("");
  }

  function validateForm() {
    if (!form.title.trim()) {
      return "Book title is required.";
    }

    const price = Number(form.price);
    const stock = Number(form.stock);

    if (
      form.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return "Enter a valid non-negative book price.";
    }

    if (
      form.stock.trim() === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return "Stock must be a non-negative whole number.";
    }

    if (form.isbn.length > 20) {
      return "ISBN cannot exceed 20 characters.";
    }

    if (form.authorNames.length > 1000) {
      return "Author names cannot exceed 1000 characters.";
    }

    if (form.publisher.length > 180) {
      return "Publisher name cannot exceed 180 characters.";
    }

    if (form.description.length > 12000) {
      return "Description cannot exceed 12000 characters.";
    }

    if (form.language.length > 80 || form.format.length > 80) {
      return "Language and format cannot exceed 80 characters.";
    }

    return "";
  }

  function createPayload() {
    const price = Number(form.price);
    const stock = Number(form.stock);

    const data = {
      title: form.title.trim(),
      isbn: form.isbn.trim(),
      authorNames: form.authorNames.trim(),
      publisher: form.publisher.trim(),
      categoryId: form.categoryId || "",
      description: form.description.trim(),
      price,
      stock,
      language: form.language.trim() || "English",
      format: form.format.trim() || "Paperback",
      publicationDate: form.publicationDate || "",
    };

    // JSON works when no image is being uploaded.
    if (!image) return data;

    // Use multipart form data only when an image is attached.
    const body = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      body.append(key, String(value));
    });

    body.append("coverImage", image);

    return body;
  }

  async function saveBook(event) {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const isEdit = Boolean(editing);
      const payload = createPayload();

      const result = isEdit
        ? await api.patch(
            "/admin/books/" + encodeURIComponent(editing.id),
            payload
          )
        : await api.post("/admin/books", payload);

      const savedBook = result?.book || result?.data?.book;

      if (!savedBook?.id) {
        throw new Error(
          "The server did not confirm that the book was saved."
        );
      }

      setFormOpen(false);
      setEditing(null);
      setForm({ ...EMPTY });
      setImage(null);

      setNotice(
        isEdit
          ? "Book updated successfully."
          : "Book added successfully."
      );

      await loadBooks(1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(book) {
    const status =
      book.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      (status === "inactive" ? "Deactivate " : "Reactivate ") +
      book.title +
      "?"
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await api.patch(
        "/admin/books/" +
          encodeURIComponent(book.id) +
          "/status",
        { status }
      );

      setNotice(
        status === "inactive"
          ? "Book deactivated."
          : "Book reactivated."
      );

      await loadBooks(page);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function applyFilters(event) {
    event.preventDefault();

    setApplied({
      search: filters.search.trim(),
      status: filters.status,
    });
  }

  const inputClass =
    "w-full rounded-md border border-gray-200 bg-white px-2.5 py-2 text-sm focus:border-brand focus:outline-2 focus:outline-brand/15";

  const labelClass =
    "grid min-w-0 flex-1 gap-1.5 text-sm font-semibold";

  const cellClass =
    "border-b border-gray-200 px-3 py-2.5 text-sm";

  const dialogField =
    "grid min-w-0 gap-1.5 text-sm font-semibold";

  return (
    <main className="mx-auto max-w-[1400px] p-4 min-[701px]:p-[30px]">
      <header className="mb-[22px] flex flex-col justify-between gap-3.5 min-[701px]:flex-row min-[701px]:items-center">
        <div>
          <p className="text-sm text-text-muted">
            CATALOGUE MANAGEMENT
          </p>
          <h1 className="text-2xl font-bold">Books</h1>
          <p className="text-sm text-text-muted">
            Add, update and manage the bookstore catalogue.
          </p>
        </div>

        <button
          className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 font-bold text-white"
          type="button"
          onClick={startCreate}
        >
          <Plus aria-hidden="true" size={17} />
          Add a book
        </button>
      </header>

      {notice && (
        <p
          className="mb-3 rounded-md bg-green-50 p-3 text-sm text-green-800"
          role="status"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <form
        className="mb-4 flex flex-col items-stretch gap-3 rounded-xl border border-gray-200 p-4 min-[701px]:flex-row min-[701px]:items-end"
        onSubmit={applyFilters}
      >
        <label className={labelClass} htmlFor="book-search">
          Search title, author or ISBN
          <input
            className={inputClass}
            id="book-search"
            type="search"
            value={filters.search}
            onChange={(event) =>
              setFilters((old) => ({
                ...old,
                search: event.target.value,
              }))
            }
          />
        </label>

        <label className={labelClass} htmlFor="book-status">
          Status
          <select
            className={inputClass}
            id="book-status"
            value={filters.status}
            onChange={(event) =>
              setFilters((old) => ({
                ...old,
                status: event.target.value,
              }))
            }
          >
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item === "all"
                  ? "All"
                  : item.charAt(0).toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <button
          className="rounded-md bg-brand px-4 py-2.5 font-bold text-white"
          type="submit"
        >
          Apply filters
        </button>
      </form>

      <section
        className="overflow-hidden rounded-xl border border-gray-200 bg-white"
        aria-label="Book catalogue"
      >
        <div className="flex justify-between gap-3 p-3 text-sm">
          <span>{total.toLocaleString("en-PK")} books</span>
          <span>
            {loading ? "Loading..." : `Page ${page} of ${totalPages}`}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading books...
          </p>
        ) : books.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No books found. Change the filters or add a book.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse whitespace-nowrap text-left">
              <thead className="bg-gray-50 text-text-muted">
                <tr>
                  {[
                    "Book",
                    "ISBN",
                    "Price",
                    "Stock",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      className="border-b border-gray-200 px-3 py-2.5 text-xs"
                      key={heading}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {books.map((book) => (
                  <tr key={book.id}>
                    <td className={cellClass}>
                      <div className="flex min-w-[200px] items-center gap-2.5">
                        <img
                          className="h-[52px] w-[38px] bg-gray-50 object-cover"
                          src={
                            book.coverUrl ||
                            book.cover_url ||
                            "/favicon.svg"
                          }
                          alt=""
                          loading="lazy"
                        />

                        <span>
                          {book.title}
                          <small className="block text-xs text-text-muted">
                            {getBookAuthors(book) || "Author not listed"}
                          </small>
                        </span>
                      </div>
                    </td>

                    <td className={cellClass}>
                      {book.isbn || "—"}
                    </td>

                    <td className={cellClass}>
                      {money(book.price)}
                    </td>

                    <td className={cellClass}>
                      {getBookStock(book)}
                    </td>

                    <td className={cellClass}>
                      {book.status || "active"}
                    </td>

                    <td className={cellClass}>
                      <div className="flex gap-1.5">
                        <button
                          className="rounded border border-gray-200 px-2 py-1.5 text-xs"
                          type="button"
                          onClick={() => startEdit(book)}
                        >
                          Edit
                        </button>

                        <button
                          className="rounded border border-gray-200 px-2 py-1.5 text-xs"
                          type="button"
                          onClick={() => toggleStatus(book)}
                        >
                          {book.status === "inactive"
                            ? "Reactivate"
                            : "Deactivate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-between gap-3 p-3 text-sm">
          <span>
            Page {page} of {totalPages}
          </span>

          <div className="flex gap-1.5">
            <button
              className="rounded border border-gray-200 px-2.5 py-1.5 disabled:opacity-50"
              type="button"
              disabled={loading || page <= 1}
              onClick={() => loadBooks(page - 1)}
            >
              Previous
            </button>

            <button
              className="rounded border border-gray-200 px-2.5 py-1.5 disabled:opacity-50"
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => loadBooks(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {formOpen && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              closeForm();
            }
          }}
        >
          <section
            className="max-h-[92vh] w-full max-w-[700px] overflow-auto rounded-xl bg-white p-4 min-[701px]:p-[22px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="book-form-title"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2
                className="text-xl font-bold"
                id="book-form-title"
              >
                {editing ? "Edit book" : "Add a book"}
              </h2>

              <button
                className="inline-flex size-9 items-center justify-center p-0"
                type="button"
                onClick={closeForm}
                aria-label="Close"
                disabled={saving}
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>

            {categoriesError && (
              <p
                className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-800"
                role="alert"
              >
                {categoriesError} You can still save a book without a category.
              </p>
            )}

            <form onSubmit={saveBook}>
              <div className="grid grid-cols-1 gap-3 min-[701px]:grid-cols-2">
                <label
                  className={`${dialogField} min-[701px]:col-span-2`}
                  htmlFor="book-title"
                >
                  Title *
                  <input
                    className={inputClass}
                    id="book-title"
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    required
                    maxLength={250}
                  />
                </label>

                <label className={dialogField} htmlFor="book-isbn">
                  ISBN
                  <input
                    className={inputClass}
                    id="book-isbn"
                    name="isbn"
                    value={form.isbn}
                    onChange={updateField}
                    maxLength={20}
                  />
                </label>

                <label className={dialogField} htmlFor="book-authors">
                  Author(s)
                  <input
                    className={inputClass}
                    id="book-authors"
                    name="authorNames"
                    value={form.authorNames}
                    onChange={updateField}
                    placeholder="Comma-separated names"
                    maxLength={1000}
                  />
                </label>

                <label className={dialogField} htmlFor="book-publisher">
                  Publisher
                  <input
                    className={inputClass}
                    id="book-publisher"
                    name="publisher"
                    value={form.publisher}
                    onChange={updateField}
                    maxLength={180}
                  />
                </label>

                <label className={dialogField} htmlFor="book-category">
                  Category
                  <select
                    className={inputClass}
                    id="book-category"
                    name="categoryId"
                    value={form.categoryId}
                    onChange={updateField}
                  >
                    <option value="">Choose category</option>

                    {categories.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={dialogField} htmlFor="book-price">
                  Price (PKR) *
                  <input
                    className={inputClass}
                    id="book-price"
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className={dialogField} htmlFor="book-stock">
                  Stock *
                  <input
                    className={inputClass}
                    id="book-stock"
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className={dialogField} htmlFor="book-language">
                  Language
                  <input
                    className={inputClass}
                    id="book-language"
                    name="language"
                    value={form.language}
                    onChange={updateField}
                    maxLength={80}
                  />
                </label>

                <label className={dialogField} htmlFor="book-format">
                  Format
                  <select
                    className={inputClass}
                    id="book-format"
                    name="format"
                    value={form.format}
                    onChange={updateField}
                  >
                    <option>Paperback</option>
                    <option>Hardcover</option>
                    <option>Ebook</option>
                    <option>Audiobook</option>
                  </select>
                </label>

                <label className={dialogField} htmlFor="book-date">
                  Publication date
                  <input
                    className={inputClass}
                    id="book-date"
                    name="publicationDate"
                    type="date"
                    value={form.publicationDate}
                    onChange={updateField}
                  />
                </label>

                <label className={dialogField} htmlFor="book-cover">
                  Cover image
                  <input
                    className={inputClass}
                    id="book-cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleImageChange}
                  />

                  <span className="font-normal text-xs text-text-muted">
                    JPEG, PNG, WebP or AVIF. Maximum 5 MB.
                  </span>

                  {image && (
                    <span className="font-normal text-xs text-text-muted">
                      Selected: {image.name}
                    </span>
                  )}
                </label>

                <label
                  className={`${dialogField} min-[701px]:col-span-2`}
                  htmlFor="book-description"
                >
                  Description
                  <textarea
                    className="min-h-[85px] w-full rounded-md border border-gray-200 px-2.5 py-2 text-sm"
                    id="book-description"
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    maxLength={12000}
                  />
                </label>
              </div>

              <div className="mt-[18px] flex justify-end gap-3">
                <button
                  className="rounded-md border border-gray-200 px-3 py-2 text-sm disabled:opacity-50"
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save changes"
                      : "Add book"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Books;
