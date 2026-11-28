
import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../services/api";

const EMPTY = {
  name: "",
  slug: "",
  description: "",
  parentCategoryId: "",
};

function Categories() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.get("/admin/categories");

      const list =
        result?.categories ||
        result?.data?.categories ||
        [];

      if (!Array.isArray(list)) {
        throw new Error("Invalid categories response.");
      }

      setItems(list);
    } catch (err) {
      setError(err.message || "Could not load categories.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError("");
    setNotice("");
    setOpen(true);
  }

  function startEdit(category) {
    setEditing(category);

    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      parentCategoryId:
        category.parentCategoryId ||
        category.parent_category_id ||
        category.parent_id ||
        "",
    });

    setError("");
    setNotice("");
    setOpen(true);
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function closeForm() {
    if (saving) return;

    setOpen(false);
    setEditing(null);
    setForm(EMPTY);
    setError("");
  }

  async function saveCategory(event) {
    event.preventDefault();

    const name = form.name.trim();
    const slug = form.slug.trim();
    const description = form.description.trim();

    if (name.length < 2 || name.length > 120) {
      setError("Category name must contain 2–120 characters.");
      return;
    }

    if (slug.length > 140) {
      setError("Slug cannot exceed 140 characters.");
      return;
    }

    if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError(
        "Use lowercase letters, numbers and single hyphens in the slug."
      );
      return;
    }

    if (description.length > 2000) {
      setError("Description cannot exceed 2000 characters.");
      return;
    }

    if (form.parentCategoryId === editing?.id) {
      setError("A category cannot be its own parent.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        name,
        slug: slug || undefined,
        description: description || null,
        parentCategoryId: form.parentCategoryId || null,
      };

      const isEdit = Boolean(editing);

      const result = isEdit
        ? await api.patch(
            "/admin/categories/" + encodeURIComponent(editing.id),
            payload
          )
        : await api.post("/admin/categories", payload);

      if (!result?.category) {
        throw new Error(
          "The server did not confirm that the category was saved."
        );
      }

      setOpen(false);
      setEditing(null);
      setForm(EMPTY);

      setNotice(
        isEdit
          ? "Category updated successfully."
          : "Category created successfully."
      );

      await loadCategories();
    } catch (err) {
      setError(err.message || "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category) {
    const status =
      category.status === "inactive" ? "active" : "inactive";

    const confirmed = window.confirm(
      (status === "inactive" ? "Deactivate " : "Reactivate ") +
        category.name +
        "?"
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const result = await api.patch(
        "/admin/categories/" +
          encodeURIComponent(category.id) +
          "/status",
        { status }
      );

      if (!result?.category) {
        throw new Error("The server did not confirm the status update.");
      }

      setNotice(
        status === "inactive"
          ? "Category deactivated."
          : "Category reactivated."
      );

      await loadCategories();
    } catch (err) {
      setError(err.message || "Could not update category status.");
    }
  }

  const parentOptions = items.filter((item) => {
    const parentId =
      item.parentCategoryId ||
      item.parent_category_id ||
      item.parent_id;

    return item.id !== editing?.id && !parentId;
  });

  const inputClass =
    "w-full rounded-md border border-gray-300 bg-white p-2.5 font-normal focus:border-brand focus:outline-2 focus:outline-brand/15";

  const labelClass =
    "mb-4 grid gap-1.5 text-sm font-bold";

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6 flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-text-muted">CATALOGUE STRUCTURE</p>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-text-muted">
            Organize books into categories and subcategories.
          </p>
        </div>

        <button
          className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 font-bold text-white hover:bg-brand/90"
          type="button"
          onClick={startCreate}
        >
          <Plus aria-hidden="true" size={17} />
          Add category
        </button>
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
          className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <section
        className="overflow-x-auto rounded-xl border border-gray-200 bg-white"
        aria-label="Categories"
      >
        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading categories...
          </p>
        ) : items.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No categories yet. Add your first category.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="bg-gray-50 text-text-muted">
              <tr>
                {["Name", "Slug", "Parent", "Status", "Actions"].map(
                  (label) => (
                    <th
                      className="border-b border-gray-200 p-3 text-sm font-semibold"
                      key={label}
                    >
                      {label}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {items.map((item) => {
                const parentId =
                  item.parentCategoryId ||
                  item.parent_category_id ||
                  item.parent_id;

                const parent = items.find(
                  (candidate) => candidate.id === parentId
                );

                return (
                  <tr key={item.id}>
                    <td className="border-b border-gray-200 p-3 text-sm">
                      <strong>{item.name}</strong>
                    </td>

                    <td className="border-b border-gray-200 p-3 text-sm">
                      {item.slug}
                    </td>

                    <td className="border-b border-gray-200 p-3 text-sm">
                      {parent?.name || "—"}
                    </td>

                    <td className="border-b border-gray-200 p-3 text-sm">
                      {item.status || "active"}
                    </td>

                    <td className="border-b border-gray-200 p-3 text-sm">
                      <div className="flex gap-2">
                        <button
                          className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50"
                          type="button"
                          onClick={() => startEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50"
                          type="button"
                          onClick={() => toggleStatus(item)}
                        >
                          {item.status === "inactive"
                            ? "Reactivate"
                            : "Deactivate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {open && (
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
            className="w-full max-w-lg rounded-xl bg-white p-5 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-form-title"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2
                className="text-xl font-bold"
                id="category-form-title"
              >
                {editing ? "Edit category" : "Add category"}
              </h2>

              <button
                className="rounded-md px-2 py-1 text-sm text-text-muted hover:bg-gray-100"
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveCategory}>
              <label className={labelClass} htmlFor="category-name">
                Name *
                <input
                  className={inputClass}
                  id="category-name"
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  required
                  minLength={2}
                  maxLength={120}
                />
              </label>

              <label className={labelClass} htmlFor="category-slug">
                URL slug
                <input
                  className={inputClass}
                  id="category-slug"
                  name="slug"
                  value={form.slug}
                  onChange={updateField}
                  maxLength={140}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  title="Use lowercase letters, numbers and hyphens."
                  placeholder="Automatically generated from category name"
                />
                <span className="font-normal text-xs text-text-muted">
                  Leave blank to generate the slug automatically.
                </span>
              </label>

              <label className={labelClass} htmlFor="category-parent">
                Parent category
                <select
                  className={inputClass}
                  id="category-parent"
                  name="parentCategoryId"
                  value={form.parentCategoryId}
                  onChange={updateField}
                >
                  <option value="">
                    No parent (main category)
                  </option>

                  {parentOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <label
                className={labelClass}
                htmlFor="category-description"
              >
                Description
                <textarea
                  className={`${inputClass} min-h-24`}
                  id="category-description"
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  maxLength={2000}
                />
              </label>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  className="rounded-md border border-gray-200 bg-white px-3 py-2 disabled:opacity-60"
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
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
                      : "Create category"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Categories;
