import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CircleCheck } from "lucide-react";

const API = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

function unwrapOrder(data) {
  return data?.order || data?.data?.order || data?.data || data;
}

function OrderConfirmation() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const [fetchedOrder, setFetchedOrder] = useState(null);
  const order = location.state?.order || fetchedOrder;
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.state?.order) return undefined;

    const controller = new AbortController();
    let active = true;

    async function loadOrder() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(API + "/orders/" + encodeURIComponent(orderNumber), {
          credentials: "include",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(response.status === 404
            ? "We couldn't find this order. Check the order reference or contact the store."
            : "Unable to retrieve this order right now.");
        }

        const result = unwrapOrder(await response.json());
        if (active) setFetchedOrder(result);
      } catch (err) {
        if (active && err.name !== "AbortError") setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrder();
    return () => {
      active = false;
      controller.abort();
    };
  }, [orderNumber, location.state]);

  const reference = order?.orderNumber || order?.order_number || orderNumber;
  const status = order?.status || "received";
  const paymentMethod = order?.paymentMethod || order?.payment_method;
  const paymentStatus = order?.paymentStatus || order?.payment_status || "pending";
  const returnedFromPayment = new URLSearchParams(location.search).get("payment");
  const onlinePayment = paymentMethod === "online";
  const paymentVerified = paymentStatus === "paid";
  const total = Number(order?.total ?? order?.totalAmount ?? order?.total_amount ?? 0);
  const customer = order?.customer || {};
  const address = order?.shippingAddress || order?.shipping_address || order?.address || {};

  if (loading) {
    return <main className="mx-auto my-16 max-w-[650px] px-5 text-center text-text-muted" role="status">Loading your order...</main>;
  }

  if (error && !order) {
    return (
      <main className="mx-auto my-[70px] max-w-[650px] px-5 text-center" role="alert">
        <h1 className="text-2xl font-bold">Order details unavailable</h1>
        <p className="my-3 text-text-muted">{error}</p>
        <Link className="m-3 inline-block font-bold text-brand" to="/account/orders">View your orders</Link>
        <Link className="m-3 inline-block font-bold text-brand" to="/shop">Continue shopping</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto my-7 max-w-[760px] px-4 min-[561px]:my-[50px] min-[561px]:mb-[70px] min-[561px]:px-6">
      <section className="rounded-xl border border-gray-200 bg-white p-6 text-center min-[561px]:p-9">
        <div className={`mx-auto mb-[18px] grid size-[62px] place-items-center rounded-full ${onlinePayment && !paymentVerified ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"}`} aria-hidden="true"><CircleCheck size={36} strokeWidth={1.7} /></div>
        <h1 className="mb-2.5 text-[clamp(1.7rem,4vw,2.2rem)] font-bold">{onlinePayment && !paymentVerified ? "Payment processing" : "Thank you for your order!"}</h1>
        <p className="leading-7 text-text-muted">{onlinePayment && !paymentVerified
          ? returnedFromPayment === "cancelled"
            ? "Checkout was cancelled or is still awaiting confirmation. Your order remains pending; contact the store if you want help completing payment."
            : "We are waiting for Safepay to confirm your payment. This page only updates after the store receives verified payment confirmation."
          : "Your order has been received. Keep the reference below for your records."}</p>

        <div className="my-5 inline-block rounded bg-gray-50 px-[18px] py-3 font-extrabold tracking-wide">
          Order #{reference}
        </div>

        <div className="mt-[26px] border-t border-gray-200 pt-[22px] text-left">
          <h2 className="mb-3.5 text-lg font-bold">Order details</h2>
          <div className="flex justify-between gap-4 py-2 text-sm">
            <span className="text-text-muted">Order status</span>
            <strong className="capitalize">{String(status).replaceAll("_", " ")}</strong>
          </div>
          <div className="flex justify-between gap-4 py-2 text-sm">
            <span className="text-text-muted">Payment method</span>
            <strong className="capitalize">{String(paymentMethod || "Not provided").replaceAll("_", " ")}</strong>
          </div>
          <div className="flex justify-between gap-4 py-2 text-sm">
            <span className="text-text-muted">Payment status</span>
            <strong className="capitalize">{String(paymentStatus).replaceAll("_", " ")}</strong>
          </div>
          {total > 0 && (
            <div className="flex justify-between gap-4 py-2 text-sm">
              <span className="text-text-muted">Order total</span>
              <strong>PKR {total.toLocaleString("en-PK")}</strong>
            </div>
          )}

          {(customer.fullName || customer.full_name || customer.email || address.addressLine || address.address_line) && (
            <div className="mt-3.5 rounded bg-gray-50 p-3.5 text-sm leading-6">
              <strong>Delivery information</strong><br />
              {customer.fullName || customer.full_name || ""}<br />
              {customer.email || ""}<br />
              {customer.phone || ""}<br />
              {address.addressLine || address.address_line || ""}<br />
              {address.city || ""}
              {address.postalCode || address.postal_code ? " " + (address.postalCode || address.postal_code) : ""}
            </div>
          )}
        </div>

        <div className="mt-[26px] flex flex-wrap justify-center gap-3">
          <Link className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand bg-brand px-[18px] font-bold text-white" to="/shop">Continue shopping</Link>
          <Link className="inline-flex min-h-11 items-center justify-center rounded-lg border border-gray-200 px-[18px] font-bold" to="/account/orders">My orders</Link>
        </div>
      </section>
    </main>
  );
}

export default OrderConfirmation;
