
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

const EMPTY_ADJUSTMENT = {
  quantityChange: "",
  reason: "receipt",
  note: "",
};

function Inventory() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [appliedStockFilter, setAppliedStockFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selected, setSelected] = useState(null);
  const [adjustment, setAdjustment] = useState(EMPTY_ADJUSTMENT);
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(
    async (requestedPage = 1) => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(requestedPage),
          limit: "15",
        });

        if (appliedSearch.trim()) {
          params.set("search", appliedSearch.trim());
        }

        if (appliedStockFilter !== "all") {
          params.set("stockStatus", appliedStockFilter);
        }

        const result = await api.get(
          "/admin/inventory?" + params.toString()
        );

        const payload = result?.data || result;

        setItems(
          Array.isArray(payload?.items)
            ? payload.items
            : []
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
          Number(payload?.pagination?.total || 0)
        );
      } catch (err) {
        setError(err.message || "Could not load inventory.");
        setItems([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [appliedSearch, appliedStockFilter]
  );

  useEffect(() => {
    loadInventory(1);
  }, [loadInventory]);

  function applyFilters(event) {
    event.preventDefault();
    setAppliedSearch(search.trim());
    setAppliedStockFilter(stockFilter);
  }

  function openAdjustment(item) {
    setSelected(item);
    setAdjustment(EMPTY_ADJUSTMENT);
    setError("");
    setNotice("");
  }

  function closeAdjustment() {
    if (saving) return;

    setSelected(null);
    setAdjustment(EMPTY_ADJUSTMENT);
  }

  async function saveAdjustment(event) {
    event.preventDefault();

    const change = Number(adjustment.quantityChange);

    if (!Number.isSafeInteger(change) || change === 0) {
      setError("Enter a non-zero whole-number stock adjustment.");
      return;
    }

    if (!selected?.book_id) {
      setError("The selected book has an invalid ID.");
      return;
    }

    if (!["receipt", "return", "damage", "correction"].includes(adjustment.reason)) {
      setError("Choose a valid adjustment reason.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await api.post(
        "/admin/inventory/" +
          encodeURIComponent(selected.book_id) +
          "/adjustments",
        {
          quantityChange: change,
          reason: adjustment.reason,
          note: adjustment.note.trim(),
        }
      );

      if (typeof result?.quantity !== "number") {
        throw new Error(
          "The server did not confirm the updated stock quantity."
        );
      }

      setSelected(null);
      setAdjustment(EMPTY_ADJUSTMENT);

      setNotice(
        "Inventory adjustment recorded. New quantity: " +
          result.quantity
      );

      await loadInventory(page);
    } catch (err) {
      setError(err.message || "Could not update stock.");
    } finally {
      setSaving(false);
    }
  }

  function getQuantity(item) {
    return Number(item.quantity ?? item.stock ?? 0);
  }

  function getStockStatus(item) {
    const quantity = getQuantity(item);
    const threshold = Number(
      item.low_stock_threshold ?? 5
    );

    if (quantity <= 0) return "Out of stock";
    if (quantity <= threshold) return "Low stock";

    return "In stock";
  }

  const inputClass =
    "w-full rounded-md border border-gray-300 bg-white p-2.5 font-normal focus:outline-2 focus:outline-focus";

  return (
    <main className="mx-auto max-w-screen-xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-text-muted">STOCK MANAGEMENT</p>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-text-muted">
            Review available stock and record stock movements.
          </p>
        </div>

        <button
          className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={() => loadInventory(page)}
          disabled={loading}
        >
          ↻ Refresh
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
          Search books

          <input
            className={inputClass}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Title or ISBN"
          />
        </label>

        <label className="grid flex-1 gap-1.5 text-sm font-semibold">
          Stock status

          <select
            className={inputClass}
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
          >
            <option value="all">All stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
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
        className="overflow-x-auto rounded-xl border border-gray-200 bg-white [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:whitespace-nowrap [&_th]:border-b [&_th]:border-gray-200 [&_th]:bg-gray-50 [&_th]:p-3 [&_th]:text-sm [&_th]:font-semibold [&_th]:text-text-muted [&_td]:border-b [&_td]:border-gray-200 [&_td]:p-3 [&_td]:text-sm"
        aria-label="Inventory records"
      >
        <div className="flex items-center justify-between gap-3 p-3 text-sm text-text-muted">
          <span>{total.toLocaleString("en-PK")} records</span>

          <span>
            {loading
              ? "Loading..."
              : `Page ${page} of ${totalPages}`}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading inventory...
          </p>
        ) : items.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No inventory records found.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>SKU / ISBN</th>
                <th>Available</th>
                <th>Stock status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => {
                const quantity = getQuantity(item);
                const status = getStockStatus(item);

                return (
                  <tr key={item.book_id}>
                    <td>
                      <strong>
                        {item.title || "Untitled book"}
                      </strong>
                    </td>

                    <td>{item.isbn || "—"}</td>

                    <td>{quantity}</td>

                    <td>
                      <span
                        className={
                          status === "Out of stock"
                            ? "font-semibold text-red-600"
                            : status === "Low stock"
                              ? "font-semibold text-amber-600"
                              : "text-green-700"
                        }
                      >
                        {status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50"
                        type="button"
                        onClick={() => openAdjustment(item)}
                      >
                        Adjust stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="flex items-center justify-between gap-3 p-3 text-sm">
          <span>
            Page {page} of {totalPages}
          </span>

          <div className="flex gap-2">
            <button
              className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              disabled={loading || page <= 1}
              onClick={() => loadInventory(page - 1)}
            >
              Previous
            </button>

            <button
              className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => loadInventory(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              closeAdjustment();
            }
          }}
        >
          <section
            className="max-h-[90vh] w-full max-w-md overflow-auto rounded-xl bg-white p-5 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-adjust-title"
          >
            <h2
              id="inventory-adjust-title"
              className="text-xl font-bold"
            >
              Adjust stock
            </h2>

            <p className="mb-5 text-sm text-text-muted">
              {selected.title}
              {" · "}
              Current quantity: {getQuantity(selected)}
            </p>

            <form onSubmit={saveAdjustment}>
              <label className="mb-4 grid gap-1.5 text-sm font-bold">
                Quantity change *

                <input
                  className={inputClass}
                  type="number"
                  step="1"
                  value={adjustment.quantityChange}
                  onChange={(event) =>
                    setAdjustment((old) => ({
                      ...old,
                      quantityChange: event.target.value,
                    }))
                  }
                  placeholder="e.g. 10 or -2"
                  required
                />

                <span className="font-normal text-xs text-text-muted">
                  Use a positive number to add stock and a negative number to remove stock.
                </span>
              </label>

              <label className="mb-4 grid gap-1.5 text-sm font-bold">
                Reason *

                <select
                  className={inputClass}
                  value={adjustment.reason}
                  onChange={(event) =>
                    setAdjustment((old) => ({
                      ...old,
                      reason: event.target.value,
                    }))
                  }
                >
                  <option value="receipt">New stock received</option>
                  <option value="return">Customer return</option>
                  <option value="damage">Damaged stock</option>
                  <option value="correction">Stock count correction</option>
                </select>
              </label>

              <label className="mb-4 grid gap-1.5 text-sm font-bold">
                Note

                <textarea
                  className={inputClass}
                  maxLength={1000}
                  value={adjustment.note}
                  onChange={(event) =>
                    setAdjustment((old) => ({
                      ...old,
                      note: event.target.value,
                    }))
                  }
                  placeholder="Optional explanation or reference"
                />
              </label>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
                  type="button"
                  disabled={saving}
                  onClick={closeAdjustment}
                >
                  Cancel
                </button>

                <button
                  className="rounded-md bg-brand px-4 py-2 font-bold text-white hover:bg-brand/90 disabled:opacity-50"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Record adjustment"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Inventory;
