import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { PaymentBadges } from "../common/PaymentGatewayBadge";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from "../home/SocialIcons";

const SOCIAL_LINKS = [
  {
    id: "instagram",
    name: "Instagram",
    icon: InstagramIcon,
    url: "https://www.instagram.com/marvelam_apparel_and_clothing/",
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


const FOOTER_COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "Ready-Made Collection", path: "/products" },
      { label: "Fabrics", path: "/fabrics" },
      { label: "New Arrivals", path: "/new-arrivals" },
      // { label: "Best Sellers", path: "/products" },
      // { label: "Sale", path: "/products?sale=true" },
 
    ],
  },
  {
    title: "Customer Care",
    links: [
      { label: "Track Order", path: "/track" },
      { label: "Shipping & Delivery", path: "/support?tab=shipping" },
      { label: "Returns & Exchanges", path: "/support?tab=shipping" },
      { label: "Size Guide", path: "/support?tab=size-guide" },
      { label: "FAQ", path: "/support?tab=faq" },
      { label: "Contact Us", path: "/support?tab=contact" },
    ],
  },
  {
    title: "Information",
    links: [
      { label: "About Us", path: "/about" },
      { label: "Our Stores", path: "/support?tab=stores" },
      { label: "Privacy Policy", path: "/privacy" },
      { label: "Terms & Conditions", path: "/terms" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-8 border-t border-white/10 bg-[#0A0A0A] text-white pt-12 pb-8">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.2fr]">
        {/* Brand Column */}
        <div>
          <span className="block font-display text-2xl text-[#FFB400]">
            MAC
          </span>

          <p className="mt-4 max-w-xs font-sans text-sm leading-relaxed text-white/50">
            Luxury ready-made dresses and premium fabrics for the modern, modest
            and confident woman.
          </p>

          {/* Compact Social Icon Links */}
          <div className="mt-5 flex items-center gap-2.5">
            {SOCIAL_LINKS.map(({ id, name, icon: Icon, url }) => (
              <a
                key={id}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Follow Marvelam on ${name}`}
                title={name}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-white/70 transition-all duration-200 hover:border-[#FFB400] hover:bg-[#FFB400]/10 hover:text-[#FFB400]"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        {/* Dynamic Nav Columns */}
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title}>
            <h5 className="font-sans text-sm font-semibold uppercase tracking-wide text-[#FFB400]">
              {col.title}
            </h5>
            <ul className="mt-4 space-y-2.5 font-sans text-sm text-white/60">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.path}
                    className="hover:text-[#FFB400] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Newsletter Column */}
        <div>
          <h5 className="font-sans text-sm font-semibold uppercase tracking-wide text-[#FFB400]">
            Newsletter
          </h5>
          <p className="mt-4 font-sans text-sm text-white/50">
            Subscribe to get updates on new arrivals, exclusive offers and
            events.
          </p>
          <form className="mt-3 flex" onSubmit={(e) => e.preventDefault()}>
            <input
              type="email"
              placeholder="Enter your email"
              className="w-full rounded-l-md border border-white/15 bg-[#141414] px-3 py-2.5 font-sans text-[13px] text-white placeholder:text-white/40 focus:border-[#FFB400] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="flex items-center justify-center rounded-r-md bg-[#FFB400] px-3 text-[#0F0F0F] hover:bg-[#FFB400]/90 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </form>
          <p className="mt-2 font-sans text-[13px] text-white/35">
            We respect your privacy.
          </p>
        </div>
      </div>

      {/* Bottom Bar with Payment Badges */}
      <div className="mx-auto mt-12 flex max-w-7xl flex-col-reverse items-center justify-between gap-4 border-t border-white/10 px-4 pt-6 sm:flex-row sm:px-8">
        <p className="font-sans text-[13px] text-white/40">
          © 2026 Marvelam Apparel &amp; Clothing (MAC). All Rights Reserved.
        </p>

        {/* 4 Gateway Badges */}
        <div className="flex items-center gap-2">
          <PaymentBadges />
        </div>
      </div>
    </footer>
  );
}
