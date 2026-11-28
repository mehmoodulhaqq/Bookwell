import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase, isSupabaseConfigured } from "../services/supabase";

function FlowShell({ eyebrow, title, children }) {
  return (
    <main className="mx-auto grid min-h-[65vh] w-full max-w-[560px] place-items-center px-4 py-10">
      <section className="w-full rounded-2xl border border-[#e6d4bc] bg-white p-6 shadow-[0_18px_55px_rgba(73,49,38,0.1)] min-[521px]:p-10">
        <Link
          to="/"
          className="font-heading text-2xl font-bold tracking-tight text-text"
        >
          Book<span className="text-brand">well</span>
        </Link>

        {eyebrow && (
          <p className="mt-9 text-xs font-bold uppercase tracking-[0.16em] text-brand">
            {eyebrow}
          </p>
        )}

        <h1 className="mt-2 font-heading text-3xl font-bold leading-tight">
          {title}
        </h1>

        {children}
      </section>
    </main>
  );
}

function FlowNotice({ children, error = false }) {
  return (
    <p
      className={
        error
          ? "mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800"
          : "mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-800"
      }
      role={error ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

const fieldClass =
  "min-h-12 w-full rounded-lg border border-[#e6d4bc] bg-[#fff9f0] px-3.5 py-3 text-text focus:border-brand focus:outline-2 focus:outline-brand/20";

const buttonClass =
  "min-h-12 rounded-lg bg-brand px-4 font-bold text-white hover:bg-brand/90 disabled:cursor-wait disabled:opacity-60";

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

// --------------------------------------------------
// SIGNUP EMAIL VERIFICATION
// --------------------------------------------------

export function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    resendSignupConfirmation,
    refreshUser,
    supabaseEnabled,
  } = useAuth();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function verify(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    const cleanEmail = normalizeEmail(email);
    const cleanToken = token.trim();

    if (!/^\d{6}$/.test(cleanToken)) {
      setError("Enter the six-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: "email",
      });

      if (verifyError) throw verifyError;

      await refreshUser();

      setMessage("Your email has been verified successfully.");

      navigate("/account", { replace: true });
    } catch (err) {
      setError(
        err.message || "Verification failed. Check your code and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resend(event) {
    event.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      await resendSignupConfirmation(normalizeEmail(email));

      setMessage(
        "A new six-digit verification code has been sent to your email."
      );

      setToken("");
    } catch (err) {
      setError(
        err.message || "Could not send a verification code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <FlowShell eyebrow="One quick step" title="Verify your email">
      <p className="mt-4 leading-7 text-text-muted">
        Enter the six-digit code we sent to your email address to confirm your
        Bookwell account.
      </p>

      {supabaseEnabled ? (
        <form className="mt-6 grid gap-4" onSubmit={verify}>
          <label className="grid gap-2 text-sm font-semibold" htmlFor="verify-email">
            Email address

            <input
              className={fieldClass}
              id="verify-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold" htmlFor="signup-otp">
            Six-digit verification code

            <input
              className={fieldClass}
              id="signup-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={token}
              onChange={(event) =>
                setToken(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
              minLength={6}
              maxLength={6}
            />
          </label>

          {error && <FlowNotice error>{error}</FlowNotice>}

          <button
            className={buttonClass}
            type="submit"
            disabled={loading}
          >
            {loading ? "Verifying..." : "Verify email"}
          </button>
        </form>
      ) : (
        <FlowNotice error>
          Supabase credentials are not connected yet. Email verification will
          work after configuration.
        </FlowNotice>
      )}

      {message && <FlowNotice>{message}</FlowNotice>}

      <button
        type="button"
        className="mt-4 text-sm font-bold text-brand hover:underline disabled:opacity-50"
        onClick={resend}
        disabled={loading || !supabaseEnabled || !email.trim()}
      >
        Resend verification code
      </button>

      <p className="mt-6 text-sm text-text-muted">
        <Link className="font-bold text-brand hover:underline" to="/auth">
          Return to sign in
        </Link>
      </p>
    </FlowShell>
  );
}

// --------------------------------------------------
// PASSWORD RESET: REQUEST CODE AND SET NEW PASSWORD
// --------------------------------------------------

export function ForgotPassword() {
  const navigate = useNavigate();

  const {
    requestPasswordReset,
    updatePassword,
    refreshUser,
    supabaseEnabled,
  } = useAuth();

  const [step, setStep] = useState("email");

  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function requestCode(event) {
    event.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      await requestPasswordReset(normalizeEmail(email));

      setStep("reset");

      setMessage(
        "If an account uses this email address, a password-reset code will arrive shortly."
      );
    } catch (err) {
      setError(
        err.message || "Could not send a password-reset code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(token.trim())) {
      setError("Enter the six-digit code sent to your email.");
      return;
    }

    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }

    if (password !== confirmation) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: normalizeEmail(email),
        token: token.trim(),
        type: "recovery",
      });

      if (verifyError) throw verifyError;

      await updatePassword(password);
      await refreshUser();

      setStep("done");
      setPassword("");
      setConfirmation("");
      setToken("");
      setMessage("Your password has been updated successfully.");
    } catch (err) {
      setError(
        err.message ||
          "Could not reset your password. Check the code and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    setError("");
    setMessage("");
    setLoading(true);

    try {
      await requestPasswordReset(normalizeEmail(email));

      setMessage("A new password-reset code has been requested.");
      setToken("");
    } catch (err) {
      setError(
        err.message || "Could not resend the code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <FlowShell
      eyebrow="Account help"
      title={
        step === "email"
          ? "Reset your password"
          : step === "reset"
            ? "Enter your reset code"
            : "Password updated"
      }
    >
      {step === "email" && (
        <>
          <p className="mt-4 leading-7 text-text-muted">
            Enter the email address connected to your Bookwell account. We'll
            send you a six-digit password-reset code.
          </p>

          {supabaseEnabled ? (
            <form className="mt-6 grid gap-4" onSubmit={requestCode}>
              <label className="grid gap-2 text-sm font-semibold" htmlFor="reset-email">
                Email address

                <input
                  className={fieldClass}
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  maxLength={254}
                />
              </label>

              {error && <FlowNotice error>{error}</FlowNotice>}

              <button
                className={buttonClass}
                type="submit"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send reset code"}
              </button>
            </form>
          ) : (
            <FlowNotice error>
              Supabase credentials are not connected yet. Password reset will
              be available after configuration.
            </FlowNotice>
          )}
        </>
      )}

      {step === "reset" && (
        <>
          <p className="mt-4 leading-7 text-text-muted">
            Enter the six-digit code sent to{" "}
            <strong>{email}</strong>, then choose your new password.
          </p>

          <form className="mt-6 grid gap-4" onSubmit={resetPassword}>
            <label className="grid gap-2 text-sm font-semibold" htmlFor="reset-otp">
              Six-digit reset code

              <input
                className={fieldClass}
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                value={token}
                onChange={(event) =>
                  setToken(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
                minLength={6}
                maxLength={6}
              />
            </label>

            <label className="grid gap-2 text-sm font-semibold" htmlFor="new-password">
              New password

              <input
                className={fieldClass}
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                maxLength={128}
              />
            </label>

            <label className="grid gap-2 text-sm font-semibold" htmlFor="confirm-new-password">
              Confirm new password

              <input
                className={fieldClass}
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                required
                minLength={8}
                maxLength={128}
              />
            </label>

            {error && <FlowNotice error>{error}</FlowNotice>}

            <button
              className={buttonClass}
              type="submit"
              disabled={loading}
            >
              {loading ? "Updating..." : "Verify code and update password"}
            </button>
          </form>

          <button
            type="button"
            className="mt-4 text-sm font-bold text-brand hover:underline disabled:opacity-50"
            onClick={resendCode}
            disabled={loading}
          >
            Resend reset code
          </button>

          <button
            type="button"
            className="ml-4 text-sm text-text-muted hover:underline"
            onClick={() => {
              setStep("email");
              setError("");
              setMessage("");
              setToken("");
            }}
          >
            Change email
          </button>
        </>
      )}

      {step === "done" && (
        <>
          <FlowNotice>{message}</FlowNotice>

          <button
            type="button"
            className={`${buttonClass} mt-6 w-full`}
            onClick={() => navigate("/auth", { replace: true })}
          >
            Return to sign in
          </button>
        </>
      )}

      {message && step !== "done" && <FlowNotice>{message}</FlowNotice>}

      <p className="mt-6 text-sm text-text-muted">
        <Link className="font-bold text-brand hover:underline" to="/auth">
          Return to sign in
        </Link>
      </p>
    </FlowShell>
  );
}

// --------------------------------------------------
// LEGACY RESET ROUTE
// Kept for existing recovery sessions and old links.
// --------------------------------------------------

export function ResetPassword() {
  const {
    loading: authLoading,
    user,
    updatePassword,
    supabaseEnabled,
  } = useAuth();

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }

    if (password !== confirmation) {
      setError("Your passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      await updatePassword(password);

      setMessage(
        "Your password has been updated. You can now continue to your account."
      );

      setPassword("");
      setConfirmation("");
    } catch (err) {
      setError(
        err.message ||
          "Could not update your password. Request a new reset code and try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <FlowShell eyebrow="Secure account access" title="Choose a new password">
      {!supabaseEnabled ? (
        <FlowNotice error>
          Supabase credentials are not connected yet. Password reset will be
          available after configuration.
        </FlowNotice>
      ) : authLoading ? (
        <p className="mt-4 text-text-muted" role="status">
          Checking your account...
        </p>
      ) : !user ? (
        <>
          <FlowNotice error>
            This password-reset session is invalid or has expired. Request a
            fresh reset code to continue.
          </FlowNotice>

          <Link
            className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-brand px-5 font-bold text-white"
            to="/auth/forgot-password"
          >
            Request a new reset code
          </Link>
        </>
      ) : message ? (
        <>
          <FlowNotice>{message}</FlowNotice>

          <Link
            className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-brand px-5 font-bold text-white"
            to="/account"
          >
            Continue to your account
          </Link>
        </>
      ) : (
        <form className="mt-6 grid gap-4" onSubmit={submit}>
          <label className="grid gap-2 text-sm font-semibold" htmlFor="legacy-new-password">
            New password

            <input
              className={fieldClass}
              id="legacy-new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold" htmlFor="legacy-confirm-password">
            Confirm new password

            <input
              className={fieldClass}
              id="legacy-confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
              minLength={8}
              maxLength={128}
            />
          </label>

          {error && <FlowNotice error>{error}</FlowNotice>}

          <button
            className={buttonClass}
            type="submit"
            disabled={saving}
          >
            {saving ? "Updating..." : "Save new password"}
          </button>
        </form>
      )}
    </FlowShell>
  );
}

// --------------------------------------------------
// AUTH CALLBACK
// Kept for Google OAuth and existing callback routes.
// --------------------------------------------------



export function AuthCallback() {
  const navigate = useNavigate();

  const {
    loading: authLoading,
    user,
    error: authError,
    refreshUser,
    notify,
    logout,
  } = useAuth();

  const [error, setError] = useState("");
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || authLoading || checkingAdmin || error) {
      return;
    }

    const urlError = new URLSearchParams(
      window.location.search
    ).get("error_description");

    if (urlError) {
      setError(urlError.replaceAll("+", " "));
      return;
    }

    if (authError && !user) {
      setError(authError);
      return;
    }

    if (!user) return;

    async function completeSignIn() {
      const destination =
        sessionStorage.getItem("bookwell:auth-return-to") || "/account";

      sessionStorage.removeItem("bookwell:auth-return-to");

      if (destination === "/admin") {
        const roles = Array.isArray(user.roles) ? user.roles : [];
        const isAdmin =
          user.role === "admin" || roles.includes("admin");

        if (!isAdmin) {
          setCheckingAdmin(true);

          try {
            await logout();
          } catch {
            // The account will still be denied admin access.
          }

          setError(
            "This Google account does not have administrator access."
          );
          setCheckingAdmin(false);
          return;
        }
      }

      notify(
        user.emailVerified
          ? "Your email is verified and you’re signed in."
          : "You’re signed in to Bookwell."
      );

      navigate(
        destination.startsWith("/") ? destination : "/account",
        { replace: true }
      );
    }

    completeSignIn();
  }, [
    authLoading,
    user,
    authError,
    navigate,
    notify,
    logout,
    checkingAdmin,
    error,
  ]);

  useEffect(() => {
    if (isSupabaseConfigured) {
      refreshUser();
    }
  }, [refreshUser]);

  return (
    <FlowShell
      eyebrow="Finishing sign in"
      title={
        error
          ? "We couldn’t complete sign in"
          : "Connecting your account"
      }
    >
      {!isSupabaseConfigured ? (
        <FlowNotice error>
          Supabase credentials are not connected yet.
        </FlowNotice>
      ) : error ? (
        <>
          <FlowNotice error>{error}</FlowNotice>

          <Link
            className="mt-5 inline-flex font-bold text-brand"
            to="/admin/login"
          >
            Return to admin login
          </Link>
        </>
      ) : (
        <p className="mt-4 text-text-muted" role="status">
          Your Google account is being connected securely. This should only
          take a moment...
        </p>
      )}
    </FlowShell>
  );
}
