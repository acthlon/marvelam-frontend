import { useState, useEffect, useRef } from "react";
import { Share2, Check } from "lucide-react";
import { focusRing } from "../../utils/theme";

export async function shareProductLink({ title, text, url }) {
  const shareUrl = url || window.location.href;

  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: shareUrl });
      return "shared";
    } catch (err) {
      // User dismissed the native share sheet intentionally — do not treat as error
      if (err?.name === "AbortError") return "cancelled";
    }
  }

  // Fallback for desktop browsers without Web Share API
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(shareUrl);
    return "copied";
  }

  return "unsupported";
}

export default function ShareButton({
  title = "Marvelam Collection",
  text = "Check out this piece on Marvelam",
  label = "Share",
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  // Clear pending timer on unmount to prevent state updates after navigation
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleShare = async () => {
    try {
      const result = await shareProductLink({ title, text });
      if (result === "copied") {
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error("Failed to share product link:", err);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`flex items-center gap-1.5 py-1 transition-colors cursor-pointer ${focusRing} ${
        copied ? "text-emerald-400" : "hover:text-[#FFB400]"
      }`}
    >
      {copied ? (
        <>
          <Check size={15} /> Link Copied!
        </>
      ) : (
        <>
          <Share2 size={15} /> {label}
        </>
      )}
    </button>
  );
}