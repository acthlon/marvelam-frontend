import { useState } from "react";
import {
  FacebookIcon,
  TikTokIcon,
  WhatsAppIcon,
  InstagramIcon,
} from "./SocialIcons";

const SOCIAL_LINKS = [
  {
    id: "instagram",
    name: "Instagram",
    icon: InstagramIcon,
    url: "https://www.instagram.com/marvelam_apparel_and_clothing/",
  },
  {
    id: "facebook",
    name: "Facebook",
    icon: FacebookIcon,
    url: "https://facebook.com",
  },
  { id: "tiktok", name: "TikTok", icon: TikTokIcon, url: "https://tiktok.com" },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: WhatsAppIcon,
    url: "https://wa.me/",
  },
];

export function Socials() {
  const [activeSocial, setActiveSocial] = useState("instagram");
  return (
    <div className="mt-6 rounded-2xl border p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all duration-300 border-white/10 bg-gradient-to-r from-[#151515] via-[#1A1A1A] to-[#151515]">
      <div>
        <p className="font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
          Join Our Community
        </p>
        <h3 className="font-display text-2xl font-semibold mt-1 text-white">
          Follow Us <span className="text-[#FFB400]">@marvelam.apparel</span>
        </h3>
        <p className="font-sans text-[10px] sm:text-xs mt-1 text-white/60">
          Tag us in your photos for a chance to be featured on our official
          channel.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {SOCIAL_LINKS.map(({ id, name, icon: Icon, url }) => {
          const isActive = activeSocial === id;
          return (
            <a
              key={id}
              href={url}
              target="_blank"
              rel="noreferrer"
              onClick={() => setActiveSocial(id)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 font-sans text-xs font-semibold transition-all duration-200 hover:scale-105 ${
                isActive
                  ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F] shadow-md font-bold"
                  : "border-white/20 bg-white/5 text-white/80 hover:border-[#FFB400]/50 hover:text-[#FFB400]"
              }`}
            >
              <Icon size={16} /> {name}
            </a>
          );
        })}
      </div>
    </div>
  );
}
