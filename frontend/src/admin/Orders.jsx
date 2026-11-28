
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

const STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function money(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function dateLabel(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-PK");
}

function titleCase(value) {
  if (!value) return "—";

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatAddress(address) {
  if (!address) return "Address not available.";

  if (typeof address === "string") return address;

  if (typeof address === "object") {
    return Object.values(address)
      .filter((value) => typeof value === "string" && value.trim())
      .join(", ") || "Address not available.";
  }

  return "Address not available.";
}

function Orders() {
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [applied, setApplied] = useState({
    search: "",
    status: "all",
  });

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [newStatus, setNewStatus] = useState("");
  const [saving, setSaving] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrders = useCallback(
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
          "/admin/orders?" + params.toString()
        );

        const payload = result?.data || result;

        setOrders(
          Array.isArray(payload?.orders)
            ? payload.orders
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
        setError(err.message || "Could not load orders.");
        setOrders([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [applied]
  );

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  function applyFilters(event) {
    event.preventDefault();

    setApplied({
      search: search.trim(),
      status,
    });
  }

  async function openOrder(order) {
    setSelected(order);
    setNewStatus(order.status || "pending");
    setDetailLoading(true);
    setError("");
    setNotice("");

    try {
      const result = await api.get(
        "/admin/orders/" + encodeURIComponent(order.id)
      );

      const detail = result?.order || result?.data?.order;

      if (!detail) {
        throw new Error("Order details were not returned by the server.");
      }

      setSelected(detail);
      setNewStatus(detail.status || "pending");
    } catch (err) {
      setError(err.message || "Could not load order details.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function updateStatus() {
    if (
      !selected ||
      !newStatus ||
      newStatus === selected.status
    ) {
      return;
    }

    if (
      ["delivered", "cancelled"].includes(selected.status)
    ) {
      setError(
        "Delivered or cancelled orders cannot be changed."
      );
      return;
    }

    const message =
      newStatus === "cancelled"
        ? "Cancel this order? Its purchased book quantities will be restored to inventory."
        : "Change this order status to " + newStatus + "?";

    if (!window.confirm(message)) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await api.patch(
        "/admin/orders/" +
          encodeURIComponent(selected.id) +
          "/status",
        { status: newStatus }
      );

      const updated = result?.order || result?.data?.order;

      if (!updated) {
        throw new Error("The server did not return the updated order.");
      }

      setSelected((old) => ({
        ...old,
        ...updated,
      }));

      setNewStatus(updated.status);

      setNotice(
        updated.status === "cancelled"
          ? "Order cancelled. Book stock has been restored."
          : "Order status updated successfully."
      );

      await loadOrders(page);
    } catch (err) {
      setError(
        err.message || "Could not update order status."
      );
    } finally {
      setSaving(false);
    }
  }

  function closeOrder() {
    if (saving) return;

    setSelected(null);
    setError("");
  }

  function getCustomerName(order) {
    return (
      order.customer_name ||
      order.customerName ||
      order.customer_snapshot?.fullName ||
      "Guest"
    );
  }

  function getCustomerEmail(order) {
    return (
      order.customer_email ||
      order.customerEmail ||
      order.customer_snapshot?.email ||
      ""
    );
  }

  function getOrderItems(order) {
    return Array.isArray(order.items)
      ? order.items
      : [];
  }

function getItemName(item) {
  return (
    item.title ||
    item.title_snapshot ||
    item.book_title ||
    item.bookTitle ||
    item.name ||
    "Book"
  );
}

  function getItemTotal(item) {
    if (item.line_total != null) return item.line_total;
    if (item.lineTotal != null) return item.lineTotal;
    if (item.subtotal != null) return item.subtotal;

    return (
      Number(item.unit_price ?? item.unitPrice ?? 0) *
      Number(item.quantity || 0)
    );
  }

  const inputClass =
    "w-full rounded-md border border-gray-300 bg-white p-2.5 font-normal focus:outline-2 focus:outline-focus";

  const isFinalStatus =
    selected &&
    ["delivered", "cancelled"].includes(selected.status);

  return (
    <main className="mx-auto max-w-screen-2xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-text-muted">SALES MANAGEMENT</p>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-text-muted">
            Review customer orders and update fulfilment status.
          </p>
        </div>

        <button
          className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={() => loadOrders(page)}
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

      {error && !selected && (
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
          Search order or customer

          <input
            className={inputClass}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Order number, email or name"
          />
        </label>

        <label className="grid flex-1 gap-1.5 text-sm font-semibold">
          Order status

          <select
            className={inputClass}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All statuses</option>

            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {titleCase(item)}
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
        className="overflow-x-auto rounded-xl border border-gray-200 bg-white [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:whitespace-nowrap [&_th]:border-b [&_th]:border-gray-200 [&_th]:bg-gray-50 [&_th]:p-3 [&_th]:text-sm [&_th]:font-semibold [&_th]:text-text-muted [&_td]:border-b [&_td]:border-gray-200 [&_td]:p-3 [&_td]:text-sm"
        aria-label="Customer orders"
      >
        <div className="flex items-center justify-between gap-3 p-3 text-sm text-text-muted">
          <span>{total.toLocaleString("en-PK")} orders</span>

          <span>
            {loading
              ? "Loading..."
              : `Page ${page} of ${totalPages}`}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading orders...
          </p>
        ) : orders.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No orders match these filters.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    {order.order_number || "—"}
                  </td>

                  <td>{getCustomerName(order)}</td>

                  <td>{dateLabel(order.created_at)}</td>

                  <td>{money(order.total_amount)}</td>

                  <td>
                    {titleCase(order.payment_status)}
                  </td>

                  <td>
                    {titleCase(order.status)}
                  </td>

                  <td>
                    <button
                      className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50"
                      type="button"
                      onClick={() => openOrder(order)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="flex items-center justify-between gap-3 p-3 text-sm">
          <span>
            Page {page} of {totalPages}
          </span>

          <div className="flex gap-2">
            <button
              className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
              type="button"
              disabled={loading || page <= 1}
              onClick={() => loadOrders(page - 1)}
            >
              Previous
            </button>

            <button
              className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => loadOrders(page + 1)}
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
              closeOrder();
            }
          }}
        >
          <section
            className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-5 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-text-muted">
                  ORDER DETAILS
                </p>

                <h2
                  id="order-detail-title"
                  className="text-xl font-bold"
                >
                  Order {selected.order_number || ""}
                </h2>
              </div>

              <button
                className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
                type="button"
                disabled={saving}
                onClick={closeOrder}
              >
                Close
              </button>
            </div>

            {error && (
              <p
                className="mt-3 rounded-md bg-red-50 p-3 text-red-800"
                role="alert"
              >
                {error}
              </p>
            )}

            {detailLoading ? (
              <p className="p-6 text-center text-text-muted">
                Loading order details...
              </p>
            ) : (
              <>
                <div className="border-b border-gray-200 py-4">
                  <h3 className="font-bold">Customer</h3>

                  <p>{selected.customer_name || "Guest"}</p>

                  <p className="text-sm text-text-muted">
                    {selected.customer_email || ""}
                  </p>
                </div>

                <div className="border-b border-gray-200 py-4">
                  <h3 className="font-bold">Delivery address</h3>

                 <p className="text-sm text-text-muted">
  {formatAddress(selected.shipping_address_snapshot)}
</p>
                </div>

                <div className="border-b border-gray-200 py-4">
                  <h3 className="mb-3 font-bold">
                    Items ({getOrderItems(selected).length})
                  </h3>

                  {getOrderItems(selected).length > 0 ? (
                    <div className="space-y-3">
                      {getOrderItems(selected).map((item, index) => (
                        <div
                          key={item.id || index}
                          className="flex items-start justify-between gap-4 text-sm"
                        >
                          <div>
                            <p className="font-semibold">
                              {getItemName(item)}
                            </p>

                            <p className="text-text-muted">
                              Quantity: {item.quantity || 0}
                            </p>
                          </div>

                          <strong className="whitespace-nowrap">
                            {money(getItemTotal(item))}
                          </strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-muted">
                      No order items found.
                    </p>
                  )}
                </div>

                <div className="border-b border-gray-200 py-4">
                  <h3 className="font-bold">Payment</h3>

                  <p>
                    Method:{" "}
                    {titleCase(selected.payment_method)}
                  </p>

                  <p>
                    Status:{" "}
                    {titleCase(selected.payment_status)}
                  </p>

                  <p className="mt-2 text-lg font-bold">
                    Total: {money(selected.total_amount)}
                  </p>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="order-status"
                    className="mb-2 block font-bold"
                  >
                    Order status
                  </label>

                  <select
                    className={inputClass}
                    id="order-status"
                    value={newStatus}
                    disabled={isFinalStatus || saving}
                    onChange={(event) =>
                      setNewStatus(event.target.value)
                    }
                  >
                    {STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {titleCase(item)}
                      </option>
                    ))}
                  </select>

                  {isFinalStatus && (
                    <p className="mt-2 text-sm text-text-muted">
                      This order is final and its status cannot be changed.
                    </p>
                  )}
                </div>

                <div className="mt-5 flex justify-end gap-2">
                  <button
                    className="rounded-md border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
                    type="button"
                    disabled={saving}
                    onClick={closeOrder}
                  >
                    Close
                  </button>

                  <button
                    className="rounded-md bg-brand px-4 py-2 font-bold text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                    type="button"
                    disabled={
                      saving ||
                      isFinalStatus ||
                      newStatus === selected.status
                    }
                    onClick={updateStatus}
                  >
                    {saving ? "Updating..." : "Update status"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default Orders;
