
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setLoading(true);
      setError("");

      try {
        const data = await api.get("/orders/my-orders?page=1&limit=20", {
          signal: controller.signal,
        });

        const list = data.orders || data.data?.orders || data.data || [];
        setOrders(Array.isArray(list) ? list : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load your orders.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrders();
    return () => controller.abort();
  }, []);

  function formatStatus(value) {
    return String(value || "pending").replaceAll("_", " ");
  }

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

  const stateClass = "px-2 py-6 text-center text-sm text-text-muted";

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 min-[481px]:p-[22px]">
      <h2 className="mb-[18px] text-xl font-bold">My Orders</h2>

      {loading ? (
        <p className={stateClass} role="status">
          Loading your orders...
        </p>
      ) : error ? (
        <div className={stateClass} role="alert">
          <p>{error}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className={stateClass}>
          <p>You haven't placed an order yet.</p>
          <Link className="mt-3 inline-block font-bold text-brand" to="/shop">
            Browse the bookstore
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {orders.map((order) => {
            const reference =
              order.orderNumber || order.order_number || order.id;
            const total = Number(
              order.total ?? order.totalAmount ?? order.total_amount ?? 0
            );
            const itemCount = Number(
              order.itemCount ??
                order.item_count ??
                order.items?.length ??
                0
            );
            const created =
              order.createdAt ||
              order.created_at ||
              order.orderDate ||
              order.order_date;

            return (
              <article
                className="rounded border border-gray-200 p-4"
                key={reference}
              >
                <div className="flex flex-col items-start justify-between gap-3 min-[481px]:flex-row">
                  <div>
                    <p className="font-extrabold">Order #{reference}</p>
                    <p className="mt-1 text-xs text-text-muted">
                      Placed on {formatDate(created)}
                    </p>
                  </div>

                  <span className="inline-block rounded-full bg-brand-light px-2 py-1 text-xs font-bold capitalize text-brand">
                    {formatStatus(order.status)}
                  </span>
                </div>

                <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-gray-200 pt-3 min-[481px]:flex-row min-[481px]:items-center">
                  <div>
                    <p>
                      {itemCount} {itemCount === 1 ? "item" : "items"}
                    </p>
                    <p className="font-extrabold">
                      PKR {total.toLocaleString("en-PK")}
                    </p>
                  </div>

                  <Link
                    className="text-sm font-bold text-brand"
                    to={
                      "/order-confirmation/" +
                      encodeURIComponent(reference)
                    }
                  >
                    View order details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Orders;
