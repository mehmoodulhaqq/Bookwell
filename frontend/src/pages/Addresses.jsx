
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

const emptyAddress = {
  fullName: "",
  phone: "",
  addressLine: "",
  city: "",
  postalCode: "",
  isDefault: false,
};

function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(emptyAddress);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await api.get("/users/me/addresses");

      const list =
        data?.addresses ??
        data?.data?.addresses ??
        data?.data ??
        [];

      setAddresses(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Unable to load your addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAddresses();
  }, [loadAddresses]);

  function updateField(event) {
    const { name, value, checked, type } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function startEdit(address) {
    setEditingId(address.id);

    setForm({
      fullName: address.fullName || address.full_name || "",
      phone: address.phone || "",
      addressLine: address.addressLine || address.address_line || "",
      city: address.city || "",
      postalCode: address.postalCode || address.postal_code || "",
      isDefault: Boolean(address.isDefault ?? address.is_default),
    });

    setMessage("");
    setError("");
  }

  function resetForm() {
    setEditingId(null);
    setForm({ ...emptyAddress });
  }

  async function submit(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      addressLine: form.addressLine.trim(),
      city: form.city.trim(),
      postalCode: form.postalCode.trim(),
      isDefault: form.isDefault,
    };

    const currentEditingId = editingId;

    try {
      if (currentEditingId) {
        await api.put(
          `/users/me/addresses/${encodeURIComponent(currentEditingId)}`,
          payload
        );
      } else {
        await api.post("/users/me/addresses", payload);
      }

      resetForm();

      setMessage(
        currentEditingId
          ? "Address updated successfully."
          : "Address added successfully."
      );

      await loadAddresses();
    } catch (err) {
      setError(err.message || "Unable to save this address.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAddress(id) {
    if (actionId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    setActionId(id);
    setError("");
    setMessage("");

    try {
      await api.delete(
        `/users/me/addresses/${encodeURIComponent(id)}`
      );

      setAddresses((current) =>
        current.filter((address) => address.id !== id)
      );

      if (editingId === id) {
        resetForm();
      }

      setMessage("Address deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete this address.");
    } finally {
      setActionId(null);
    }
  }

  async function makeDefault(address) {
    if (actionId) return;

    setActionId(address.id);
    setError("");
    setMessage("");

    const payload = {
      fullName: address.fullName || address.full_name || "",
      phone: address.phone || "",
      addressLine: address.addressLine || address.address_line || "",
      city: address.city || "",
      postalCode: address.postalCode || address.postal_code || "",
      isDefault: true,
    };

    try {
      await api.put(
        `/users/me/addresses/${encodeURIComponent(address.id)}`,
        payload
      );

      setMessage("Default address updated successfully.");
      await loadAddresses();
    } catch (err) {
      setError(err.message || "Unable to update the default address.");
    } finally {
      setActionId(null);
    }
  }

  const inputClass =
    "w-full min-h-[44px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-text transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/10";

  const fieldClass = "grid gap-1.5";

  return (
    <section className="grid items-start gap-5 min-[761px]:grid-cols-[minmax(0,1fr)_minmax(280px,0.85fr)] min-[761px]:gap-[22px]">

      {/* Saved addresses */}
      <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 min-[481px]:p-[22px]">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-text">
              Saved Addresses
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Manage your delivery locations.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-text-muted">
            {addresses.length} {addresses.length === 1 ? "Address" : "Addresses"}
          </span>
        </div>

        {loading ? (
          <div className="py-8 text-center">
            <p className="text-sm text-text-muted">
              Loading your addresses...
            </p>
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 px-4 py-9 text-center">
            <h3 className="font-semibold text-text">
              No saved addresses yet
            </h3>
            <p className="mt-2 text-sm leading-6 text-text-muted">
              Add your delivery address using the form to get started.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {addresses.map((address) => {
              const id = address.id;
              const isDefault = Boolean(
                address.isDefault ?? address.is_default
              );

              return (
                <article key={id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-text">
                      {address.fullName || address.full_name}
                    </h3>

                    {isDefault && (
                      <span className="rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold text-brand">
                        Default
                      </span>
                    )}
                  </div>

                  <div className="mt-2 space-y-1 text-sm leading-6 text-text-muted">
                    <p>{address.phone}</p>
                    <p>
                      {address.addressLine || address.address_line}
                    </p>
                    <p>
                      {address.city}
                      {(address.postalCode || address.postal_code) &&
                        `, ${address.postalCode || address.postal_code}`}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(address)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-text transition-colors hover:border-brand hover:text-brand"
                    >
                      Edit
                    </button>

                    {!isDefault && (
                      <button
                        type="button"
                        onClick={() => makeDefault(address)}
                        disabled={Boolean(actionId)}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-text transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                      >
                        {actionId === id ? "Updating..." : "Make default"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteAddress(id)}
                      disabled={Boolean(actionId)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                    >
                      {actionId === id ? "Please wait..." : "Delete"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Address form */}
      <form
        className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 min-[481px]:p-[22px]"
        onSubmit={submit}
      >
        <div className="mb-5">
          <h2 className="text-lg font-bold text-text">
            {editingId ? "Edit Address" : "Add a New Address"}
          </h2>

          <p className="mt-1 text-sm text-text-muted">
            Enter your delivery details below.
          </p>
        </div>

        {error && (
          <p
            className="mb-4 rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        )}

        {message && (
          <p
            className="mb-4 rounded-lg border border-green-100 bg-green-50 px-3 py-2.5 text-sm text-green-800"
            role="status"
          >
            {message}
          </p>
        )}

        <div className="grid gap-4">
          <div className={fieldClass}>
            <label className="text-sm font-semibold text-text" htmlFor="bw-address-name">
              Full name *
            </label>
            <input
              className={inputClass}
              id="bw-address-name"
              name="fullName"
              value={form.fullName}
              onChange={updateField}
              placeholder="Enter your full name"
              autoComplete="name"
              required
              maxLength={100}
            />
          </div>

          <div className={fieldClass}>
            <label className="text-sm font-semibold text-text" htmlFor="bw-address-phone">
              Phone number *
            </label>
            <input
              className={inputClass}
              id="bw-address-phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={updateField}
              placeholder="e.g. 03XX XXXXXXX"
              autoComplete="tel"
              required
              maxLength={30}
            />
          </div>

          <div className={fieldClass}>
            <label className="text-sm font-semibold text-text" htmlFor="bw-address-line">
              Street address *
            </label>
            <input
              className={inputClass}
              id="bw-address-line"
              name="addressLine"
              value={form.addressLine}
              onChange={updateField}
              placeholder="House number, street, area"
              autoComplete="street-address"
              required
              maxLength={250}
            />
          </div>

          <div className={fieldClass}>
            <label className="text-sm font-semibold text-text" htmlFor="bw-address-city">
              City *
            </label>
            <input
              className={inputClass}
              id="bw-address-city"
              name="city"
              value={form.city}
              onChange={updateField}
              placeholder="Enter your city"
              autoComplete="address-level2"
              required
              maxLength={100}
            />
          </div>

          <div className={fieldClass}>
            <label className="text-sm font-semibold text-text" htmlFor="bw-address-postal">
              Postal code
            </label>
            <input
              className={inputClass}
              id="bw-address-postal"
              name="postalCode"
              value={form.postalCode}
              onChange={updateField}
              placeholder="Enter postal code"
              autoComplete="postal-code"
              maxLength={20}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-text">
            <input
              className="size-4 accent-brand"
              type="checkbox"
              name="isDefault"
              checked={form.isDefault}
              onChange={updateField}
            />
            Set as my default address
          </label>

          <button
            className="min-h-11 w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Address"
                : "Save Address"}
          </button>

          {editingId && (
            <button
              className="min-h-10 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-text transition-colors hover:bg-gray-50"
              type="button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel editing
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default Addresses;
