function VisaBadge() {
  return (
    <div className="flex h-7 w-11 items-center justify-center rounded-md bg-white px-1 shadow-sm">
      <svg viewBox="0 0 48 32" className="h-4 w-auto">
        <path
          fill="#1A1F71"
          d="M19.5 21.5l2.6-12.8h3.3l-2.6 12.8h-3.3zm14.1-12.5c-.7-.3-1.8-.5-3.1-.5-3.4 0-5.8 1.8-5.8 4.4 0 1.9 1.7 3 3 3.6 1.3.6 1.8 1 1.8 1.6 0 .9-1.1 1.3-2.1 1.3-1.4 0-2.2-.2-3.4-.7l-.5-.2-.5 2.6c.7.3 2.1.6 3.5.6 3.6 0 6-1.8 6-4.6 0-1.5-.9-2.7-3-3.7-1.3-.6-2.1-1.1-2.1-1.7 0-.6.7-1.2 2.1-1.2 1.2 0 2 .3 2.7.6l.3.1.6-2.3zm8.3 0h-2.6c-.8 0-1.4.2-1.7 1.1l-4.9 11.7h3.5l.7-1.9h4.3l.4 1.9h3.1l-2.8-12.8zm-3.8 8.6l1.8-4.8 1 4.8h-2.8zm-24.2-8.6l-3.3 8.7-.3-1.8c-.6-2-2.4-4.2-4.5-5.3l2.9 11.2h3.5l5.2-12.8h-3.5z"
        />
        <path
          fill="#F7B600"
          d="M11.3 8.7H6.1l-.1.3c4 1 6.6 3.5 7.7 6.5l-1.1-5.6c-.2-.7-.7-1.1-1.3-1.2z"
        />
      </svg>
    </div>
  );
}

function MastercardBadge() {
  return (
    <div className="flex h-7 w-11 items-center justify-center rounded-md bg-[#181818] border border-white/10 px-1 shadow-sm">
      <svg viewBox="0 0 38 24" className="h-4 w-auto">
        <circle cx="14" cy="12" r="8" fill="#EB001B" />
        <circle cx="24" cy="12" r="8" fill="#F79E1B" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

function VerveBadge() {
  return (
    <div className="flex h-7 w-11 items-center justify-center rounded-md bg-white px-1 shadow-sm">
      <svg viewBox="0 0 64 24" className="h-3.5 w-auto">
        <path fill="#ED1C24" d="M6 4l4 15h4L8 4z" />
        <path fill="#004386" d="M14 4l-3 11 3 4h3l4-15h-3z" />
        <text
          x="23"
          y="16"
          fontFamily="Arial, sans-serif"
          fontWeight="bold"
          fontSize="12"
          fill="#004386"
        >
          verve
        </text>
      </svg>
    </div>
  );
}
function PaystackBadge() {
  return (
    <div className="flex h-7 w-11 items-center justify-center rounded-md bg-[#00172e] border border-white/10 px-1.5 shadow-sm">
      <svg viewBox="0 0 28 20" className="h-3.5 w-auto">
        <rect x="2" y="2" width="18" height="2.8" rx="1" fill="#00C3F7" />
        <rect x="2" y="6.4" width="13" height="2.8" rx="1" fill="#00C3F7" />
        <rect x="2" y="10.8" width="18" height="2.8" rx="1" fill="#00C3F7" />
        <rect x="2" y="15.2" width="9" height="2.8" rx="1" fill="#00C3F7" />
      </svg>
    </div>
  );
}

export function PaymentBadges() {
  return (
    <>
      <VisaBadge />
      <PaystackBadge />
      <VerveBadge />
      <MastercardBadge />
    </>
  );
}
