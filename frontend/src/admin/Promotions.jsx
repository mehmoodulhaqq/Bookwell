
import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../services/api";

const EMPTY = {
  code: "",
  description: "",
  discountType: "percentage",
  discountValue: "",
  minimumOrder: "",
  maximumDiscount: "",
  startsAt: "",
  endsAt: "",
  usageLimit: "",
};

function money(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function dateInput(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

function dateLabel(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleString("en-PK");
}

function Promotions() {
  const [promotions, setPromotions] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPromotions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.get("/admin/promotions");
      const payload = result?.data || result;

      setPromotions(
        Array.isArray(payload?.promotions)
          ? payload.promotions
          : []
      );
    } catch (err) {
      setError(err.message || "Could not load promotions.");
      setPromotions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPromotions();
  }, [loadPromotions]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError("");
    setNotice("");
    setOpen(true);
  }

  function startEdit(item) {
    setEditing(item);

    setForm({
      code: item.code || "",
      description: item.description || "",
      discountType: item.discountType || "percentage",
      discountValue: String(item.discountValue ?? ""),
      minimumOrder: String(item.minimumOrder ?? ""),
      maximumDiscount: String(item.maximumDiscount ?? ""),
      startsAt: dateInput(item.startsAt),
      endsAt: dateInput(item.endsAt),
      usageLimit: String(item.usageLimit ?? ""),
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

  async function savePromotion(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minimumOrder:
          form.minimumOrder === ""
            ? 0
            : Number(form.minimumOrder),
        maximumDiscount:
          form.maximumDiscount === ""
            ? null
            : Number(form.maximumDiscount),
        usageLimit:
          form.usageLimit === ""
            ? null
            : Number(form.usageLimit),
        startsAt: form.startsAt
          ? new Date(form.startsAt).toISOString()
          : null,
        endsAt: form.endsAt
          ? new Date(form.endsAt).toISOString()
          : null,
      };

      // Basic validation
      if (payload.code.length < 3 || payload.code.length > 40) {
        throw new Error("Promotion code must be 3–40 characters.");
      }

      if (
        !Number.isFinite(payload.discountValue) ||
        payload.discountValue <= 0
      ) {
        throw new Error("Enter a discount greater than zero.");
      }

      if (
        payload.discountType === "percentage" &&
        payload.discountValue > 100
      ) {
        throw new Error("Percentage discounts cannot exceed 100.");
      }

      if (
        !["percentage", "fixed"].includes(payload.discountType)
      ) {
        throw new Error("Choose a valid discount type.");
      }

      if (
        !Number.isFinite(payload.minimumOrder) ||
        payload.minimumOrder < 0
      ) {
        throw new Error("Minimum order cannot be negative.");
      }

      if (
        payload.maximumDiscount !== null &&
        (
          !Number.isFinite(payload.maximumDiscount) ||
          payload.maximumDiscount < 0
        )
      ) {
        throw new Error("Maximum discount cannot be negative.");
      }

      if (
        payload.usageLimit !== null &&
        (
          !Number.isInteger(payload.usageLimit) ||
          payload.usageLimit < 1
        )
      ) {
        throw new Error("Usage limit must be a positive whole number.");
      }

      if (
        payload.startsAt &&
        payload.endsAt &&
        new Date(payload.endsAt) <= new Date(payload.startsAt)
      ) {
        throw new Error("End date must be later than start date.");
      }

      const isEdit = Boolean(editing);

      const result = isEdit
        ? await api.patch(
            "/admin/promotions/" + encodeURIComponent(editing.id),
            payload
          )
        : await api.post("/admin/promotions", payload);

      const savedPromotion =
        result?.promotion || result?.data?.promotion;

      if (!savedPromotion) {
        throw new Error("The server did not confirm the saved promotion.");
      }

      setOpen(false);
      setEditing(null);
      setForm(EMPTY);

      setNotice(
        isEdit
          ? "Promotion updated successfully."
          : "Promotion created successfully."
      );

      await loadPromotions();
    } catch (err) {
      setError(err.message || "Could not save promotion.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    const status =
      item.status === "inactive" ? "active" : "inactive";

    const action =
      status === "active" ? "Activate " : "Deactivate ";

    if (!window.confirm(action + item.code + "?")) return;

    setError("");
    setNotice("");

    try {
      const result = await api.patch(
        "/admin/promotions/" +
          encodeURIComponent(item.id) +
          "/status",
        { status }
      );

      const updatedPromotion =
        result?.promotion || result?.data?.promotion;

      if (!updatedPromotion) {
        throw new Error("The server did not confirm the status change.");
      }

      setPromotions((current) =>
        current.map((promotion) =>
          promotion.id === item.id
            ? updatedPromotion
            : promotion
        )
      );

      setNotice("Promotion " + status + " successfully.");
    } catch (err) {
      setError(
        err.message || "Could not update promotion status."
      );
    }
  }

  const field =
    "w-full rounded-md border border-gray-300 bg-white p-2.5 focus:outline-2 focus:outline-focus";

  return (
    <main className="mx-auto max-w-screen-xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-bold tracking-wide text-text-muted">
            CAMPAIGN MANAGEMENT
          </p>

          <h1 className="text-2xl font-bold">Promotions</h1>

          <p className="text-text-muted">
            Manage discount codes and promotional offers.
          </p>
        </div>

        <button
          className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 font-bold text-white hover:bg-brand/90"
          type="button"
          onClick={startCreate}
        >
          <Plus aria-hidden="true" size={17} />
          Add promotion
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

      {error && !open && (
        <p
          className="mb-3 rounded-md bg-red-50 p-3 text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <section
        className="overflow-x-auto rounded-xl border border-gray-200 bg-white"
        aria-label="Promotions"
      >
        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading promotions...
          </p>
        ) : promotions.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No promotions yet. Add your first code.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="bg-gray-50 text-sm text-text-muted">
              <tr>
                {[
                  "Code",
                  "Discount",
                  "Validity",
                  "Uses",
                  "Status",
                  "Actions",
                ].map((label) => (
                  <th
                    className="border-b border-gray-200 p-3 font-semibold"
                    key={label}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {promotions.map((item) => (
                <tr key={item.id}>
                  <td className="border-b border-gray-200 p-3">
                    <strong>{item.code}</strong>

                    <small className="block text-text-muted">
                      {item.description || "—"}
                    </small>
                  </td>

                  <td className="border-b border-gray-200 p-3">
                    {item.discountType === "percentage"
                      ? `${item.discountValue}%`
                      : money(item.discountValue)}
                  </td>

                  <td className="border-b border-gray-200 p-3 text-sm">
                    {dateLabel(item.startsAt) || "Any"}
                    {" – "}
                    {dateLabel(item.endsAt) || "No end"}
                  </td>

                  <td className="border-b border-gray-200 p-3">
                    {Number(item.usageCount || 0)}
                    {" / "}
                    {item.usageLimit ?? "∞"}
                  </td>

                  <td className="border-b border-gray-200 p-3">
                    <span
                      className={
                        item.status === "active"
                          ? "text-green-700"
                          : "text-red-700"
                      }
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="border-b border-gray-200 p-3">
                    <div className="flex gap-2">
                      <button
                        className="rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
                        type="button"
                        onClick={() => startEdit(item)}
                      >
                        Edit
                      </button>

                      <button
                        className="rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
                        type="button"
                        onClick={() => toggleStatus(item)}
                      >
                        {item.status === "inactive"
                          ? "Activate"
                          : "Deactivate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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
            className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-5 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promotion-form-title"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2
                id="promotion-form-title"
                className="text-xl font-bold"
              >
                {editing ? "Edit promotion" : "Add promotion"}
              </h2>

              <button
                type="button"
                className="rounded-md px-3 py-2 text-text-muted hover:bg-gray-100"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {error && (
              <p
                className="mb-4 rounded-md bg-red-50 p-3 text-red-800"
                role="alert"
              >
                {error}
              </p>
            )}

            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={savePromotion}
            >
              <label className="grid gap-1.5 text-sm font-semibold">
                Code

                <input
                  className={field}
                  name="code"
                  value={form.code}
                  onChange={updateField}
                  required
                  minLength={3}
                  maxLength={40}
                  placeholder="e.g. WELCOME10"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Discount type

                <select
                  className={field}
                  name="discountType"
                  value={form.discountType}
                  onChange={updateField}
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed PKR amount</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Discount value

                <input
                  className={field}
                  type="number"
                  min="0.01"
                  step="0.01"
                  name="discountValue"
                  value={form.discountValue}
                  onChange={updateField}
                  required
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Minimum order (PKR)

                <input
                  className={field}
                  type="number"
                  min="0"
                  step="0.01"
                  name="minimumOrder"
                  value={form.minimumOrder}
                  onChange={updateField}
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Maximum discount (PKR)

                <input
                  className={field}
                  type="number"
                  min="0"
                  step="0.01"
                  name="maximumDiscount"
                  value={form.maximumDiscount}
                  onChange={updateField}
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Total uses allowed

                <input
                  className={field}
                  type="number"
                  min="1"
                  step="1"
                  name="usageLimit"
                  value={form.usageLimit}
                  onChange={updateField}
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Starts at

                <input
                  className={field}
                  type="datetime-local"
                  name="startsAt"
                  value={form.startsAt}
                  onChange={updateField}
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                Ends at

                <input
                  className={field}
                  type="datetime-local"
                  name="endsAt"
                  value={form.endsAt}
                  onChange={updateField}
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">
                Description

                <textarea
                  className={field + " min-h-20"}
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  maxLength={500}
                />
              </label>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  className="rounded-md border border-gray-200 px-4 py-2 hover:bg-gray-50"
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  className="rounded-md bg-brand px-4 py-2 font-bold text-white hover:bg-brand/90 disabled:opacity-50"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save changes"
                      : "Create promotion"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Promotions;
