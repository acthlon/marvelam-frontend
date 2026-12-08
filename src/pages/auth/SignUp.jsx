import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import apiClient, { ENDPOINTS, setAuthSession } from "../../utils/client";
import { useCart } from "../../components/cart/CartContext";
import { formatCountdown } from "../../utils/formatCountDown"

import {
    User,
    Mail,
    Phone,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    Scissors,
    Check,
} from "lucide-react";



export default function SignUp() {
    const navigate = useNavigate();
    const location = useLocation();
    const { refreshCart } = useCart();

    // Form State
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        gender: "FEMALE",
        password: "",
        confirmPassword: "",
        agreeToTerms: false,
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [isRegistered, setIsRegistered] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [isResending, setIsResending] = useState(false);
    const [resendFeedback, setResendFeedback] = useState("");


    useEffect(() => {
        if (countdown <= 0) return;
        const intervalId = setInterval(() => {
            setCountdown((previousCountdown) => previousCountdown - 1);
        }, 1000);
        return () => clearInterval(intervalId);
    }, [countdown]);

    // Normalizes local numbers (e.g., 08123456789) to E.164 international format (+2349138913346)
    const normalizePhoneNumber = (rawPhoneNumber) => {
        if (!rawPhoneNumber) return "";
        const cleaned = rawPhoneNumber.trim().replace(/[\s\-\(\)]/g, "");
        if (cleaned.startsWith("+")) return cleaned;
        if (cleaned.startsWith("0")) return `+234${cleaned.slice(1)}`;
        if (cleaned.startsWith("234")) return `+${cleaned}`;
        return `+234${cleaned}`;
    };

    // Input change handler
    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;
        setFormData((previousFormData) => ({
            ...previousFormData,
            [name]: type === "checkbox" ? checked : value,
        }));
        if (errorMsg) setErrorMsg("");
    };

    // Real-time validations
    const isPasswordLengthValid = formData.password.length >= 8;
    const doPasswordsMatch =
        formData.confirmPassword.length > 0 &&
        formData.password === formData.confirmPassword;

    // Form Submission
    const handleSubmit = async (event) => {
        event.preventDefault();
        setErrorMsg("");

        // 1. Client-side defensive validations
        if (!formData.firstName.trim() || !formData.lastName.trim()) {
            setErrorMsg("Please enter both your first and last name.");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email.trim())) {
            setErrorMsg("Please enter a valid email address.");
            return;
        }

        if (!formData.phone.trim()) {
            setErrorMsg("Please enter your phone number.");
            return;
        }

        const formattedPhone = normalizePhoneNumber(formData.phone);
        if (formattedPhone.length < 11) {
            setErrorMsg("Please enter a valid phone number.");
            return;
        }

        if (!formData.gender) {
            setErrorMsg("Please select your gender.");
            return;
        }

        if (!isPasswordLengthValid) {
            setErrorMsg("Password must be at least 8 characters long.");
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setErrorMsg("Passwords do not match. Please verify.");
            return;
        }

        if (!formData.agreeToTerms) {
            setErrorMsg("Please accept the Terms of Service & Privacy Policy to proceed.");
            return;
        }

        setIsLoading(true);

        try {
            // 3. Register user with API
            await apiClient.post(ENDPOINTS.REGISTER, {
                email: formData.email.trim(),
                phone: formattedPhone,
                gender: formData.gender,
                first_name: formData.firstName.trim(),
                last_name: formData.lastName.trim(),
                password: formData.password,
                confirm_password: formData.confirmPassword,
            });

            // 4. Attempt auto-login immediately following registration
            try {
                const loginRes = await apiClient.post(ENDPOINTS.LOGIN, {
                    email: formData.email.trim(),
                    password: formData.password,
                });

                const loginData = loginRes.data || {};
                const accessToken =
                    loginData.access ||
                    loginData.access_token ||
                    loginData.token ||
                    loginData.tokens?.access ||
                    loginData.data?.access ||
                    loginData.data?.access_token;

                const refreshToken =
                    loginData.refresh ||
                    loginData.refresh_token ||
                    loginData.tokens?.refresh ||
                    loginData.data?.refresh ||
                    loginData.data?.refresh_token;

                if (accessToken) {
                    setAuthSession({
                        accessToken,
                        refreshToken,
                        email: formData.email.trim(),
                        userId:
                            loginData.user?.id ||
                            loginData.user_id ||
                            loginData.pk ||
                            loginData.id,
                        rememberMe: true,
                    });

                    await refreshCart();
                    localStorage.removeItem("guest_cart_id");

                    setSuccessMsg("Account created successfully! Welcome to Marvelam.");

                    setTimeout(() => {
                        const redirectTarget =
                            location.state?.from?.pathname ||
                            (typeof location.state?.from === "string" ? location.state.from : null) ||
                            "/";
                        navigate(redirectTarget, { replace: true });
                    }, 800);
                    return;
                }
            } catch (autoLoginErr) {
                console.info(
                    "Auto-login skipped (backend may require manual email activation):",
                    autoLoginErr?.message
                );
            }

            localStorage.setItem("mac_registered_email", formData.email.trim());
            setIsRegistered(true);
            setCountdown(60);
        } catch (error) {
            console.error("Sign up failed:", error);
            // 5. Fallback if backend requires email verification before login

            let errorText = "Registration failed. Please check the provided information.";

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


    const handleResendActivation = async () => {
        if (countdown > 0 || isResending) return;
        setIsResending(true);
        setResendFeedback("");
        try {
            // Dispatches activation resend request to backend
            await apiClient.post(ENDPOINTS.RESEND_VERIFY_EMAIL, {
                email: formData.email.trim(),
                resend_activation: true,
            });
            setResendFeedback("A fresh activation link has been dispatched to your inbox!");
            setCountdown(60);
        } catch (resendError) {
            // Fallback reassurance: ensures users don't panic if backend suppresses duplicate emails
            setResendFeedback("If this account requires activation, a new link has been dispatched.");
            setCountdown(60);
        } finally {
            setIsResending(false);
        }
    };




    return (
        <div
            className="min-h-screen flex flex-col justify-between font-sans transition-colors duration-300 w-full overflow-x-hidden bg-[#0A0A0A] text-white"
        >

            {/* Main Centered Sign-Up Card */}
            <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 relative z-10">
                {/* Subtle Ambient Radial Gold Glow */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] sm:h-[550px] w-[420px] sm:w-[550px] rounded-full bg-[#FFB400]/8 blur-[130px]"
                />

                <div className="w-full max-w-[480px] mx-auto">
                    <div className="rounded-2xl sm:rounded-3xl border border-white/10 p-6 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-xl bg-[#141414]/95 transition-all duration-300">
                        {isRegistered ? (
                            /* State 1: Confirmation View (Check Your Inbox) */
                            <div className="text-center py-4 sm:py-6 animate-fadeIn">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#FFB400]/10 border border-[#FFB400]/30 flex items-center justify-center text-[#FFB400] shadow-[0_0_20px_rgba(255,180,0,0.2)]">
                                    <Mail size={32} />
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 font-display">
                                    Check Your Inbox
                                </h2>
                                <p className="text-xs sm:text-sm text-neutral-400 mb-6 leading-relaxed max-w-sm mx-auto">
                                    We sent an activation link to <br />
                                    <span className="text-white font-semibold">{formData.email}</span>. <br />
                                    Click the link in your email to activate your account, then sign in.
                                </p>
                                <Link
                                    to="/login"
                                    state={{ ...location.state, email: formData.email.trim() }}
                                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 transition-all"
                                >
                                    <span>Proceed to Sign In</span>
                                    <ArrowRight size={16} />
                                </Link>
                                <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
                                    {/* Feedback Toast */}
                                    {resendFeedback && (
                                        <div
                                            role="status"
                                            className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-2.5 px-3 rounded-xl animate-fadeIn"
                                        >
                                            <CheckCircle2 size={14} className="shrink-0" />
                                            <span>{resendFeedback}</span>
                                        </div>
                                    )}
                                    {/* Dynamic Timer / Action Line */}
                                    <div className="text-xs text-neutral-400 flex flex-col sm:flex-row items-center justify-center gap-1.5">
                                        <span>Didn't receive the email?</span>
                                        {countdown > 0 ? (
                                            /* ACTIVE COOLDOWN STATE */
                                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-neutral-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md text-[11px]">
                                                <span>Resend in</span>
                                                <span className="text-[#FFB400]">{formatCountdown(countdown)}</span>
                                            </span>
                                        ) : (
                                            /* READY STATE */
                                            <button
                                                type="button"
                                                disabled={isResending}
                                                onClick={handleResendActivation}
                                                className="text-[#FFB400] font-semibold hover:underline cursor-pointer disabled:opacity-50 transition-colors"
                                            >
                                                {isResending ? "Sending..." : "Resend Activation Link"}
                                            </button>
                                        )}
                                    </div>
                                    {/* Edit Details Escape Hatch */}
                                    <div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsRegistered(false);
                                                setResendFeedback("");
                                            }}
                                            className="text-[11px] text-neutral-500 hover:text-neutral-300 underline underline-offset-2 transition-colors cursor-pointer"
                                        >
                                            Mistyped your email or details? Edit form
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Header Badge & Title */}
                                <div className="text-center mb-6 sm:mb-7">
                                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#141414] to-[#252525] border-2 border-[#FFB400] shadow-[0_0_20px_rgba(255,180,0,0.35)] mb-3 transition-transform hover:scale-105 duration-300">
                                        <span className="font-display text-2xl font-bold tracking-tight text-[#FFB400]">
                                            MAC
                                        </span>
                                    </div>
                                    <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                                        Create Account
                                    </h1>
                                    <p className="mt-1.5 text-xs sm:text-sm text-neutral-400">
                                        Join Marvelam for bespoke tailoring & premium fabrics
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
                                        className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs sm:text-sm text-emerald-500"
                                    >
                                        <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                                        <span>{successMsg}</span>
                                    </div>
                                )}

                                {/* Registration Form */}
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {/* First & Last Name */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-3">
                                        <div>
                                            <label
                                                htmlFor="firstName"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                            >
                                                First Name
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                                    <User size={16} />
                                                </div>
                                                <input
                                                    id="firstName"
                                                    name="firstName"
                                                    type="text"
                                                    autoComplete="given-name"
                                                    required
                                                    value={formData.firstName}
                                                    onChange={handleChange}
                                                    placeholder="First name"
                                                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 pl-10 pr-3 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="lastName"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                            >
                                                Last Name
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                                    <User size={16} />
                                                </div>
                                                <input
                                                    id="lastName"
                                                    name="lastName"
                                                    type="text"
                                                    autoComplete="family-name"
                                                    required
                                                    value={formData.lastName}
                                                    onChange={handleChange}
                                                    placeholder="Last name"
                                                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 pl-10 pr-3 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Email Address */}
                                    <div>
                                        <label
                                            htmlFor="signup-email"
                                            className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                        >
                                            Email Address
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                                <Mail size={16} />
                                            </div>
                                            <input
                                                id="signup-email"
                                                name="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                                value={formData.email}
                                                onChange={handleChange}
                                                placeholder="name@email.com"
                                                className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 pl-10 pr-3 sm:pr-4 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                                            />
                                        </div>
                                    </div>

                                    {/* Phone Number & Gender */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-3">
                                        <div>
                                            <label
                                                htmlFor="signup-phone"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                            >
                                                Phone Number
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                                    <Phone size={16} />
                                                </div>
                                                <input
                                                    id="signup-phone"
                                                    name="phone"
                                                    type="tel"
                                                    autoComplete="tel"
                                                    required
                                                    value={formData.phone}
                                                    onChange={handleChange}
                                                    placeholder="081 234 5678"
                                                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 pl-10 pr-3 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="signup-gender"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                            >
                                                Gender
                                            </label>
                                            <div className="relative">
                                                <select
                                                    id="signup-gender"
                                                    name="gender"
                                                    required
                                                    value={formData.gender}
                                                    onChange={handleChange}
                                                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 px-3.5 text-xs sm:text-sm text-white outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400] cursor-pointer"
                                                >
                                                    <option value="FEMALE" className="bg-[#1C1C1C] text-white">
                                                        Female
                                                    </option>
                                                    <option value="MALE" className="bg-[#1C1C1C] text-white">
                                                        Male
                                                    </option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Password */}
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label
                                                htmlFor="signup-password"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-300"
                                            >
                                                Password
                                            </label>
                                            {formData.password && (
                                                <span
                                                    className={`text-[10px] flex items-center gap-1 ${isPasswordLengthValid ? "text-emerald-500" : "text-neutral-400"
                                                        }`}
                                                >
                                                    {isPasswordLengthValid ? <Check size={12} /> : null}
                                                    8+ characters
                                                </span>
                                            )}
                                        </div>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                                <Lock size={16} />
                                            </div>
                                            <input
                                                id="signup-password"
                                                name="password"
                                                type={showPassword ? "text" : "password"}
                                                autoComplete="new-password"
                                                required
                                                value={formData.password}
                                                onChange={handleChange}
                                                placeholder="At least 8 characters"
                                                className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 pl-10 pr-10 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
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

                                    {/* Confirm Password */}
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label
                                                htmlFor="signup-confirm-password"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-300"
                                            >
                                                Confirm Password
                                            </label>
                                            {formData.confirmPassword && (
                                                <span
                                                    className={`text-[10px] flex items-center gap-1 ${doPasswordsMatch ? "text-emerald-500" : "text-amber-500"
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
                                                id="signup-confirm-password"
                                                name="confirmPassword"
                                                type={showConfirmPassword ? "text" : "password"}
                                                autoComplete="new-password"
                                                required
                                                value={formData.confirmPassword}
                                                onChange={handleChange}
                                                placeholder="Repeat your password"
                                                className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 pl-10 pr-10 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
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

                                    {/* Terms of Service Checkbox */}
                                    <div className="pt-1">
                                        <label className="flex items-start gap-2.5 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                name="agreeToTerms"
                                                required
                                                checked={formData.agreeToTerms}
                                                onChange={handleChange}
                                                className="mt-0.5 h-4 w-4 rounded border-neutral-700 bg-[#1C1C1C] text-[#FFB400] focus:ring-[#FFB400] accent-[#FFB400] cursor-pointer shrink-0"
                                            />
                                            <span className="text-[11px] sm:text-xs leading-relaxed text-neutral-300">
                                                I agree to the{" "}
                                                <Link to="/terms" className="text-[#FFB400] hover:underline">
                                                    Terms of Service
                                                </Link>{" "}
                                                and{" "}
                                                <Link to="/privacy" className="text-[#FFB400] hover:underline">
                                                    Privacy Policy
                                                </Link>
                                            </span>
                                        </label>
                                    </div>

                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                                    >
                                        {isLoading ? (
                                            <div className="flex items-center gap-2">
                                                <div className="h-4 w-4 rounded-full border-2 border-[#0F0F0F] border-t-transparent animate-spin" />
                                                <span>Creating account...</span>
                                            </div>
                                        ) : (
                                            <>
                                                <span>Create Account</span>
                                                <ArrowRight size={16} />
                                            </>
                                        )}
                                    </button>
                                </form>

                                {/* Visual Divider */}
                                <div className="relative my-6 flex items-center justify-center">
                                    <div className="w-full border-t border-white/10" />
                                    <span className="absolute bg-[#141414] px-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                                        Or sign up with
                                    </span>
                                </div>

                                {/* Google OAuth Button */}
                                <div>
                                    <button
                                        type="button"
                                        onClick={() => alert("Google OAuth integration")}
                                        className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border border-white/10 bg-white/5 text-xs sm:text-sm font-semibold text-white transition-all duration-200 hover:bg-white/10 hover:border-[#FFB400]/50"
                                    >
                                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                            <path
                                                fill="#4285F4"
                                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                            />
                                            <path
                                                fill="#34A853"
                                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                            />
                                            <path
                                                fill="#FBBC05"
                                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                                            />
                                            <path
                                                fill="#EA4335"
                                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                                            />
                                        </svg>
                                        <span>Sign up with Google</span>
                                    </button>
                                </div>

                                {/* Login Link */}
                                <div className="mt-6 sm:mt-7 text-center">
                                    <p className="text-xs sm:text-sm text-neutral-400">
                                        Already have an account?{" "}
                                        <Link
                                            to="/login"
                                            state={location.state}
                                            className="font-semibold text-[#FFB400] hover:underline transition-all underline-offset-4"
                                        >
                                            Sign in here
                                        </Link>
                                    </p>
                                </div>
                            </>
                        )}

                        {/* Security Assurance Footer */}
                        <div className="mt-5 pt-4 border-t border-dashed border-white/10 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-400">
                            <ShieldCheck size={14} className="text-[#FFB400] shrink-0" />
                            <span>256-bit SSL encrypted data privacy</span>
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
