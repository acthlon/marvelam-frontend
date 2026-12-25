import {
  FacebookIcon,
  TikTokIcon,
  WhatsAppIcon,
  InstagramIcon,
} from "./SocialIcons";

// ============================================================================
// SECTION 1: Verified Social Channel Directory
// ============================================================================
// What this does: Stores all outbound social links in one clean list.
// In simple English: Keeps every social handle in one place so updating a link
//   only takes a one-line edit.
const SOCIAL_LINKS = [
  {
    id: "instagram",
    name: "Instagram",
    icon: InstagramIcon,
    url: "https://www.instagram.com/marvelam_apparel_and_clothing/",
    featured: true,
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: WhatsAppIcon,
    url: "https://wa.me/",
  },
  {
    id: "tiktok",
    name: "TikTok",
    icon: TikTokIcon,
    url: "https://tiktok.com",
  },
  {
    id: "facebook",
    name: "Facebook",
    icon: FacebookIcon,
    url: "https://facebook.com",
  },
];

// ============================================================================
// SECTION 2: Compact Community Strip
// ============================================================================
// What this does: Renders a slim horizontal community bar aligned to the
//   homepage max-w-7xl grid — single row on desktop, neat 2x2 grid on mobile.
// In simple English: Gives shoppers one tidy strip to follow Marvelam without
//   eating up extra vertical height on the page.
export function Socials() {
  return (
    <section
      aria-labelledby="community-heading"
      className="mx-auto mt-10 mb-8 max-w-7xl px-4 sm:mt-14 sm:mb-10 sm:px-8"
    >
      <div className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#141414] px-5 py-5 sm:px-7 sm:py-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        {/* Subtle Gold Top Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FFB400]/45 to-transparent"
        />

        {/* Left: Compact Heading */}
        <div className="text-center lg:text-left">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
            Join Our Community
          </p>
          <h2
            id="community-heading"
            className="mt-0.5 font-display text-xl font-bold text-white sm:text-2xl"
          >
            Follow Us <span className="text-[#FFB400]">@marvelam.apparel</span>
          </h2>
          <p className="mt-0.5 font-sans text-[11px] text-white/55 sm:text-xs">
            Tag us in your photos to be featured on our official channel.
          </p>
        </div>

        {/* Right: Single Row on Desktop / Balanced 2x2 Grid on Mobile */}
        <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-auto lg:shrink-0">
          {SOCIAL_LINKS.map(({ id, name, icon: Icon, url, featured }) => (
            <a
              key={id}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Follow Marvelam on ${name}`}
              className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 font-sans text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 ${
                featured
                  ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F] hover:bg-[#FFB400]/90"
                  : "border-white/15 bg-white/[0.04] text-white/85 hover:border-[#FFB400]/50 hover:text-[#FFB400]"
              }`}
            >
              <Icon size={15} className="shrink-0" />
              <span>{name}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
