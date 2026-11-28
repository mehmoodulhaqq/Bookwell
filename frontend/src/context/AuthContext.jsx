/* eslint-disable react-refresh/only-export-components -- Context provider and hook intentionally share this module. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, ApiError } from "../services/api";
import { isSupabaseConfigured, supabase } from "../services/supabase";

const AuthContext = createContext(null);
const AUTH_EVENT = "bookwell:auth-changed";
const OTP_LENGTH = 6;

const callbackUrl = () => window.location.origin + "/auth/callback";

function unwrapUser(data) {
  return data?.user || data?.data?.user || data?.data || null;
}

function toBookwellUser(authUser, profile = null) {
  if (!authUser) return null;

  const appMetadata = authUser.app_metadata || {};

  const roles = Array.isArray(profile?.roles)
    ? profile.roles
    : Array.isArray(appMetadata.roles)
      ? appMetadata.roles
      : appMetadata.role
        ? [appMetadata.role]
        : [];

  return {
    ...authUser,
    ...(profile || {}),
    authId: authUser.id,
    id: profile?.id || authUser.id,
    name:
      profile?.name ||
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      authUser.email ||
      "Reader",
    role:
      profile?.role ||
      (roles.includes("admin") ? "admin" : roles[0] || "customer"),
    roles,
    emailVerified: Boolean(
      authUser.email_confirmed_at || authUser.confirmed_at
    ),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setNotification({ message, type, id: Date.now() });
  }, []);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (isSupabaseConfigured) {
        const { data, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!data.session?.user) {
          setUser(null);
          return null;
        }

        const profileData = await api.get("/auth/me");
        const profile = unwrapUser(profileData);

        if (!profile) {
          throw new Error(
            "Your account profile could not be loaded from Bookwell."
          );
        }

        const currentUser = toBookwellUser(data.session.user, profile);
        setUser(currentUser);

        return currentUser;
      }

      const data = await api.get("/auth/me");
      const currentUser = unwrapUser(data);

      setUser(currentUser);

      return currentUser;
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 401 || err.status === 403)
      ) {
        setUser(null);
        setError(err.message);
        notify(err.message, "error");

        return null;
      }

      setError(err.message || "Could not check your sign-in status.");

      notify(
        err.message || "Could not check your sign-in status.",
        "error"
      );

      setUser(null);

      return null;
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const login = useCallback(
    async (credentials) => {
      setAuthenticating(true);
      setError("");

      try {
        if (isSupabaseConfigured) {
          const { error: authError } =
            await supabase.auth.signInWithPassword({
              email: credentials.email.trim(),
              password: credentials.password,
            });

          if (authError) throw authError;

          const nextUser = await refreshUser();

          if (!nextUser) {
            throw new Error(
              "Signed in, but Bookwell could not load your account profile."
            );
          }

          notify("You’re signed in. Welcome back to Bookwell.");

          window.dispatchEvent(new Event(AUTH_EVENT));

          return nextUser;
        }

        const data = await api.post("/auth/login", credentials);
        let nextUser = unwrapUser(data);

        if (!nextUser) nextUser = await refreshUser();
        else setUser(nextUser);

        if (!nextUser) {
          throw new Error(
            "Signed in, but the server did not return your account."
          );
        }

        notify("You’re signed in. Welcome back to Bookwell.");

        window.dispatchEvent(new Event(AUTH_EVENT));

        return nextUser;
      } catch (err) {
        setError(err.message || "Unable to sign in.");

        notify(err.message || "Unable to sign in.", "error");

        throw err;
      } finally {
        setAuthenticating(false);
      }
    },
    [refreshUser, notify]
  );

  const register = useCallback(
    async (details) => {
      setAuthenticating(true);
      setError("");

      try {
        if (isSupabaseConfigured) {
          const { data, error: authError } =
            await supabase.auth.signUp({
              email: details.email.trim(),
              password: details.password,
              options: {
                data: { full_name: details.name.trim() },
                emailRedirectTo: callbackUrl(),
              },
            });

          if (authError) throw authError;

          const nextUser = data.session?.user
            ? await refreshUser()
            : null;

          if (data.session && !nextUser) {
            throw new Error(
              "Your Supabase sign-in worked, but Bookwell could not load your profile. Check the backend Supabase settings and auth migration."
            );
          }

          setUser(nextUser);

          if (nextUser) {
            window.dispatchEvent(new Event(AUTH_EVENT));
            notify("Your Bookwell account is ready.");
          }

          return {
            user: nextUser,
            needsEmailConfirmation: !data.session,
          };
        }

        const data = await api.post("/auth/register", details);
        let nextUser = unwrapUser(data);

        if (!nextUser) nextUser = await refreshUser();
        else setUser(nextUser);

        if (nextUser) {
          window.dispatchEvent(new Event(AUTH_EVENT));
          notify("Your Bookwell account is ready.");
        }

        return {
          user: nextUser,
          needsEmailConfirmation: false,
        };
      } catch (err) {
        setError(err.message || "Unable to create your account.");

        notify(err.message || "Unable to create your account.", "error");

        throw err;
      } finally {
        setAuthenticating(false);
      }
    },
    [refreshUser, notify]
  );

  const signInWithGoogle = useCallback(
    async (returnTo = "/account") => {
      if (!isSupabaseConfigured) {
        throw new Error(
          "Google sign-in will be available after Supabase is configured."
        );
      }

      try {
        sessionStorage.setItem(
          "bookwell:auth-return-to",
          returnTo.startsWith("/") ? returnTo : "/account"
        );

        const { error: authError } =
          await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: callbackUrl() },
          });

        if (authError) throw authError;
      } catch (err) {
        setError(err.message || "Unable to start Google sign-in.");

        notify(err.message || "Unable to start Google sign-in.", "error");

        throw err;
      }
    },
    [notify]
  );

  // Resend the signup verification OTP.
  const resendSignupConfirmation = useCallback(async (email) => {
    if (!isSupabaseConfigured) {
      throw new Error(
        "Email verification will be available after Supabase is configured."
      );
    }

    const { error: authError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: callbackUrl() },
    });

    if (authError) throw authError;
  }, []);

  // Verify the OTP entered after signup.
  const verifySignupOtp = useCallback(
    async (email, token) => {
      if (!isSupabaseConfigured) {
        throw new Error("Supabase authentication is not configured.");
      }

      const { data, error: authError } =
        await supabase.auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: "signup",
        });

      if (authError) throw authError;

      const nextUser = await refreshUser();

      if (!nextUser) {
        throw new Error(
          "Your email was verified, but Bookwell could not load your account."
        );
      }

      window.dispatchEvent(new Event(AUTH_EVENT));

      return { data, user: nextUser };
    },
    [refreshUser]
  );

  // Request a password-recovery OTP.
  const requestPasswordReset = useCallback(async (email) => {
    if (!isSupabaseConfigured) {
      throw new Error(
        "Password reset will be available after Supabase is configured."
      );
    }

    const { error: authError } =
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + "/auth/reset-password",
      });

    if (authError) throw authError;
  }, []);

  // Verify the recovery OTP before allowing a password reset.
  const verifyRecoveryOtp = useCallback(async (email, token) => {
    if (!isSupabaseConfigured) {
      throw new Error("Supabase authentication is not configured.");
    }

    const { data, error: authError } =
      await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: "recovery",
      });

    if (authError) throw authError;

    return data;
  }, []);

  // Verify an email-change OTP.
  const verifyEmailChangeOtp = useCallback(
    async (email, token) => {
      if (!isSupabaseConfigured) {
        throw new Error("Supabase authentication is not configured.");
      }

      const cleanToken = token.trim();

      if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(cleanToken)) {
        throw new Error(
          `The email verification code must contain exactly ${OTP_LENGTH} digits.`
        );
      }

      const { data, error: authError } =
        await supabase.auth.verifyOtp({
          email: email.trim(),
          token: cleanToken,
          type: "email_change",
        });

      if (authError) throw authError;

      return data;
    },
    []
  );

  // Send the reauthentication nonce required for a secure password change.
  const sendReauthenticationOtp = useCallback(async () => {
    if (!isSupabaseConfigured) {
      throw new Error("Supabase authentication is not configured.");
    }

    const { error: authError } = await supabase.auth.reauthenticate();

    if (authError) throw authError;
  }, []);

  // Update password using the optional reauthentication nonce
  // and optional current password.
  const updatePassword = useCallback(
    async (password, nonce = null, currentPassword = "") => {
      if (!isSupabaseConfigured) {
        throw new Error(
          "Password updates will be available after Supabase is configured."
        );
      }

      if (
        nonce &&
        !new RegExp(`^\\d{${OTP_LENGTH}}$`).test(nonce.trim())
      ) {
        throw new Error(
          `The security verification code must contain exactly ${OTP_LENGTH} digits.`
        );
      }

      const attributes = { password };

      if (currentPassword.trim()) {
        attributes.current_password = currentPassword;
      }

      if (nonce) {
        attributes.nonce = nonce.trim();
      }

      const { error: authError } =
        await supabase.auth.updateUser(attributes);

      if (authError) throw authError;

      const nextUser = await refreshUser();

      if (!nextUser) {
        throw new Error(
          "Your password was updated, but your Bookwell profile could not be reloaded."
        );
      }

      return nextUser;
    },
    [refreshUser]
  );

  const logout = useCallback(async () => {
    setError("");

    try {
      if (isSupabaseConfigured) {
        const { error: authError } = await supabase.auth.signOut();

        if (authError) throw authError;
      } else {
        await api.post("/auth/logout");
      }
    } catch (err) {
      setError(err.message || "Could not sign out.");

      throw err;
    } finally {
      setUser(null);

      window.dispatchEvent(new Event(AUTH_EVENT));

      notify("You have been signed out.");
    }
  }, [notify]);


useEffect(() => {
  if (isSupabaseConfigured) {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (!session?.user) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Update the existing user without resetting the application.
      setUser((current) =>
        current?.authId === session.user.id
          ? toBookwellUser(session.user, current)
          : current
      );

      window.dispatchEvent(new Event(AUTH_EVENT));

      // Only load the full Bookwell profile during initial
      // authentication and a new sign-in.
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        window.setTimeout(() => {
          if (active) refreshUser();
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }

  refreshUser();

  function handleAuthChanged() {
    refreshUser();
  }

  window.addEventListener(AUTH_EVENT, handleAuthChanged);

  return () =>
    window.removeEventListener(AUTH_EVENT, handleAuthChanged);
}, [refreshUser]);


  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      authenticating,
      error,
      login,
      register,
      signInWithGoogle,
      resendSignupConfirmation,
      verifySignupOtp,
      requestPasswordReset,
      verifyRecoveryOtp,
      verifyEmailChangeOtp,
      sendReauthenticationOtp,
      updatePassword,
      logout,
      refreshUser,
      supabaseEnabled: isSupabaseConfigured,
      notify,
    }),
    [
      user,
      loading,
      authenticating,
      error,
      login,
      register,
      signInWithGoogle,
      resendSignupConfirmation,
      verifySignupOtp,
      requestPasswordReset,
      verifyRecoveryOtp,
      verifyEmailChangeOtp,
      sendReauthenticationOtp,
      updatePassword,
      logout,
      refreshUser,
      notify,
    ]
  );

  useEffect(() => {
    if (!notification) return undefined;

    const timer = window.setTimeout(
      () => setNotification(null),
      4500
    );

    return () => window.clearTimeout(timer);
  }, [notification]);

  return (
    <AuthContext.Provider value={value}>
      {children}

      {notification && (
        <div
          className={
            "fixed bottom-5 right-5 z-[100] flex max-w-[min(92vw,420px)] items-start gap-3 rounded-lg border px-4 py-3 shadow-xl " +
            (notification.type === "error"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-green-200 bg-green-50 text-green-900")
          }
          role={notification.type === "error" ? "alert" : "status"}
          aria-live={
            notification.type === "error" ? "assertive" : "polite"
          }
        >
          <span className="text-sm font-medium">
            {notification.message}
          </span>

          <button
            className="ml-auto text-lg leading-5 opacity-70 hover:opacity-100"
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            ×
          </button>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}