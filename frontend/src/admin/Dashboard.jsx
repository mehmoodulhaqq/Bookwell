
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

function money(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.get("/admin/dashboard");
      const dashboard =
        result?.dashboard || result?.data?.dashboard || result?.data || result;

      setData(dashboard);
    } catch (err) {
      setError(err.message || "Could not load dashboard.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const cards = [
    ["Total sales", money(data?.paid_revenue), "Revenue from paid orders"],
    ["Orders", Number(data?.total_orders || 0).toLocaleString("en-PK"), "All recorded orders"],
    ["Paid orders", Number(data?.paid_orders || 0).toLocaleString("en-PK"), "Successfully paid orders"],
    ["Active books", Number(data?.active_books || 0).toLocaleString("en-PK"), "Active catalogue listings"],
  ];

  const panelClass =
    "min-w-0 rounded-xl border border-gray-200 bg-white p-4 min-[601px]:p-[19px]";

  const messageClass =
    "rounded-lg bg-gray-50 p-3 text-sm text-text-muted";

  return (
    <main className="mx-auto max-w-[1400px] p-4 min-[601px]:p-[30px]">
      <header className="flex flex-col justify-between gap-3.5 min-[601px]:flex-row min-[601px]:items-center">
        <div>
          <p className="text-xs font-bold tracking-wide text-text-muted">
            STORE OVERVIEW
          </p>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-text-muted">
            Your bookstore at a glance.
          </p>
        </div>

        <button
          className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"
          type="button"
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </header>

      {error && (
        <p
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <section
        className="mt-6 grid grid-cols-2 gap-3.5 min-[901px]:grid-cols-4"
        aria-label="Store statistics"
      >
        {cards.map(([label, value, note]) => (
          <article
            className="min-w-0 rounded-xl border border-gray-200 bg-white p-3.5 min-[601px]:p-[19px]"
            key={label}
          >
            <span className="text-sm text-text-muted">{label}</span>

            <strong className="my-3 block break-words text-[1.35rem] font-bold min-[601px]:text-[1.7rem]">
              {loading ? "—" : value}
            </strong>

            <small className="text-xs text-text-muted">{note}</small>
          </article>
        ))}
      </section>

      <div className="mt-5 grid gap-4 min-[901px]:grid-cols-2">
        <section className={panelClass}>
          <h2 className="text-base font-bold">Inventory overview</h2>

          {loading ? (
            <p className={`${messageClass} mt-4`}>Loading inventory...</p>
          ) : (
            <>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-sm text-text-muted">
                  Books with low stock
                </span>
                <strong className="text-xl font-bold">
                  {Number(data?.low_stock_books || 0).toLocaleString("en-PK")}
                </strong>
              </div>

              <p className="mt-2 text-sm text-text-muted">
                Books with stock at or below the configured low-stock threshold.
              </p>

              <Link
                className="mt-5 inline-flex text-sm font-bold text-brand hover:underline"
                to="/admin/inventory"
              >
                Manage inventory →
              </Link>
            </>
          )}
        </section>

        <section className={panelClass}>
          <h2 className="text-base font-bold">Quick actions</h2>

          <p className="mt-2 text-sm text-text-muted">
            Manage your bookstore from here.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 min-[601px]:grid-cols-2">
            <Link
              className="rounded-lg border border-gray-200 p-3 text-sm font-semibold transition hover:border-brand hover:bg-[#fff9f0]"
              to="/admin/books"
            >
              Manage books
            </Link>

            <Link
              className="rounded-lg border border-gray-200 p-3 text-sm font-semibold transition hover:border-brand hover:bg-[#fff9f0]"
              to="/admin/orders"
            >
              View orders
            </Link>

            <Link
              className="rounded-lg border border-gray-200 p-3 text-sm font-semibold transition hover:border-brand hover:bg-[#fff9f0]"
              to="/admin/categories"
            >
              Manage categories
            </Link>

            <Link
              className="rounded-lg border border-gray-200 p-3 text-sm font-semibold transition hover:border-brand hover:bg-[#fff9f0]"
              to="/admin/settings"
            >
              Store settings
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
