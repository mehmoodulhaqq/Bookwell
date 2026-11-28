import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Auth() {
  const navigate = useNavigate();
  const location = useLocation();

  const { login, register, signInWithGoogle, authenticating } = useAuth();

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    const email = form.email.trim().toLowerCase();

    if (mode === "register" && form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const destination = location.state?.from?.pathname || "/account";

      if (mode === "register") {
        const result = await register({
          name: form.name.trim(),
          email,
          password: form.password,
        });

        if (result.needsEmailConfirmation) {
          navigate(
            "/auth/verify?email=" + encodeURIComponent(email),
            { replace: true }
          );
          return;
        }
      } else {
        await login({
          email,
          password: form.password,
        });
      }

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function continueWithGoogle() {
    setError("");
    setLoading(true);

    try {
      await signInWithGoogle(
        location.state?.from?.pathname || "/account"
      );
    } catch (err) {
      setError(err.message || "Unable to start Google sign-in.");
      setLoading(false);
    }
  }

  const fieldClass =
    "w-full min-h-[49px] rounded-lg border border-[#e6d4bc] bg-[#fff9f0] px-3.5 py-3 text-text placeholder:text-text-muted/70 focus:border-brand focus:outline-2 focus:outline-brand/20";

  return (
    <main className="mx-auto w-full max-w-[1040px] px-4 py-7 min-[521px]:px-6 min-[701px]:py-12 min-[701px]:pb-16">
      <section className="grid overflow-hidden rounded-2xl border border-[#e6d4bc] bg-white shadow-[0_18px_55px_rgba(73,49,38,0.12)] min-[701px]:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-[#493126] px-10 py-11 text-[#fff9f0] min-[701px]:flex min-[901px]:px-12">
          <div
            className="absolute -right-20 -top-16 size-64 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-28 -left-24 size-80 rounded-full border border-white/10"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <Link
              to="/"
              className="font-heading text-2xl font-bold tracking-tight text-[#fff9f0]"
            >
              Bookwell
            </Link>

            <p className="mt-16 text-xs font-bold uppercase tracking-[0.2em] text-[#c49a72]">
              A good book changes everything
            </p>

            <h2 className="mt-4 max-w-sm font-heading text-4xl leading-[1.18]">
              Make room for a new story.
            </h2>

            <p className="mt-5 max-w-sm leading-7 text-[#f5eee3]/80">
              Keep your orders close, save books for later, and find your next
              favourite read.
            </p>
          </div>

          <div
            className="relative z-10 mt-10 flex items-end justify-center gap-3"
            aria-hidden="true"
          >
            <div className="flex h-40 w-24 -rotate-6 items-end rounded-md border border-white/15 bg-[#76513b] p-3 shadow-xl">
              <span className="font-heading text-sm font-bold text-white">
                Stories
                <br />
                to keep
              </span>
            </div>

            <div className="flex h-48 w-28 items-end rounded-md border border-white/20 bg-[#c49a72] p-3 shadow-2xl">
              <span className="font-heading text-base font-bold text-[#493126]">
                A good
                <br />
                read
              </span>
            </div>

            <div className="flex h-40 w-24 rotate-6 items-end rounded-md border border-white/15 bg-[#a77b59] p-3 shadow-xl">
              <span className="font-heading text-sm font-bold text-white">
                Find
                <br />
                wonder
              </span>
            </div>
          </div>

          <p className="relative z-10 mt-9 text-xs tracking-wide text-[#f5eee3]/60">
            A little something for every reader.
          </p>
        </aside>

        <div className="p-5 min-[521px]:p-8 min-[901px]:p-12">
          <header className="mb-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand min-[701px]:hidden">
              Welcome to Bookwell
            </p>

            <h1 className="mb-2 font-heading text-[1.8rem] font-bold leading-tight min-[521px]:text-3xl">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>

            <p className="text-[0.95rem] leading-6 text-text-muted">
              {mode === "login"
                ? "Sign in to manage your orders and saved books."
                : "Join Bookwell and keep your favourite reads close."}
            </p>
          </header>

          <div
            className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-[#f5eee3] p-1.5"
            role="tablist"
            aria-label="Account access"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`min-h-11 rounded-lg font-bold ${
                mode === "login"
                  ? "bg-white text-brand shadow-sm"
                  : "bg-transparent text-text-muted hover:text-text"
              }`}
              onClick={() => changeMode("login")}
            >
              Sign In
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`min-h-11 rounded-lg font-bold ${
                mode === "register"
                  ? "bg-white text-brand shadow-sm"
                  : "bg-transparent text-text-muted hover:text-text"
              }`}
              onClick={() => changeMode("register")}
            >
              Register
            </button>
          </div>

          <button
            className="flex min-h-[49px] w-full items-center justify-center gap-3 rounded-lg border border-[#e6d4bc] bg-white font-semibold text-text transition hover:bg-[#fff9f0] disabled:opacity-60"
            type="button"
            onClick={continueWithGoogle}
            disabled={loading || authenticating}
          >
            <span
              aria-hidden="true"
              className="grid size-6 place-items-center rounded-full border border-gray-200 font-bold text-[#4285f4]"
            >
              G
            </span>
            Continue with Google
          </button>

          <div
            className="my-5 flex items-center gap-3 text-xs text-text-muted"
            aria-hidden="true"
          >
            <span className="h-px flex-1 bg-[#e6d4bc]" />
            <span>or use your email</span>
            <span className="h-px flex-1 bg-[#e6d4bc]" />
          </div>

          <form onSubmit={submit}>
            <div className="grid gap-[18px]">
              {mode === "register" && (
                <div className="flex flex-col gap-2">
                  <label
                    className="text-sm font-semibold"
                    htmlFor="bw-auth-name"
                  >
                    Full name
                  </label>

                  <input
                    className={fieldClass}
                    id="bw-auth-name"
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label
                  className="text-sm font-semibold"
                  htmlFor="bw-auth-email"
                >
                  Email address
                </label>

                <input
                  className={fieldClass}
                  id="bw-auth-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={updateField}
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    className="text-sm font-semibold"
                    htmlFor="bw-auth-password"
                  >
                    Password
                  </label>

                  {mode === "login" && (
                    <Link
                      className="text-sm font-semibold text-brand hover:underline"
                      to="/auth/forgot-password"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>

                <input
                  className={fieldClass}
                  id="bw-auth-password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={updateField}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                  minLength={8}
                  maxLength={128}
                />
              </div>

              {mode === "register" && (
                <div className="flex flex-col gap-2">
                  <label
                    className="text-sm font-semibold"
                    htmlFor="bw-auth-confirm"
                  >
                    Confirm password
                  </label>

                  <input
                    className={fieldClass}
                    id="bw-auth-confirm"
                    name="confirmPassword"
                    type="password"
                    value={form.confirmPassword}
                    onChange={updateField}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                  />
                </div>
              )}
            </div>

            {error && (
              <p
                className="my-3.5 rounded bg-red-50 px-3 py-2.5 text-sm text-red-700"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              className="mt-6 min-h-[51px] w-full rounded-lg bg-brand font-bold tracking-wide text-white hover:bg-brand/90 disabled:cursor-wait disabled:opacity-60"
              type="submit"
              disabled={loading || authenticating}
            >
              {loading || authenticating
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            {mode === "login"
              ? "New to Bookwell? "
              : "Already have an account? "}

            <button
              className="bg-transparent font-bold text-brand"
              type="button"
              onClick={() =>
                changeMode(mode === "login" ? "register" : "login")
              }
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>

          {mode === "login" && (
            <p className="mt-4 text-center text-sm text-text-muted">
              Need to verify your email?{" "}
              <Link
                className="font-bold text-brand"
                to="/auth/verify"
              >
                Enter verification code
              </Link>
            </p>
          )}

          <p className="mt-6 border-t border-[#e6d4bc] pt-5 text-center text-xs leading-5 text-text-muted">
            By continuing, you agree to our store policies. Read our{" "}
            <Link className="text-brand" to="/privacy">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link className="text-brand" to="/terms">
              Terms &amp; Conditions
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}

export default Auth;