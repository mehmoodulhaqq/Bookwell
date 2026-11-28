
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  LockKeyhole,
  ShieldCheck,
  LogOut,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { supabase, isSupabaseConfigured } from "../services/supabase";

const OTP_LENGTH = 6;

function AccountSettings() {
  const {
    user,
    sendReauthenticationOtp,
    verifyEmailChangeOtp,
    updatePassword,
    refreshUser,
    logout,
    notify,
  } = useAuth();

  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [newEmail, setNewEmail] = useState(user?.email || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Email verification
  const [emailOtp, setEmailOtp] = useState("");
  const [emailChangePending, setEmailChangePending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");

  // Password verification
  const [reauthCode, setReauthCode] = useState("");
  const [reauthSent, setReauthSent] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [sendingReauth, setSendingReauth] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [emailMessage, setEmailMessage] = useState("");

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");

    if (!emailChangePending) {
      setNewEmail(user?.email || "");
    }
  }, [user, emailChangePending]);

  const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-text outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10";

  const labelClass = "mb-2 block text-sm font-semibold text-text";

  function cleanOtp(value) {
    return value.replace(/\D/g, "").slice(0, OTP_LENGTH);
  }

  // Update personal information
  async function handleProfileUpdate(event) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      notify("Your name must contain at least 2 characters.", "error");
      return;
    }

    if (!isSupabaseConfigured) {
      notify("Supabase authentication is not configured.", "error");
      return;
    }

    setSavingProfile(true);
    setProfileMessage("");

    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: trimmedName },
      });

      if (error) throw error;

      await api.get("/auth/me");
      await refreshUser();

      setProfileMessage("Your personal information has been updated.");
      notify("Profile updated successfully.");
    } catch (error) {
      notify(error.message || "Unable to update your profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  // Request an email change and show the OTP field
  async function handleEmailUpdate(event) {
    event.preventDefault();
    event.stopPropagation();

    if (savingEmail) return;

    const trimmedEmail = newEmail.trim().toLowerCase();

    if (!isSupabaseConfigured) {
      notify("Supabase authentication is not configured.", "error");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      notify("Please enter a valid email address.", "error");
      return;
    }

    if (trimmedEmail === email.toLowerCase()) {
      notify("Your new email is the same as your current email.", "error");
      return;
    }

    setSavingEmail(true);
    setEmailMessage("");

    try {
      const { error } = await supabase.auth.updateUser({
        email: trimmedEmail,
      });

      if (error) {
        throw error;
      }

      // Save the pending email and switch to the OTP form.
      setPendingEmail(trimmedEmail);
      setEmailOtp("");
      setEmailChangePending(true);

      setEmailMessage(
        `A verification code has been sent to ${trimmedEmail}.`
      );

      notify("Verification code sent successfully.");
    } catch (error) {
      setEmailMessage("");
      notify(
        error.message || "Unable to request an email change.",
        "error"
      );
    } finally {
      setSavingEmail(false);
    }
  }

  // Verify the email-change code
  async function handleEmailVerification(event) {
    event.preventDefault();
    event.stopPropagation();

    if (savingEmail) return;

    if (emailOtp.length !== OTP_LENGTH) {
      notify("Enter the valid 6-digit verification code.", "error");
      return;
    }

    setSavingEmail(true);
    setEmailMessage("");

    try {
      await verifyEmailChangeOtp(pendingEmail, emailOtp);

      const updatedUser = await refreshUser();

      if (!updatedUser) {
        throw new Error(
          "Email verification succeeded, but your profile could not be refreshed. Please sign in again."
        );
      }

      const confirmedEmail = updatedUser.email || pendingEmail;

      setEmail(confirmedEmail);
      setNewEmail(confirmedEmail);

      setEmailChangePending(false);
      setPendingEmail("");
      setEmailOtp("");

      setEmailMessage("Your email address has been changed successfully.");

      notify("Your email address has been updated successfully.");
    } catch (error) {
      notify(
        error.message ||
          "Unable to verify your email. Check the code and try again.",
        "error"
      );
    } finally {
      setSavingEmail(false);
    }
  }

  // Cancel pending email change
  function handleCancelEmailChange() {
    setEmailChangePending(false);
    setPendingEmail("");
    setEmailOtp("");
    setNewEmail(email);
    setEmailMessage("");
  }

  // Send password reauthentication code
  async function handleSendReauthenticationCode() {
    if (sendingReauth) return;

    setSendingReauth(true);

    try {
      await sendReauthenticationOtp();

      setReauthSent(true);
      setReauthCode("");

      notify("A 6-digit security code has been sent to your email.");
    } catch (error) {
      notify(
        error.message || "Unable to send the security verification code.",
        "error"
      );
    } finally {
      setSendingReauth(false);
    }
  }

  // Verify code and update password
  async function handlePasswordUpdate() {
    if (!isSupabaseConfigured) {
      notify("Supabase authentication is not configured.", "error");
      return;
    }

    if (!reauthSent) {
      notify("Please request a security verification code first.", "error");
      return;
    }

    if (reauthCode.length !== OTP_LENGTH) {
      notify("Enter the valid 6-digit security verification code.", "error");
      return;
    }

    if (!currentPassword.trim()) {
      notify("Please enter your current password.", "error");
      return;
    }

    if (password.length < 8) {
      notify("Your new password must contain at least 8 characters.", "error");
      return;
    }

    if (password !== confirmPassword) {
      notify("Your passwords do not match.", "error");
      return;
    }

    setSavingPassword(true);

    try {
      await updatePassword(password, reauthCode, currentPassword);

      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
      setReauthCode("");
      setReauthSent(false);

      notify("Your password has been changed successfully.");
    } catch (error) {
      notify(
        error.message ||
          "Unable to verify the code or change your password. Check the code and try again.",
        "error"
      );
    } finally {
      setSavingPassword(false);
    }
  }

  // Sign out
  async function handleLogout() {
    const confirmed = window.confirm(
      "Are you sure you want to sign out of your Bookwell account?"
    );

    if (!confirmed) return;

    setSigningOut(true);

    try {
      await logout();
      navigate("/auth", { replace: true });
    } catch (error) {
      notify(error.message || "Unable to sign out.", "error");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h2 className="text-xl font-bold text-text">Account Settings</h2>
        <p className="mt-1 text-sm leading-6 text-text-muted">
          Manage your personal information, login credentials, and account security.
        </p>
      </div>

      {/* Personal information */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 border-b border-gray-100 p-5 sm:px-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-light text-brand">
            <UserRound size={19} />
          </div>
          <div>
            <h3 className="font-bold text-text">Personal Information</h3>
            <p className="text-xs text-text-muted">
              Update your name and profile details.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-5 p-5 sm:p-6">
          <div>
            <label className={labelClass} htmlFor="account-name">
              Full Name
            </label>
            <input
              id="account-name"
              className={inputClass}
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your full name"
              minLength={2}
              maxLength={120}
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="account-email">
              Email Address
            </label>
            <input
              id="account-email"
              className={`${inputClass} cursor-not-allowed bg-gray-50`}
              type="email"
              value={email}
              readOnly
            />
            <p className="mt-2 text-xs text-text-muted">
              Manage your email address in the Email Address section below.
            </p>
          </div>

          {profileMessage && (
            <p
              className="flex items-center gap-2 text-sm text-green-700"
              role="status"
            >
              <CheckCircle2 size={16} />
              {profileMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile || name.trim() === (user?.name || "")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={16} />
            {savingProfile ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </section>

      {/* Email address */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 border-b border-gray-100 p-5 sm:px-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-light text-brand">
            <Mail size={19} />
          </div>
          <div>
            <h3 className="font-bold text-text">Email Address</h3>
            <p className="text-xs text-text-muted">
              Change the email associated with your account.
            </p>
          </div>
        </div>

        {!emailChangePending ? (
          <form
            onSubmit={handleEmailUpdate}
            className="space-y-5 p-5 sm:p-6"
            noValidate
          >
            <div className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-4">
              <div className="min-w-0">
                <p className="text-xs text-text-muted">Current email</p>
                <p className="mt-1 break-all text-sm font-semibold text-text">
                  {email}
                </p>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-green-700">
                <ShieldCheck size={15} />
                {user?.emailVerified ? "Verified" : "Unverified"}
              </span>
            </div>

            <div>
              <label className={labelClass} htmlFor="new-email">
                New Email Address
              </label>
              <input
                id="new-email"
                className={inputClass}
                type="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                placeholder="Enter your new email"
                autoComplete="email"
                required
              />
            </div>

            {emailMessage && (
              <p className="text-sm leading-6 text-text-muted" role="status">
                {emailMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={
                savingEmail ||
                newEmail.trim().toLowerCase() === email.toLowerCase()
              }
              className="rounded-lg border border-brand px-5 py-3 text-sm font-semibold text-brand transition hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingEmail ? "Sending Code..." : "Send Verification Code"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleEmailVerification}
            className="space-y-5 p-5 sm:p-6"
            noValidate
          >
            <div className="rounded-lg bg-gray-50 p-4 text-sm leading-6 text-text-muted">
              Enter the 6-digit verification code sent to your new email
              address: <strong>{pendingEmail}</strong>.
            </div>

            <div>
              <label className={labelClass} htmlFor="email-otp">
                Email Verification Code
              </label>

              <input
                id="email-otp"
                className={inputClass}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={OTP_LENGTH}
                pattern="[0-9]{6}"
                value={emailOtp}
                onChange={(event) => setEmailOtp(cleanOtp(event.target.value))}
                placeholder="Enter 6-digit code"
                required
              />
            </div>

            {emailMessage && (
              <p className="text-sm leading-6 text-text-muted" role="status">
                {emailMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingEmail || emailOtp.length !== OTP_LENGTH}
                className="rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingEmail ? "Verifying..." : "Verify Code & Update Email"}
              </button>

              <button
                type="button"
                onClick={handleCancelEmailChange}
                disabled={savingEmail}
                className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-semibold text-text-muted transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Password and security */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 border-b border-gray-100 p-5 sm:px-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-light text-brand">
            <LockKeyhole size={19} />
          </div>
          <div>
            <h3 className="font-bold text-text">Password & Security</h3>
            <p className="text-xs text-text-muted">
              Keep your Bookwell account secure.
            </p>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="rounded-lg bg-gray-50 p-4">
            <p className="text-sm leading-6 text-text-muted">
              Verify your identity before changing your password. We'll send a
              6-digit security code to your registered email address.
            </p>

            <button
              type="button"
              onClick={handleSendReauthenticationCode}
              disabled={sendingReauth || savingPassword}
              className="mt-3 rounded-lg border border-brand px-4 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand-light disabled:opacity-50"
            >
              {sendingReauth
                ? "Sending Code..."
                : reauthSent
                  ? "Send Another Code"
                  : "Send Security Code"}
            </button>
          </div>

          {reauthSent && (
            <div>
              <label className={labelClass} htmlFor="reauth-code">
                Security Verification Code
              </label>
              <input
                id="reauth-code"
                className={inputClass}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={OTP_LENGTH}
                pattern="[0-9]{6}"
                value={reauthCode}
                onChange={(event) => setReauthCode(cleanOtp(event.target.value))}
                placeholder="Enter 6-digit code"
                required
              />
            </div>
          )}

          <div>
            <label className={labelClass} htmlFor="current-password">
              Current Password
            </label>

            <input
              id="current-password"
              className={inputClass}
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="Enter your current password"
              autoComplete="current-password"
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="new-password">
              New Password
            </label>

            <div className="relative">
              <input
                id="new-password"
                className={`${inputClass} pr-12`}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter a new password"
                minLength={8}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <p className="mt-2 text-xs text-text-muted">
              Use at least 8 characters.
            </p>
          </div>

          <div>
            <label className={labelClass} htmlFor="confirm-password">
              Confirm New Password
            </label>

            <div className="relative">
              <input
                id="confirm-password"
                className={`${inputClass} pr-12`}
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm your new password"
                minLength={8}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePasswordUpdate}
            disabled={
              savingPassword ||
              !reauthSent ||
              reauthCode.length !== OTP_LENGTH ||
              !currentPassword.trim() ||
              !password ||
              !confirmPassword
            }
            className="rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingPassword
              ? "Verifying & Updating..."
              : "Verify Code & Change Password"}
          </button>
        </div>
      </section>

      {/* Sign out */}
      <section className="overflow-hidden rounded-xl border border-red-200 bg-white">
        <div className="flex items-center gap-3 p-5 sm:p-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600">
            <LogOut size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-text">Sign Out</h3>
            <p className="mt-1 text-xs leading-5 text-text-muted">
              Sign out of your Bookwell account on this device.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="shrink-0 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {signingOut ? "Signing out..." : "Log Out"}
          </button>
        </div>
      </section>
    </div>
  );
}

export default AccountSettings;
