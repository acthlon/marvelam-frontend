import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import apiClient, { ENDPOINTS } from "../../utils/client";
import { formatCountdown } from "../../utils/formatCountDown";
import {
    Mail,
    ArrowRight,
    ArrowLeft,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    UserPlus,
    ShoppingBag,
} from "lucide-react";

// ============================================================================
// SECTION 1: QUERY STATUS RESOLUTION & ERROR EXTRACTION HELPERS
// ============================================================================
// What this does:
// Maps the backend redirect query params (`?status=` and optional `&receipt=`)
// into one of three deterministic UI states: "success", "already_verified", or "error".
//
// In simple English:
// Think of the Django backend as a security guard who checks the email link first,
// then hands the browser a color-coded pass to our `/verify-email` reception desk:
//   - `?status=success`:          Account was just activated -> welcome them in.
//   - `?status=already_verified`: Account was already active -> reassure and send to Sign In.
//   - `?status=invalid_or_expired`: Link failed/expired; if `&receipt=` came along, it's a
//                                 15-minute recovery token identifying the inactive user.

function resolveVerificationOutcome(statusParam, receiptParam) {
    const normalizedStatus = String(statusParam || "").trim().toLowerCase();
    const receipt = typeof receiptParam === "string" ? receiptParam.trim() : "";

    if (normalizedStatus === "success") {
        return {
            viewState: "success",
            title: "Email Verified Successfully",
            message:
                "Your Marvelam Apparel & Clothing account is now active. Step inside to explore bespoke tailoring, curated fabrics, and your saved wardrobe.",
            receipt: "",
        };
    }

    if (normalizedStatus === "already_verified") {
        return {
            viewState: "already_verified",
            title: "Email Already Verified",
            message:
                "Your email address has already been confirmed and your Marvelam account is active. Sign in below to continue.",
            receipt: "",
        };
    }

    if (normalizedStatus === "invalid_or_expired") {
        return {
            viewState: "error",
            title: "Verification Link Invalid or Expired",
            message: receipt
                ? "This verification link is invalid or has expired. Request a fresh activation link below with one click."
                : "This verification link is invalid or has expired. Enter your email address below to request a new activation link.",
            receipt,
        };
    }

    // Fallback when a user visits /verify-email directly without a recognized ?status=
    return {
        viewState: "error",
        title: "Verification Failed",
        message:
            "No valid verification status was found in this link. Enter your email address below to receive a fresh activation link.",
        receipt,
    };
}

// Extract a human-readable message from DRF / backend error payloads
function extractApiError(error, fallbackMessage) {
    const responseData = error?.response?.data;
    if (!responseData) return fallbackMessage;
    if (typeof responseData === "string") return responseData;
    if (responseData.detail) return responseData.detail;
    if (responseData.message) return responseData.message;

    const firstKey = Object.keys(responseData)[0];
    if (firstKey && Array.isArray(responseData[firstKey])) {
        return `${firstKey}: ${responseData[firstKey][0]}`;
    }
    if (firstKey) {
        return `${firstKey}: ${JSON.stringify(responseData[firstKey])}`;
    }
    return fallbackMessage;
}

// ============================================================================
// SECTION 2: VERIFY EMAIL CALLBACK PAGE COMPONENT
// ============================================================================
// What this does:
// Renders the MAC standalone auth card for `/verify-email`, handling all 3
// backend redirect outcomes and wiring the 60s `resend-activation/` recovery flow.
//
// In simple English:
// When a link fails or expires, Django sometimes attaches a 15-minute `receipt`
// token so the customer can resend a new email with one click—even on a different
// phone or browser. If that 15-minute receipt is missing or expires too, we smoothly
// fall back to asking for their email address.

export default function VerifyEmail() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const statusParam = searchParams.get("status");
    const receiptParam = searchParams.get("receipt");
    const outcome = resolveVerificationOutcome(statusParam, receiptParam);

    const currentQueryKey = `${statusParam || ""}|${receiptParam || ""}`;

    // Keyed overrides reset automatically when URL query params change (zero cascading effect renders)
    const [expiredReceiptToken, setExpiredReceiptToken] = useState(null);
    const [manualEmailKey, setManualEmailKey] = useState(null);
    const [resendEmail, setResendEmail] = useState(
        () => localStorage.getItem("mac_registered_email") || ""
    );
    const [countdown, setCountdown] = useState(0);
    const [isResending, setIsResending] = useState(false);
    const [resendFeedback, setResendFeedback] = useState({ key: "", type: "", message: "" });

    const isReceiptExpired = Boolean(outcome.receipt) && expiredReceiptToken === outcome.receipt;
    const hasUsableReceipt = Boolean(outcome.receipt) && !isReceiptExpired;
    const useManualEmail = manualEmailKey === currentQueryKey;
    const showEmailInput = !hasUsableReceipt || useManualEmail;
    const activeFeedback =
        resendFeedback.key === currentQueryKey ? resendFeedback : { type: "", message: "" };

    // 60-second cooldown ticker matching backend Redis NX 60s lock
    useEffect(() => {
        if (countdown <= 0) return;
        const intervalId = setInterval(() => {
            setCountdown((previous) => (previous > 0 ? previous - 1 : 0));
        }, 1000);
        return () => clearInterval(intervalId);
    }, [countdown]);

    // ============================================================================
    // SECTION 3: NAVIGATION & RESEND ACTIVATION HANDLERS
    // ============================================================================
    const handleProceedToSignIn = () => {
        if (outcome.viewState === "already_verified") {
            navigate("/login", {
                state: {
                    infoMsg: "Your email is already verified. You may sign in below.",
                },
            });
            return;
        }
        navigate("/login?verified=true");
    };

    const handleResendActivation = async (event) => {
        event.preventDefault();
        if (countdown > 0 || isResending) return;

        let payload;
        if (!showEmailInput && hasUsableReceipt) {
            // Use the backend-issued 15-minute signed receipt directly (works across devices)
            payload = { receipt: outcome.receipt };
        } else {
            const trimmedEmail = resendEmail.trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(trimmedEmail)) {
                setResendFeedback({
                    key: currentQueryKey,
                    type: "error",
                    message: "Please enter a valid email address.",
                });
                return;
            }
            payload = { email: trimmedEmail };
        }

        setIsResending(true);
        setResendFeedback({ key: currentQueryKey, type: "", message: "" });

        try {
            const response = await apiClient.post(ENDPOINTS.RESEND_VERIFY_EMAIL, payload);
            if (payload.email) {
                localStorage.setItem("mac_registered_email", payload.email);
            }
            setResendFeedback({
                key: currentQueryKey,
                type: "success",
                message:
                    response?.data?.detail ||
                    "If an unactivated account exists with this email, a verification link has been sent.",
            });
            setCountdown(60);
        } catch (error) {
            const errorCode = error?.response?.data?.code;
            if (errorCode === "receipt_expired") {
                // Backend receipt > 15m old: reveal email input immediately without locking out via cooldown
                setExpiredReceiptToken(outcome.receipt);
                setManualEmailKey(currentQueryKey);
            }
            setResendFeedback({
                key: currentQueryKey,
                type: "error",
                message: extractApiError(
                    error,
                    "Unable to resend the verification email right now. Please try again shortly."
                ),
            });
        } finally {
            setIsResending(false);
        }
    };

    // ============================================================================
    // SECTION 4: RENDERED AUTH SHELL & VERIFICATION STATES
    // ============================================================================
    const isPositiveOutcome =
        outcome.viewState === "success" || outcome.viewState === "already_verified";

    return (
        <div className="min-h-screen flex flex-col justify-between font-sans w-full overflow-x-hidden bg-[#0A0A0A] text-white">
            {/* Main Centered Verification Card */}
            <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 relative z-10">
                {/* Subtle Ambient Radial Gold Glow */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] sm:h-[550px] w-[420px] sm:w-[550px] rounded-full bg-[#FFB400]/8 blur-[130px]"
                />

                <div className="w-full max-w-[460px] mx-auto">
                    <div className="rounded-2xl sm:rounded-3xl border border-white/10 p-6 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-xl bg-[#141414]/95 transition-all duration-300">
                        {isPositiveOutcome ? (
                            /* State 1 & 2: Newly Verified or Already Verified */
                            <div className="text-center py-2 sm:py-4">
                                <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.22)]">
                                    <CheckCircle2 size={32} />
                                </div>

                                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/30 bg-[#FFB400]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#FFB400] mb-3">
                                    <span>
                                        {outcome.viewState === "already_verified"
                                            ? "Account Already Active"
                                            : "MAC Verified Member"}
                                    </span>
                                </div>

                                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white mb-2.5">
                                    {outcome.title}
                                </h1>

                                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-sm mx-auto mb-6">
                                    {outcome.message}
                                </p>

                                <button
                                    type="button"
                                    onClick={handleProceedToSignIn}
                                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 cursor-pointer"
                                >
                                    <span>Proceed to Sign In</span>
                                    <ArrowRight size={16} />
                                </button>

                                <div className="mt-5 text-center">
                                    <Link
                                        to="/"
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#FFB400] transition-colors"
                                    >
                                        <ShoppingBag size={14} />
                                        <span>Explore Store</span>
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            /* State 3: Invalid / Expired Verification + Resend Recovery */
                            <div className="py-1 sm:py-2">
                                <div className="text-center mb-6">
                                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shadow-[0_0_24px_rgba(239,68,68,0.18)]">
                                        <AlertCircle size={32} />
                                    </div>
                                    <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white mb-2">
                                        {outcome.title}
                                    </h1>
                                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-sm mx-auto">
                                        {outcome.message}
                                    </p>
                                </div>

                                {/* Built-in Resend Verification Email Recovery Form */}
                                <form
                                    onSubmit={handleResendActivation}
                                    className="pt-5 border-t border-white/10 space-y-4"
                                >
                                    {showEmailInput && (
                                        <div>
                                            <label
                                                htmlFor="verify-resend-email"
                                                className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                                            >
                                                Resend Verification Email
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                                                    <Mail size={16} />
                                                </div>
                                                <input
                                                    id="verify-resend-email"
                                                    name="email"
                                                    type="email"
                                                    autoComplete="email"
                                                    required
                                                    value={resendEmail}
                                                    onChange={(event) => {
                                                        setResendEmail(event.target.value);
                                                        if (activeFeedback.message) {
                                                            setResendFeedback({
                                                                key: currentQueryKey,
                                                                type: "",
                                                                message: "",
                                                            });
                                                        }
                                                    }}
                                                    placeholder="name@email.com"
                                                    className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 sm:py-3.5 pl-10 pr-3 sm:pr-4 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {activeFeedback.message && (
                                        <div
                                            role={activeFeedback.type === "error" ? "alert" : "status"}
                                            className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                                                activeFeedback.type === "success"
                                                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                                                    : "bg-red-500/10 border-red-500/25 text-red-400"
                                            }`}
                                        >
                                            {activeFeedback.type === "success" ? (
                                                <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                                            ) : (
                                                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                                            )}
                                            <span>{activeFeedback.message}</span>
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isResending || countdown > 0}
                                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                                    >
                                        {isResending ? (
                                            <div className="flex items-center gap-2">
                                                <div className="h-4 w-4 rounded-full border-2 border-[#0F0F0F] border-t-transparent animate-spin" />
                                                <span>Sending Verification Link...</span>
                                            </div>
                                        ) : countdown > 0 ? (
                                            <span className="font-mono">
                                                Resend Available in {formatCountdown(countdown)}
                                            </span>
                                        ) : (
                                            <>
                                                <span>Resend Verification Email</span>
                                                <ArrowRight size={16} />
                                            </>
                                        )}
                                    </button>

                                    {hasUsableReceipt && !useManualEmail && (
                                        <div className="text-center">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setManualEmailKey(currentQueryKey);
                                                    setResendFeedback({
                                                        key: currentQueryKey,
                                                        type: "",
                                                        message: "",
                                                    });
                                                }}
                                                className="text-[11px] text-neutral-400 hover:text-[#FFB400] underline underline-offset-2 transition-colors cursor-pointer"
                                            >
                                                Or enter your email address manually
                                            </button>
                                        </div>
                                    )}
                                </form>

                                {/* Secondary Recovery Navigation Links */}
                                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center gap-1.5 font-medium hover:text-[#FFB400] transition-colors"
                                    >
                                        <ArrowLeft size={14} />
                                        <span>Back to Sign In</span>
                                    </Link>
                                    <Link
                                        to="/signup"
                                        className="inline-flex items-center gap-1.5 font-medium hover:text-[#FFB400] transition-colors"
                                    >
                                        <UserPlus size={14} />
                                        <span>Create New Account</span>
                                    </Link>
                                </div>
                            </div>
                        )}

                        {/* Security Assurance Footer */}
                        <div className="mt-6 pt-4 border-t border-dashed border-white/10 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-400">
                            <ShieldCheck size={14} className="text-[#FFB400] shrink-0" />
                            <span>256-bit SSL encrypted verification</span>
                        </div>
                    </div>
                </div>
            </main>

            {/* Independent Minimal Footer */}
            <footer className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-400 z-20">
                <p>© {new Date().getFullYear()} Marvelam Apparel & Clothing. All rights reserved.</p>
                <div className="flex items-center gap-4">
                    <Link to="/" className="hover:text-[#FFB400] transition-colors">
                        Home
                    </Link>
                    <Link to="/about" className="hover:text-[#FFB400] transition-colors">
                        About
                    </Link>
                    <Link to="/terms" className="hover:text-[#FFB400] transition-colors">
                        Terms
                    </Link>
                </div>
            </footer>
        </div>
    );
}
