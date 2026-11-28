
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

const DEFAULTS = {
  storeName: "Bookwell",
  contactEmail: "",
  phone: "",
  currency: "PKR",
  shippingFee: "0",
  freeShippingThreshold: "",
  lowStockThreshold: "5",
  allowGuestCheckout: true,
  announcement: "",
};

function normalizeSettings(settings = {}) {
  return {
    ...DEFAULTS,
    ...settings,
    shippingFee: String(settings.shippingFee ?? DEFAULTS.shippingFee),
    freeShippingThreshold: String(
      settings.freeShippingThreshold ?? ""
    ),
    lowStockThreshold: String(
      settings.lowStockThreshold ?? DEFAULTS.lowStockThreshold
    ),
    allowGuestCheckout:
      settings.allowGuestCheckout ?? DEFAULTS.allowGuestCheckout,
    currency: "PKR",
  };
}

function Settings() {
  const [form, setForm] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const result = await api.get("/admin/settings");

      setForm(normalizeSettings(result?.settings));
    } catch (err) {
      setError(err.message || "Could not load store settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveSettings(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const shippingFee = Number(form.shippingFee);

    const freeShippingThreshold =
      form.freeShippingThreshold.trim() === ""
        ? null
        : Number(form.freeShippingThreshold);

    const lowStockThreshold = Number(form.lowStockThreshold);

    if (
      !form.storeName.trim() ||
      !Number.isFinite(shippingFee) ||
      shippingFee < 0 ||
      (freeShippingThreshold !== null &&
        (!Number.isFinite(freeShippingThreshold) ||
          freeShippingThreshold < 0)) ||
      !Number.isInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      setError(
        "Enter a store name and valid non-negative delivery and stock values."
      );
      setSaving(false);
      return;
    }

    const payload = {
      storeName: form.storeName.trim(),
      contactEmail: form.contactEmail.trim(),
      phone: form.phone.trim(),
      currency: "PKR",
      shippingFee,
      freeShippingThreshold,
      lowStockThreshold,
      allowGuestCheckout: Boolean(form.allowGuestCheckout),
      announcement: form.announcement,
    };

    try {
      const result = await api.put("/admin/settings", payload);

      if (!result?.settings) {
        throw new Error(
          "The server did not return the updated store settings."
        );
      }

      setForm(normalizeSettings(result.settings));
      setNotice("Store settings saved.");
    } catch (err) {
      setError(err.message || "Could not save store settings.");
    } finally {
      setSaving(false);
    }
  }

  const field =
    "w-full rounded-md border border-gray-300 bg-white p-2.5 focus:outline-2 focus:outline-focus";

  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-[30px]">
      <header className="mb-6">
        <p className="text-xs font-bold tracking-wide text-text-muted">
          STORE CONFIGURATION
        </p>

        <h1 className="text-2xl font-bold">Settings</h1>

        <p className="text-text-muted">
          Manage basic store details and customer-facing defaults.
        </p>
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

      {loading ? (
        <p className="rounded-xl border border-gray-200 bg-white p-6 text-text-muted">
          Loading settings...
        </p>
      ) : (
        <form
          className="grid gap-5 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
          onSubmit={saveSettings}
        >
          <label className="grid gap-1.5 text-sm font-semibold">
            Store name

            <input
              className={field}
              name="storeName"
              value={form.storeName}
              onChange={updateField}
              required
              maxLength={120}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold">
              Contact email

              <input
                className={field}
                type="email"
                name="contactEmail"
                value={form.contactEmail}
                onChange={updateField}
              />
            </label>

            <label className="grid gap-1.5 text-sm font-semibold">
              Contact phone

              <input
                className={field}
                type="tel"
                name="phone"
                value={form.phone}
                onChange={updateField}
                maxLength={30}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold">
              Delivery fee (PKR)

              <input
                className={field}
                type="number"
                min="0"
                step="0.01"
                name="shippingFee"
                value={form.shippingFee}
                onChange={updateField}
                required
              />
            </label>

            <label className="grid gap-1.5 text-sm font-semibold">
              Free delivery from (PKR)

              <input
                className={field}
                type="number"
                min="0"
                step="0.01"
                name="freeShippingThreshold"
                value={form.freeShippingThreshold}
                onChange={updateField}
              />
            </label>
          </div>

          <label className="grid gap-1.5 text-sm font-semibold">
            Low-stock alert threshold

            <input
              className={field}
              type="number"
              min="0"
              step="1"
              name="lowStockThreshold"
              value={form.lowStockThreshold}
              onChange={updateField}
              required
            />

            <span className="font-normal text-text-muted">
              The dashboard can use this threshold to flag books that need
              replenishment.
            </span>
          </label>

          <label className="flex items-start gap-3 text-sm">
            <input
              className="mt-1 accent-brand"
              type="checkbox"
              name="allowGuestCheckout"
              checked={Boolean(form.allowGuestCheckout)}
              onChange={updateField}
            />

            <span>
              <strong className="block">Allow guest checkout</strong>

              <span className="text-text-muted">
                The backend must still validate guest order details and
                protect customer data.
              </span>
            </span>
          </label>

          <label className="grid gap-1.5 text-sm font-semibold">
            Store announcement

            <textarea
              className={field + " min-h-24"}
              name="announcement"
              value={form.announcement}
              onChange={updateField}
              maxLength={500}
              placeholder="Optional message shown to customers"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4">
            <span className="text-sm text-text-muted">
              Currency is fixed to Pakistani Rupees (PKR).
            </span>

            <div className="flex gap-2">
              <button
                className="rounded-md border border-gray-200 px-4 py-2 disabled:opacity-50"
                type="button"
                onClick={loadSettings}
                disabled={saving || loading}
              >
                Reload
              </button>

              <button
                className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-50"
                type="submit"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save settings"}
              </button>
            </div>
          </div>
        </form>
      )}
    </main>
  );
}

export default Settings;
