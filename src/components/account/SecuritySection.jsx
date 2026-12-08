import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import apiClient, { ENDPOINTS } from "../../utils/client";
import { focusRing } from "../../utils/theme";
import { extractDrfErrors } from "./accountUtils";



function validatePasswordRules(password) {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  if (!/[\W_]/.test(password)) {
    return "Password must contain at least one special character.";
  }
  return null;
}

export default function SecuritySection({ userId, userEmail, onLogout, showToast }) {
  const [securityData, setSecurityData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleFieldChange = (field) => (e) => {
    setSecurityData((prev) => ({ ...prev, [field]: e.target.value }));
    if (passwordError) setPasswordError("");
    if (passwordSuccess) setPasswordSuccess("");
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!securityData.currentPassword) {
      const msg = "Please enter your current password.";
      setPasswordError(msg);
      showToast(msg, "error");
      return;
    }

    const strengthError = validatePasswordRules(securityData.newPassword);
    if (strengthError) {
      setPasswordError(strengthError);
      showToast(strengthError, "error");
      return;
    }

    if (securityData.newPassword !== securityData.confirmPassword) {
      const msg = "New passwords do not match.";
      setPasswordError(msg);
      showToast(msg, "error");
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await apiClient.patch(ENDPOINTS.UPDATE_PASSWORD(userId), {
        old_password: securityData.currentPassword,
        password: securityData.newPassword,
        confirm_password: securityData.confirmPassword,
      });

      const successMsg =
        res?.data?.message || "Your password was updated successfully.";

      setSecurityData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordSuccess(successMsg);
      showToast(successMsg, "success");
    } catch (err) {
      const { generalError } = extractDrfErrors(
        err,
        "Password update failed. Please verify your current password and try again."
      );
      setPasswordError(generalError);
      showToast(generalError, "error");
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-8 shadow-md">
      <div className="border-b border-white/10 pb-5">
        <h3 className="font-display text-2xl font-bold text-white">
          Security &amp; Credentials
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-white/60">
          Rotate your password regularly. Passwords require 8+ characters, uppercase, lowercase, a
          number, and a special character.
        </p>
      </div>

      {/* Password Update Form */}
      <form onSubmit={handleUpdatePassword} className="mt-6 space-y-5 max-w-xl">
        {passwordError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-400"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}

        {passwordSuccess && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-400"
          >
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="current-password"
            className="block text-xs font-semibold mb-2 text-white/70"
          >
            Current Password
          </label>
          <div className="relative">
            <input
              id="current-password"
              type={showCurrentPass ? "text" : "password"}
              required
              autoComplete="current-password"
              value={securityData.currentPassword}
              onChange={handleFieldChange("currentPassword")}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] pl-4 pr-11 py-3 text-sm font-medium text-white focus:border-[#FFB400] focus:outline-none"
            />
            <button
              type="button"
              aria-label={showCurrentPass ? "Hide password" : "Show password"}
              onClick={() => setShowCurrentPass((prev) => !prev)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
            >
              {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="new-password"
            className="block text-xs font-semibold mb-2 text-white/70"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showNewPass ? "text" : "password"}
              required
              autoComplete="new-password"
              value={securityData.newPassword}
              onChange={handleFieldChange("newPassword")}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] pl-4 pr-11 py-3 text-sm font-medium text-white focus:border-[#FFB400] focus:outline-none"
            />
            <button
              type="button"
              aria-label={showNewPass ? "Hide password" : "Show password"}
              onClick={() => setShowNewPass((prev) => !prev)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
            >
              {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="confirm-new-password"
            className="block text-xs font-semibold mb-2 text-white/70"
          >
            Confirm New Password
          </label>
          <div className="relative">
            <input
              id="confirm-new-password"
              type={showConfirmPass ? "text" : "password"}
              required
              autoComplete="new-password"
              value={securityData.confirmPassword}
              onChange={handleFieldChange("confirmPassword")}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] pl-4 pr-11 py-3 text-sm font-medium text-white focus:border-[#FFB400] focus:outline-none"
            />
            <button
              type="button"
              aria-label={showConfirmPass ? "Hide password" : "Show password"}
              onClick={() => setShowConfirmPass((prev) => !prev)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
            >
              {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSavingPassword}
          className={`inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-6 py-3 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 hover:scale-[1.02] shadow-md shadow-[#FFB400]/20 disabled:opacity-50 cursor-pointer ${focusRing}`}
        >
          {isSavingPassword ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>Updating Password...</span>
            </>
          ) : (
            <>
              <Lock size={15} />
              <span>Update Password</span>
            </>
          )}
        </button>
      </form>

    </article>
  );
}
