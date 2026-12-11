import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import apiClient, { ENDPOINTS, setAuthSession } from "../../utils/client";
import { useCart } from "../../components/cart/CartContext";
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    Scissors,
} from "lucide-react";


export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { refreshCart } = useCart();
    const queryParams = new URLSearchParams(location.search);
    const isJustVerified = queryParams.get("verified") === "true";

    // Pre-fill email from URL query, registration redirect state, or stored session
    const prefilledEmail =
        queryParams.get("email") ||
        location.state?.email ||
        localStorage.getItem("mac_registered_email") ||
        "";

    // Form State
    const [formData, setFormData] = useState({
        email: "",
        password: "",
        rememberMe: true,
    });

    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState(() => {
        if (isJustVerified) {
            return "Email verified successfully! You may now sign in.";
        }
        return location.state?.infoMsg || "";
    });

    // Input change handler
    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;
        setFormData((previousFormData) => ({
            ...previousFormData,
            [name]: type === "checkbox" ? checked : value,
        }));
        if (errorMsg) setErrorMsg("");
    };

    // Form Submission
    const handleSubmit = async (event) => {
        event.preventDefault();
        setErrorMsg("");

        // 1. Client-side defensive validations
        if (!formData.email.trim() || !formData.password.trim()) {
            setErrorMsg("Please provide both your email address and password.");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email.trim())) {
            setErrorMsg("Please enter a valid email address.");
            return;
        }

        setIsLoading(true);

        try {
            // 2. Submit credentials to backend API
            const response = await apiClient.post(ENDPOINTS.LOGIN, {
                email: formData.email.trim(),
                password: formData.password,
            });

            // 3. Extract access and refresh tokens (defensively supports all DRF / SimpleJWT shapes)
            const responseData = response.data || {};
            const accessToken = responseData.access_token || responseData.access || responseData.token;
            const refreshToken = responseData.refresh_token || responseData.refresh;

            if (accessToken) {
                setAuthSession({
                    accessToken,
                    refreshToken,
                    email: formData.email.trim(),
                    userId:
                        responseData.user?.id ||
                        responseData.user_id ||
                        responseData.pk ||
                        responseData.id,
                    rememberMe: formData.rememberMe,
                });

                // Sync merged user cart from backend before redirecting
                await refreshCart();
                localStorage.removeItem("guest_cart_id");
            } else {
                console.warn("Authentication response received without recognizable access token:", responseData);
            }

            setSuccessMsg("Welcome back to Marvelam! Redirecting...");

            // 4. Navigate back to intended page (e.g. /checkout) or default to store home
            setTimeout(() => {
                const redirectTarget =
                    location.state?.from?.pathname ||
                    (typeof location.state?.from === "string" ? location.state.from : null) ||
                    "/";
                navigate(redirectTarget, { replace: true });
            }, 700);
        } catch (error) {
            console.error("Login failed:", error);
            let errorText = "Invalid email or password. Please verify and try again.";

            if (error.response?.data) {
                const responseData = error.response.data;
                if (typeof responseData === "string") {
                    errorText = responseData;
                } else if (responseData.message) {
                    errorText = responseData.message;
                } else if (responseData.detail) {
                    errorText = responseData.detail;
                } else if (responseData.non_field_errors && Array.isArray(responseData.non_field_errors)) {
                    errorText = responseData.non_field_errors[0];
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

            {/* Main Centered Login Card */}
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
                            <div className="inline-flex items-center justify-center w-14 h-14 p-1.5 overflow-hidden rounded-2xl bg-gradient-to-tr from-[#141414] to-[#252525] border-2 border-[#FFB400] shadow-[0_0_20px_rgba(255,180,0,0.35)] mb-3 transition-transform hover:scale-105 duration-300">
                                <img
                                    src="/favicon.png"
                                    alt="Marvelam Apparel & Clothing"
                                    decoding="async"
                                    className="h-full w-full object-contain"
                                />
                            </div>
                            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                                Sign In
                            </h1>
                            <p className="mt-1.5 text-xs sm:text-sm text-neutral-400">
                                Access your bespoke orders & saved styles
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

                        {/* Success / Notification Alert */}
                        {successMsg && (
                            <div
                                role="alert"
                                className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs sm:text-sm text-emerald-500"
                            >
                                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                                <span>{successMsg}</span>
                            </div>
                        )}

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                            {/* Email Address */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                >
                                    Email Address
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                        <Mail size={16} />
                                    </div>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="name@email.com"
                                        className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 sm:py-3.5 pl-10 pr-3 sm:pr-4 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label
                                        htmlFor="password"
                                        className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-300"
                                    >
                                        Password
                                    </label>
                                    <Link
                                        to="/forgot-password"
                                        className="text-[11px] sm:text-xs font-medium text-[#FFB400] hover:underline transition-all"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                        <Lock size={16} />
                                    </div>
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        required
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="••••••••••••"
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

                            {/* Remember Me */}
                            <div className="flex items-center justify-between pt-0.5">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        name="rememberMe"
                                        checked={formData.rememberMe}
                                        onChange={handleChange}
                                        className="h-4 w-4 rounded border-neutral-700 bg-[#1C1C1C] text-[#FFB400] focus:ring-[#FFB400] accent-[#FFB400] cursor-pointer"
                                    />
                                    <span className="text-xs sm:text-sm font-medium text-neutral-300">
                                        Remember me
                                    </span>
                                </label>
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
                                        <span>Signing in...</span>
                                    </div>
                                ) : (
                                    <>
                                        <span>Sign In</span>
                                        <ArrowRight size={16} />
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Visual Divider */}
                        <div className="relative my-6 flex items-center justify-center">
                            <div className="w-full border-t border-white/10" />
                            <span className="absolute bg-[#141414] px-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                                Or continue with
                            </span>
                        </div>

                        {/* Google Single Sign-On */}
                        <div>
                            <button
                                type="button"
                                onClick={() => alert("Google sign-in integration")}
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
                                <span>Continue with Google</span>
                            </button>
                        </div>

                        {/* Redirect to Sign Up */}
                        <div className="mt-6 sm:mt-7 text-center">
                            <p className="text-xs sm:text-sm text-neutral-400">
                                Don't have an account?{" "}
                                <Link
                                    to="/signup"
                                    state={location.state}
                                    className="font-semibold text-[#FFB400] hover:underline transition-all underline-offset-4"
                                >
                                    Create one now
                                </Link>
                            </p>
                        </div>

                        {/* Security Assurance Footer */}
                        <div className="mt-5 pt-4 border-t border-dashed border-white/10 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-400">
                            <ShieldCheck size={14} className="text-[#FFB400] shrink-0" />
                            <span>256-bit SSL encrypted authentication</span>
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
