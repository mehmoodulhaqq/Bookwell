
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";

const CART_KEY = "bookwell_guest_cart_v1";

function readCart() {
  try {
    const value = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function Checkout() {
  const navigate = useNavigate();
  const [items] = useState(readCart);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    addressLine: "",
    city: "",
    postalCode: "",
    notes: "",
    paymentMethod: "cod",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [onlinePaymentAvailable, setOnlinePaymentAvailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    api.get("/orders/payment-methods", {
      signal: controller.signal,
    })
      .then((data) => {
        setOnlinePaymentAvailable(
          Boolean(
            data?.methods?.some(
              (method) => method.id === "online" && method.enabled
            )
          )
        );
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items]
  );

  const displaySubtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0
      ),
    [items]
  );

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function placeOrder(event) {
    event.preventDefault();
    setError("");

    if (items.length === 0) {
      setError("Your cart is empty. Add a book before checking out.");
      return;
    }

    setSubmitting(true);

    const payload = {
      customer: {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      },
      shippingAddress: {
        addressLine: form.addressLine.trim(),
        city: form.city.trim(),
        postalCode: form.postalCode.trim(),
      },
      notes: form.notes.trim(),
      paymentMethod: form.paymentMethod,
      items: items.map((item) => ({
        bookId: item.bookId,
        quantity: Number(item.quantity),
      })),
    };

    try {
      const data = await api.post("/orders", payload);

      const order = data.order || data.data?.order || data.data || data;
      const orderNumber =
        order.orderNumber || order.order_number || order.id;

      if (!orderNumber) {
        throw new Error(
          "The order was created, but the server did not return an order reference. Please contact the store before trying again."
        );
      }

      localStorage.removeItem(CART_KEY);
      window.dispatchEvent(new Event("bookwell:cart-updated"));

      const checkoutUrl =
        data.checkoutUrl || data.payment?.checkoutUrl;

      if (form.paymentMethod === "online") {
        if (!checkoutUrl) {
          throw new Error(
            "The order was created, but the payment provider did not return a checkout link. Please contact the store with your order reference."
          );
        }

        window.location.assign(checkoutUrl);
        return;
      }

      navigate(
        "/order-confirmation/" + encodeURIComponent(orderNumber),
        {
          replace: true,
          state: { order },
        }
      );
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto my-[70px] max-w-[650px] px-5 py-[30px] text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="my-2.5 text-text-muted">
          Add books to your cart before proceeding to checkout.
        </p>
        <Link
          className="mt-3.5 inline-block font-bold text-brand"
          to="/shop"
        >
          Browse books
        </Link>
      </main>
    );
  }

  const inputClass =
    "w-full min-h-11 rounded border border-gray-200 bg-white px-3 py-2.5 text-text focus:border-brand focus:outline-2 focus:outline-brand/15";

  const fieldClass = "flex flex-col gap-1.5";

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-7 sm:px-6 min-[561px]:py-10 min-[561px]:pb-[60px]">
      <h1 className="mb-2 text-[clamp(1.8rem,4vw,2.4rem)] font-bold">
        Checkout
      </h1>

      <p className="mb-7 text-text-muted">
        Enter your delivery details to complete your order.
      </p>

      <div className="grid items-start gap-7 min-[801px]:grid-cols-[minmax(0,1fr)_340px]">
        <form
          className="rounded-lg border border-gray-200 bg-white p-[18px] min-[561px]:p-6"
          onSubmit={placeOrder}
        >
          <h2 className="mb-[18px] text-xl font-bold">
            Delivery Information
          </h2>

          <div className="grid gap-4 min-[561px]:grid-cols-2">
            <div className={`${fieldClass} min-[561px]:col-span-2`}>
              <label className="text-sm font-bold" htmlFor="bw-full-name">
                Full name *
              </label>
              <input
                className={inputClass}
                id="bw-full-name"
                name="fullName"
                value={form.fullName}
                onChange={updateField}
                autoComplete="name"
                required
                maxLength={100}
              />
            </div>

            <div className={fieldClass}>
              <label className="text-sm font-bold" htmlFor="bw-email">
                Email address *
              </label>
              <input
                className={inputClass}
                id="bw-email"
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                autoComplete="email"
                required
                maxLength={254}
              />
            </div>

            <div className={fieldClass}>
              <label className="text-sm font-bold" htmlFor="bw-phone">
                Phone number *
              </label>
              <input
                className={inputClass}
                id="bw-phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={updateField}
                autoComplete="tel"
                required
                maxLength={30}
              />
            </div>

            <div className={`${fieldClass} min-[561px]:col-span-2`}>
              <label className="text-sm font-bold" htmlFor="bw-address">
                Street address *
              </label>
              <input
                className={inputClass}
                id="bw-address"
                name="addressLine"
                value={form.addressLine}
                onChange={updateField}
                autoComplete="street-address"
                required
                maxLength={250}
              />
            </div>

            <div className={fieldClass}>
              <label className="text-sm font-bold" htmlFor="bw-city">
                City *
              </label>
              <input
                className={inputClass}
                id="bw-city"
                name="city"
                value={form.city}
                onChange={updateField}
                autoComplete="address-level2"
                required
                maxLength={100}
              />
            </div>

            <div className={fieldClass}>
              <label className="text-sm font-bold" htmlFor="bw-postal">
                Postal code
              </label>
              <input
                className={inputClass}
                id="bw-postal"
                name="postalCode"
                value={form.postalCode}
                onChange={updateField}
                autoComplete="postal-code"
                maxLength={20}
              />
            </div>

            <div className={`${fieldClass} min-[561px]:col-span-2`}>
              <label className="text-sm font-bold" htmlFor="bw-notes">
                Delivery instructions (optional)
              </label>
              <textarea
                className="min-h-[85px] w-full rounded border border-gray-200 bg-white px-3 py-2.5 text-text focus:border-brand focus:outline-2 focus:outline-brand/15"
                id="bw-notes"
                name="notes"
                value={form.notes}
                onChange={updateField}
                maxLength={500}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-2.5">
            <h2 className="mb-2 text-xl font-bold">
              Payment Method
            </h2>

            <label className="flex cursor-pointer items-start gap-2.5 rounded border border-gray-200 p-3">
              <input
                className="mt-1 accent-brand"
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={form.paymentMethod === "cod"}
                onChange={updateField}
              />
              <span>
                <strong>Cash on Delivery</strong>
                <br />
                <small>Pay when your books arrive.</small>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded border border-gray-200 p-3">
              <input
                className="mt-1 accent-brand"
                type="radio"
                name="paymentMethod"
                value="bank_transfer"
                checked={form.paymentMethod === "bank_transfer"}
                onChange={updateField}
              />
              <span>
                <strong>Bank Transfer</strong>
                <br />
                <small>
                  Order instructions and payment confirmation will be
                  provided by the store.
                </small>
              </span>
            </label>

            {onlinePaymentAvailable && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded border border-gray-200 p-3">
                <input
                  className="mt-1 accent-brand"
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={form.paymentMethod === "online"}
                  onChange={updateField}
                />
                <span>
                  <strong>Pay Online</strong>
                  <br />
                  <small>
                    Continue to Safepay’s secure hosted checkout.
                  </small>
                </span>
              </label>
            )}
          </div>

          {error && (
            <p
              className="my-4 rounded bg-red-50 p-3 text-sm text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            className="mt-[22px] min-h-12 w-full rounded-lg bg-brand font-bold text-white disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? "Starting checkout..."
              : form.paymentMethod === "online"
                ? "Continue to secure payment"
                : "Place Order"}
          </button>
        </form>

        <aside className="order-first rounded-lg border border-gray-200 bg-gray-50 p-[18px] min-[561px]:p-6 min-[801px]:order-none">
          <h2 className="mb-[18px] text-xl font-bold">
            Order Summary
          </h2>

          {items.map((item) => (
            <div
              className="flex justify-between gap-3 border-b border-gray-200 py-3 text-sm"
              key={item.bookId}
            >
              <span className="min-w-0">
                {item.title} × {item.quantity}
              </span>
              <strong>
                PKR{" "}
                {(
                  Number(item.price || 0) *
                  Number(item.quantity || 0)
                ).toLocaleString("en-PK")}
              </strong>
            </div>
          ))}

          <div className="mt-[18px] flex justify-between gap-3 font-extrabold">
            <span>Subtotal ({itemCount} items)</span>
            <span>
              PKR {displaySubtotal.toLocaleString("en-PK")}
            </span>
          </div>

          <p className="mt-4 text-xs leading-5 text-text-muted">
            Delivery charges and the final payable total will be calculated
            by the server. Displayed cart prices are estimates until the
            order is confirmed.
          </p>
        </aside>
      </div>
    </main>
  );
}

export default Checkout;
