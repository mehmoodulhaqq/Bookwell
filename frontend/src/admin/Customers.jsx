
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

function dateLabel(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-PK");
}

function money(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [orders, setOrders] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadCustomers = useCallback(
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

        const result = await api.get(
          "/admin/customers?" + params.toString()
        );

        const payload = result?.data || result;

        setCustomers(
          Array.isArray(payload?.customers)
            ? payload.customers
            : []
        );

        setPage(Number(payload?.pagination?.page || requestedPage));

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
        setError(err.message || "Could not load customers.");
        setCustomers([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [appliedSearch]
  );

  useEffect(() => {
    loadCustomers(1);
  }, [loadCustomers]);

  function applySearch(event) {
    event.preventDefault();
    setAppliedSearch(search.trim());
  }

  async function openCustomer(customer) {
    setSelected(customer);
    setOrders([]);
    setDetailError("");
    setDetailLoading(true);

    try {
      const result = await api.get(
        "/admin/customers/" + encodeURIComponent(customer.id)
      );

      const payload = result?.data || result;

      if (!payload?.customer) {
        throw new Error("Customer details were not returned.");
      }

      setSelected(payload.customer);
      setOrders(
        Array.isArray(payload.orders) ? payload.orders : []
      );
    } catch (err) {
      setDetailError(
        err.message || "Could not load customer details."
      );
    } finally {
      setDetailLoading(false);
    }
  }

  function closeCustomer() {
    setSelected(null);
    setOrders([]);
    setDetailError("");
  }

  return (
    <main className="mx-auto max-w-screen-xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6">
        <p className="text-xs font-bold tracking-wide text-text-muted">
          CUSTOMER ACCOUNTS
        </p>

        <h1 className="text-2xl font-bold">Customers</h1>

        <p className="text-text-muted">
          Look up registered customers and review their account activity.
        </p>
      </header>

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
        onSubmit={applySearch}
      >
        <label className="grid flex-1 gap-1.5 text-sm font-semibold">
          Search customers

          <input
            className="rounded-md border border-gray-300 bg-white p-2.5 font-normal focus:outline-2 focus:outline-focus"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name or email"
          />
        </label>

        <button
          className="rounded-md bg-brand px-4 py-2.5 font-bold text-white hover:bg-brand/90"
          type="submit"
        >
          Search
        </button>

        <button
          className="rounded-md border border-gray-200 bg-white px-4 py-2.5 disabled:opacity-50"
          type="button"
          onClick={() => loadCustomers(page)}
          disabled={loading}
        >
          Refresh
        </button>
      </form>

      <section
        className="overflow-x-auto rounded-xl border border-gray-200 bg-white"
        aria-label="Customers"
      >
        <div className="flex justify-between gap-3 p-3 text-sm text-text-muted">
          <span>
            {total.toLocaleString("en-PK")} customers
          </span>

          <span>
            {loading
              ? "Loading..."
              : `Page ${page} of ${totalPages}`}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-text-muted">
            Loading customers...
          </p>
        ) : customers.length === 0 ? (
          <p className="p-6 text-center text-text-muted">
            No customers found.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="bg-gray-50 text-sm text-text-muted">
              <tr>
                {[
                  "Customer",
                  "Email",
                  "Joined",
                  "Orders",
                  "Overview",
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
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td className="border-b border-gray-200 p-3 text-sm font-semibold">
                    {customer.name || "Unnamed"}
                  </td>

                  <td className="border-b border-gray-200 p-3 text-sm">
                    {customer.email || "—"}
                  </td>

                  <td className="border-b border-gray-200 p-3 text-sm">
                    {dateLabel(customer.created_at)}
                  </td>

                  <td className="border-b border-gray-200 p-3 text-sm">
                    {Number(customer.order_count || 0)}
                  </td>

                  <td className="border-b border-gray-200 p-3">
                    <button
                      className="rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
                      type="button"
                      onClick={() => openCustomer(customer)}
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
              className="rounded-md border border-gray-200 px-3 py-2 disabled:opacity-50"
              type="button"
              disabled={loading || page <= 1}
              onClick={() => loadCustomers(page - 1)}
            >
              Previous
            </button>

            <button
              className="rounded-md border border-gray-200 px-3 py-2 disabled:opacity-50"
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => loadCustomers(page + 1)}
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
            if (event.target === event.currentTarget) {
              closeCustomer();
            }
          }}
        >
          <section
            className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-5 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-detail-title"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-text-muted">
                  ACCOUNT OVERVIEW
                </p>

                <h2
                  id="customer-detail-title"
                  className="text-xl font-bold"
                >
                  {selected.name || selected.email || "Customer"}
                </h2>
              </div>

              <button
                className="rounded-md border border-gray-200 px-3 py-2"
                type="button"
                onClick={closeCustomer}
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <p className="p-5 text-center text-text-muted">
                Loading account...
              </p>
            ) : detailError ? (
              <p
                className="rounded-md bg-red-50 p-4 text-sm text-red-800"
                role="alert"
              >
                {detailError}
              </p>
            ) : (
              <>
                <dl className="grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-text-muted">
                      Email
                    </dt>
                    <dd>{selected.email || "—"}</dd>
                  </div>

                  <div>
                    <dt className="text-xs text-text-muted">
                      Customer ID
                    </dt>
                    <dd className="break-all">{selected.id}</dd>
                  </div>

                  <div>
                    <dt className="text-xs text-text-muted">
                      Joined
                    </dt>
                    <dd>{dateLabel(selected.created_at)}</dd>
                  </div>
                </dl>

                <h3 className="mb-2 mt-5 font-bold">
                  Order history
                </h3>

                {orders.length > 0 ? (
                  <ul className="divide-y divide-gray-200">
                    {orders.map((order) => (
                      <li
                        className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                        key={order.id}
                      >
                        <div>
                          <p className="font-semibold">
                            {order.order_number || order.id}
                          </p>

                          <p className="text-text-muted">
                            {order.status || "pending"}
                            {" · "}
                            {order.payment_status || "—"}
                          </p>

                          <p className="text-xs text-text-muted">
                            {dateLabel(order.created_at)}
                          </p>
                        </div>

                        <span className="font-semibold">
                          {money(order.total_amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-lg bg-gray-50 p-4 text-sm text-text-muted">
                    This customer has no orders yet.
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default Customers;
