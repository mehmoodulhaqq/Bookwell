
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

function Account() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const data = await api.get("/auth/me", {
          signal: controller.signal,
        });

        setUser(data.user || data.data?.user || data.data || data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load your account.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-center text-text-muted" role="status">
        Loading your account...
      </div>
    );
  }

  if (error) {
    return (
      <section className="grid gap-3 rounded-lg border border-gray-200 bg-white p-6" role="alert">
        <h2 className="text-lg font-bold">We couldn't load your account</h2>
        <p>{error}</p>
        <Link className="font-bold text-brand" to="/auth">
          Sign in again
        </Link>
      </section>
    );
  }

  const name = user?.name || user?.fullName || user?.full_name || "Bookwell customer";
  const email = user?.email || "No email available";
  const joined = user?.createdAt || user?.created_at;

  return (
    <section className="grid gap-5">
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-2 text-xl font-bold">Welcome, {name}</h2>
        <p className="text-sm text-text-muted">
          Here's a quick overview of your Bookwell account.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 min-[521px]:grid-cols-2">
        <Link className="block rounded-lg border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand" to="/account/orders">
          <strong className="mb-1.5 block">My Orders</strong>
          <span className="text-sm leading-6 text-text-muted">
            View your purchases and check their latest status.
          </span>
        </Link>

        <Link className="block rounded-lg border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand" to="/account/addresses">
          <strong className="mb-1.5 block">My Addresses</strong>
          <span className="text-sm leading-6 text-text-muted">
            Manage the addresses used for book deliveries.
          </span>
        </Link>

        <Link className="block rounded-lg border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand" to="/account/wishlist">
          <strong className="mb-1.5 block">My Wishlist</strong>
          <span className="text-sm leading-6 text-text-muted">
            Return to the books you've saved for later.
          </span>
        </Link>

        <Link className="block rounded-lg border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand" to="/account/reviews">
          <strong className="mb-1.5 block">My Reviews</strong>
          <span className="text-sm leading-6 text-text-muted">
            See the reviews you've submitted for books.
          </span>
        </Link>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="mb-4 text-lg font-bold">Profile Information</h2>

        <div className="flex flex-col gap-1 border-b border-gray-200 py-3 text-sm min-[521px]:flex-row min-[521px]:justify-between min-[521px]:gap-4">
          <span className="text-text-muted">Full name</span>
          <strong>{name}</strong>
        </div>

        <div className="flex flex-col gap-1 border-b border-gray-200 py-3 text-sm min-[521px]:flex-row min-[521px]:justify-between min-[521px]:gap-4">
          <span className="text-text-muted">Email address</span>
          <strong>{email}</strong>
        </div>

        <div className="flex flex-col gap-1 border-b border-gray-200 py-3 text-sm min-[521px]:flex-row min-[521px]:justify-between min-[521px]:gap-4">
          <span className="text-text-muted">Phone number</span>
          <strong>{user?.phone || "Not added"}</strong>
        </div>

        {joined && (
          <div className="flex flex-col gap-1 py-3 text-sm min-[521px]:flex-row min-[521px]:justify-between min-[521px]:gap-4">
            <span className="text-text-muted">Member since</span>
            <strong>
              {new Date(joined).toLocaleDateString("en-PK", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </strong>
          </div>
        )}
      </section>
    </section>
  );
}

export default Account;
