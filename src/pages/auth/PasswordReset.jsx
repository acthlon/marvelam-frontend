import React, { useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router";
import apiClient, { ENDPOINTS } from "../../utils/client";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Scissors,
  Check,
  KeyRound,
} from "lucide-react";


export default function PasswordReset() {
  const navigate = useNavigate();
  const location = useLocation();
  const { userId, token } = useParams();

  // Form State
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Input change handler
  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previousFormData) => ({
      ...previousFormData,
      [name]: value,
    }));
    if (errorMsg) setErrorMsg("");
  };

  // Real-time validations
  const isPasswordLengthValid = formData.password.length >= 9;
  const doPasswordsMatch =
    formData.confirmPassword.length > 0 &&
    formData.password === formData.confirmPassword;

  // Form Submission
  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");

    // 1. Validate token & user existence in URL
    if (!userId || !token) {
      setErrorMsg("Invalid or expired password reset link. Please request a new link.");
      return;
    }

    // 2. Client-side defensive validations
    if (!isPasswordLengthValid) {
      setErrorMsg("Password must be at least 9 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg("Passwords do not match. Please verify.");
      return;
    }

    setIsLoading(true);

    try {
      // 3. Submit new credentials to backend endpoint
      await apiClient.post(
        ENDPOINTS.PASSWORD_RESET_CONFIRM(userId, token),
        {
          password: formData.password,
          confirm_password: formData.confirmPassword,
        }
      );

      setSuccessMsg("Password updated successfully! Redirecting to home page...");

      // 4. Automatically redirect to home page after brief confirmation
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (error) {
      console.error("Password update failed:", error);
      let errorText = "Unable to reset password. The link may have expired.";

      if (error.response?.data) {
        const responseData = error.response.data;
        if (typeof responseData === "string") {
          errorText = responseData;
        } else if (responseData.message) {
          errorText = responseData.message;
        } else if (responseData.detail) {
          errorText = responseData.detail;
        } else {
          const firstKey = Object.keys(responseData)[0];
          if (firstKey && Array.isArray(responseData[firstKey])) {
            errorText = `${firstKey}: ${responseData[firstKey][0]}`;
          } else if (firstKey) {
            errorText = `${firstKey}: ${JSON.stringify(responseData[firstKey])}`;
          }
        }
      }
      setErrorMsg(errorText);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between font-sans w-full overflow-x-hidden bg-[#0A0A0A] text-white">

      {/* Main Centered Reset Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 relative z-10">
        {/* Subtle Ambient Radial Gold Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[380px] sm:h-[500px] w-[380px] sm:w-[500px] rounded-full bg-[#FFB400]/8 blur-[120px]"
        />

        <div className="w-full max-w-[440px] mx-auto">
          <div className="rounded-2xl sm:rounded-3xl border border-white/10 p-6 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-xl bg-[#141414]/95 transition-all duration-300">
            {/* Header Badge & Title */}
            <div className="text-center mb-7 sm:mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#141414] to-[#252525] border-2 border-[#FFB400] shadow-[0_0_20px_rgba(255,180,0,0.35)] mb-3 transition-transform hover:scale-105 duration-300">
                <KeyRound size={24} className="text-[#FFB400]" />
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                Set New Password
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-400">
                Choose a strong, secure password for your account
              </p>
            </div>

            {/* Error Message Alert */}
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/25 p-3 text-xs sm:text-sm text-red-500"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success Message Alert */}
            {successMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs sm:text-sm text-emerald-500 animate-fadeIn"
              >
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {/* New Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="reset-password"
                    className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-300"
                  >
                    New Password
                  </label>
                  {formData.password && (
                    <span
                      className={`text-[10px] flex items-center gap-1 ${
                        isPasswordLengthValid ? "text-emerald-500" : "text-neutral-400"
                      }`}
                    >
                      {isPasswordLengthValid ? <Check size={12} /> : null}
                      9+ characters
                    </span>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                    <Lock size={16} />
                  </div>
                  <input
                    id="reset-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 9 characters"
                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 sm:py-3.5 pl-10 pr-10 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((previousVisibility) => !previousVisibility)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-400 hover:text-[#FFB400] transition-colors p-1"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-300"
                  >
                    Confirm New Password
                  </label>
                  {formData.confirmPassword && (
                    <span
                      className={`text-[10px] flex items-center gap-1 ${
                        doPasswordsMatch ? "text-emerald-500" : "text-amber-500"
                      }`}
                    >
                      {doPasswordsMatch ? (
                        <>
                          <Check size={12} /> Passwords match
                        </>
                      ) : (
                        "Passwords do not match"
                      )}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                    <Lock size={16} />
                  </div>
                  <input
                    id="reset-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Repeat new password"
                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 sm:py-3.5 pl-10 pr-10 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowConfirmPassword((previousVisibility) => !previousVisibility)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-400 hover:text-[#FFB400] transition-colors p-1"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full border-2 border-[#0F0F0F] border-t-transparent animate-spin" />
                    <span>Updating password...</span>
                  </div>
                ) : (
                  <>
                    <span>Update Password</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Fallback to Request New Link */}
            <div className="mt-6 text-center">
              <Link
                to="/forgot-password"
                className="text-xs text-neutral-400 hover:text-[#FFB400] transition-colors"
              >
                Need a new reset link? Request one here
              </Link>
            </div>

            {/* Security Assurance Footer */}
            <div className="mt-5 pt-4 border-t border-dashed border-white/10 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-400">
              <ShieldCheck size={14} className="text-[#FFB400] shrink-0" />
              <span>256-bit SSL encrypted credentials</span>
            </div>
          </div>
        </div>
      </main>

      {/* Independent Minimal Footer */}
      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-400 z-20">
        <p>© {new Date().getFullYear()} Marvelam Apparel & Clothing. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-[#FFB400] transition-colors">
            Return to Store
          </Link>
          <Link to="/about" className="hover:text-[#FFB400] transition-colors">
            How Marvelam Works
          </Link>
          <Link to="/terms" className="hover:text-[#FFB400] transition-colors">
            Privacy & Terms
          </Link>
        </div>
      </footer>
    </div>
  );
}
