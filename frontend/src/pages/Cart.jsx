
import { useCart } from "../context/CartContext";
import { Link } from "react-router-dom";

function money(value) {
  return "PKR " + Number(value || 0).toLocaleString("en-PK");
}

function getAuthorsLabel(authors) {
  if (!authors) return "Unknown author";

  if (typeof authors === "string") return authors;

  if (Array.isArray(authors)) {
    return authors
      .map((author) =>
        typeof author === "string" ? author : author?.name
      )
      .filter(Boolean)
      .join(", ") || "Unknown author";
  }

  if (typeof authors === "object") {
    return authors.name || "Unknown author";
  }

  return "Unknown author";
}


function Cart() {
  const {
    items,
    itemCount,
    subtotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 min-[561px]:py-10 min-[561px]:pb-[60px]">
      <header className="mb-7">
        <h1 className="mb-2 text-[clamp(1.8rem,4vw,2.5rem)] font-bold">
          Your Cart
        </h1>

        <p className="text-text-muted">
          {itemCount} {itemCount === 1 ? "item" : "items"} in your shopping cart.
        </p>
      </header>

      {items.length === 0 ? (
        <section className="rounded-lg border border-gray-200 px-5 py-16 text-center">
          <h2 className="mb-2 text-xl font-bold">Your cart is empty</h2>

          <p className="text-text-muted">
            Find a book that you would love to read.
          </p>

          <Link
            className="mt-[18px] inline-flex min-h-11 items-center rounded-lg bg-brand px-5 font-bold text-white hover:bg-brand/90"
            to="/shop"
          >
            Continue shopping
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-7 min-[801px]:grid-cols-[minmax(0,1fr)_320px]">
          <section
            className="flex flex-col gap-3.5"
            aria-label="Cart items"
          >
            {items.map((item) => (
              <article
                className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3 rounded-lg border border-gray-200 p-3 min-[561px]:grid-cols-[92px_minmax(0,1fr)_auto] min-[561px]:gap-[18px] min-[561px]:p-4"
                key={item.bookId}
              >
                <Link
                  className="flex h-[100px] w-[72px] items-center justify-center overflow-hidden rounded bg-gray-50 min-[561px]:h-[118px] min-[561px]:w-[92px]"
                  to={"/books/" + (item.slug || item.bookId)}
                >
                  {item.coverUrl ? (
                    <img
                      className="h-full w-full object-contain"
                      src={item.coverUrl}
                      alt={"Cover of " + item.title}
                      loading="lazy"
                    />
                  ) : (
                    <span className="p-2 text-center font-heading text-xs">
                      {item.title}
                    </span>
                  )}
                </Link>

                <div className="min-w-0">
                  <h2 className="mb-1 text-base font-bold">
                    <Link to={"/books/" + (item.slug || item.bookId)}>
                      {item.title}
                    </Link>
                  </h2>

                  <p className="mb-2.5 text-sm text-text-muted">
                    {getAuthorsLabel(item.authors)}
                  </p>

                  <p className="font-bold">{money(item.price)}</p>

                  <div className="mt-3 flex items-center gap-3">
                    <div
                      className="inline-flex items-center rounded border border-gray-200"
                      aria-label={"Quantity for " + item.title}
                    >
                      <button
                        className="size-8 disabled:cursor-not-allowed disabled:opacity-40"
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          updateQuantity(item.bookId, item.quantity - 1)
                        }
                      >
                        −
                      </button>

                      <span className="min-w-[26px] text-center text-sm">
                        {item.quantity}
                      </span>

                      <button
                        className="size-8 disabled:cursor-not-allowed disabled:opacity-40"
                        type="button"
                        aria-label="Increase quantity"
                        disabled={
                          Number(item.stock) > 0 &&
                          item.quantity >= Number(item.stock)
                        }
                        onClick={() =>
                          updateQuantity(item.bookId, item.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="border-0 bg-transparent text-xs text-red-700"
                      type="button"
                      onClick={() => removeItem(item.bookId)}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <p className="col-start-2 self-start whitespace-nowrap font-bold min-[561px]:col-start-auto">
                  {money(Number(item.price) * Number(item.quantity))}
                </p>
              </article>
            ))}

            <button
              className="self-start border-0 bg-transparent text-xs text-red-700"
              type="button"
              onClick={clearCart}
            >
              Clear cart
            </button>
          </section>

          <aside className="rounded-lg border border-gray-200 bg-gray-50 p-5 min-[561px]:p-[22px]">
            <h2 className="mb-[18px] text-xl font-bold">
              Order Summary
            </h2>

            <div className="my-3 flex justify-between gap-3 text-sm text-text-muted">
              <span>Subtotal ({itemCount} items)</span>
              <span>{money(subtotal)}</span>
            </div>

            <div className="my-3 flex justify-between gap-3 text-sm text-text-muted">
              <span>Delivery</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="mt-[18px] flex justify-between gap-3 border-t border-gray-200 pt-4 font-extrabold text-text">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>

            <Link
              className="mt-5 flex min-h-[46px] items-center justify-center rounded-lg bg-brand font-bold text-white hover:bg-brand/90"
              to="/checkout"
            >
              Proceed to Checkout
            </Link>

            <Link
              className="mt-3.5 block text-center text-sm text-brand"
              to="/shop"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

export default Cart;
