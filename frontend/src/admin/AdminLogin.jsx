
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function AdminLogin() {
  const navigate = useNavigate();
  const { login, logout, signInWithGoogle } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const user = await login(form);
      const roles = Array.isArray(user?.roles) ? user.roles : [];

      if (user?.role !== "admin" && !roles.includes("admin")) {
        await logout();
        throw new Error("This account does not have administrator access.");
      }

      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");

    try {
      await signInWithGoogle("/admin");
    } catch (err) {
      setError(err.message || "Unable to sign in with Google.");
      setLoading(false);
    }
  }

  const fieldClass =
    "w-full rounded-md border border-gray-200 px-3 py-2.5 text-text focus:border-brand focus:outline-2 focus:outline-brand/15";

  return (
    <main className="grid min-h-screen place-items-center bg-gray-50 p-6">
      <section className="w-full max-w-[420px] rounded-[14px] border border-gray-200 bg-white p-6 shadow-md min-[521px]:p-[34px]">
        <Link to="/" className="mb-[26px] inline-block text-2xl font-extrabold">
          Book<span className="text-brand">well</span>
        </Link>

        <p className="text-sm font-bold tracking-wide text-text-muted">
          ADMINISTRATION
        </p>

        <h1 className="my-2 text-2xl font-bold">Welcome back</h1>

        <p className="text-sm text-text-muted">
          Sign in with your administrator account.
        </p>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-md border border-gray-200 p-3 font-semibold text-text hover:bg-gray-50 disabled:opacity-60"
        >
          <span className="font-bold text-[#4285f4]" aria-hidden="true">
            G
          </span>
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-text-muted">
          <span className="h-px flex-1 bg-gray-200" />
          OR USE EMAIL
          <span className="h-px flex-1 bg-gray-200" />
        </div>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <label
            className="grid gap-2 text-sm font-bold"
            htmlFor="admin-email"
          >
            Email address

            <input
              className={fieldClass}
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={updateField}
              required
            />
          </label>

          <label
            className="grid gap-2 text-sm font-bold"
            htmlFor="admin-password"
          >
            Password

            <div className="flex gap-2">
              <input
                className={`${fieldClass} min-w-0 flex-1`}
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={form.password}
                onChange={updateField}
                required
              />

              <button
                className="inline-flex items-center justify-center rounded-md bg-brand px-3 text-white"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" size={18} />
                ) : (
                  <Eye aria-hidden="true" size={18} />
                )}
              </button>
            </div>
          </label>

          {error && (
            <p
              className="rounded-md bg-red-50 p-2.5 text-sm text-red-800"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            className="rounded-md bg-brand p-3 font-bold text-white hover:bg-brand/90 disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in to dashboard"}
          </button>
        </form>

        <Link
          to="/"
          className="mt-5 inline-flex w-full items-center justify-center gap-2 text-center text-sm text-brand"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          Back to Bookwell store
        </Link>
      </section>
    </main>
  );
}

export default AdminLogin;
