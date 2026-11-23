import React, { useState, useEffect } from "react";
import { Link } from "react-router";
import apiClient, { ENDPOINTS } from "../../utils/client";
import {formatCountdown} from "../../utils/formatCountDown"
import {
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ShieldCheck,
  ArrowLeft,
  Scissors,
} from "lucide-react";


export default function ForgotPassword() {
  const [email, setEmail] = useState(() => localStorage.getItem("mac_registered_email") || "");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  // Cooldown timer state: Starts at 0, set to 60 upon successful email dispatch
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
  

  
  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");
    setIsLoading(true);
    try {
      await apiClient.post(ENDPOINTS.PASSWORD_RESET, {
        email: email.trim(),
      });
     
      setIsSubmitted(true);
      setCountdown(60); 
    } catch (error) {
      setErrorMsg("Unable to process request. Please check your email.");
    } finally {
      setIsLoading(false);
    }
  };
  

  
  const handleResend = async () => {
    
    if (countdown > 0 || isResending) return;
    setIsResending(true);
    setResendFeedback("");
    try {
      await apiClient.post(ENDPOINTS.PASSWORD_RESET, {
        email: email.trim(),
      });
      setResendFeedback("A fresh reset link has been dispatched to your inbox!");
  
      setCountdown(60);
    } catch (resendError) {
      setResendFeedback("Unable to resend email right now. Please try again shortly.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between font-sans w-full overflow-x-hidden bg-[#0A0A0A] text-white">

      {/* Main Centered Forgot Password Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 relative z-10">
        
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[380px] sm:h-[500px] w-[380px] sm:w-[500px] rounded-full bg-[#FFB400]/8 blur-[120px]"
        />

        <div className="w-full max-w-[440px] mx-auto">
          <div className="rounded-2xl sm:rounded-3xl border border-white/10 p-6 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-xl bg-[#141414]/95 transition-all duration-300">
            {isSubmitted ? (
             
              <div className="text-center py-4 sm:py-6 animate-fadeIn">
                
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#FFB400]/10 border border-[#FFB400]/30 flex items-center justify-center text-[#FFB400] shadow-[0_0_20px_rgba(255,180,0,0.2)]">
                  <Mail size={32} />
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 font-display">
                  Reset Link Dispatched
                </h2>
                
                <p className="text-xs sm:text-sm text-neutral-400 mb-6 leading-relaxed max-w-sm mx-auto">
                  We have dispatched password reset instructions to <br />
                  <span className="text-white font-semibold">{email}</span>. <br />
                  Please check your inbox and spam folder.
                </p>
                
                <Link
                  to="/login"
                  state={{ email }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 transition-all"
                >
                  <span>Return to Sign In</span>
                  <ArrowRight size={16} />
                </Link>
      
                
                <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
                 
                  {resendFeedback && (
                    <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-2.5 px-3 rounded-xl animate-fadeIn">
                      <CheckCircle2 size={14} className="shrink-0" />
                      <span>{resendFeedback}</span>
                    </div>
                  )}
                  
                  <div className="text-xs text-neutral-400 flex flex-col sm:flex-row items-center justify-center gap-1.5">
                    <span>Didn't receive the email?</span>
                    {countdown > 0 ? (
                      
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-neutral-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md text-[11px]">
                        <span>Resend in</span>
                        <span className="text-[#FFB400]">{formatCountdown(countdown)}</span>
                      </span>
                    ) : (
                      
                      <button
                        type="button"
                        disabled={isResending}
                        onClick={handleResend}
                        className="text-[#FFB400] font-semibold hover:underline cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        {isResending ? "Sending..." : "Resend Link"}
                      </button>
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSubmitted(false);
                        setResendFeedback("");
                      }}
                      className="text-[11px] text-neutral-500 hover:text-neutral-300 underline underline-offset-2 transition-colors cursor-pointer"
                    >
                      Mistyped your email? Try another address
                    </button>
                  </div>
                </div>
              </div>
            ) :  (
             
              <>
                {/* Header Badge & Title */}
                <div className="text-center mb-7 sm:mb-8">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#141414] to-[#252525] border-2 border-[#FFB400] shadow-[0_0_20px_rgba(255,180,0,0.35)] mb-3 transition-transform hover:scale-105 duration-300">
                    <KeyRound size={24} className="text-[#FFB400]" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                    Reset Password
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-neutral-400">
                    Enter your email to receive recovery instructions
                  </p>
                </div>

                
                {errorMsg && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/25 p-3 text-xs sm:text-sm text-red-500"
                  >
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 text-neutral-300"
                    >
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
                        <Mail size={16} />
                      </div>
                      <input
                        id="reset-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (errorMsg) setErrorMsg("");
                        }}
                        placeholder="name@email.com"
                        className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] py-3 sm:py-3.5 pl-10 pr-3 sm:pr-4 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-all duration-200 focus:border-[#FFB400] focus:ring-1 focus:ring-[#FFB400]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] py-3.5 px-4 font-sans text-xs sm:text-sm font-bold tracking-wide text-[#0F0F0F] shadow-lg shadow-[#FFB400]/25 hover:bg-[#FFB400]/90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 rounded-full border-2 border-[#0F0F0F] border-t-transparent animate-spin" />
                        <span>Sending reset link...</span>
                      </div>
                    ) : (
                      <>
                        <span>Send Reset Link</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>

                {/* Return to Login */}
                <div className="mt-6 text-center">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-[#FFB400] transition-colors"
                  >
                    <ArrowLeft size={14} />
                    <span>Back to Sign In</span>
                  </Link>
                </div>
              </>
            )}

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
