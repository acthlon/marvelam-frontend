import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

export default function PageHero({
  title = "Ready-Made Collection",
  description = "Timeless designs, ready for you. Discover our premium collection of ready-made dresses crafted for elegance, comfort and confidence.",
  breadcrumb = "Ready-Made Collection",
}) {


  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-8">
      <nav
        aria-label="Breadcrumb"
        className= "mb-5 font-sans text-xs text-white/50"
      >
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="hover:text-[#FFB400]">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={12} />
          </li>
          <li className="text-[#FFB400]">{breadcrumb}</li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1
            className= "font-display text-4xl sm:text-5xl text-[#F9FAFB]"
          >
            {title}
          </h1>
          <p
            className= "mt-3 max-w-md font-sans text-sm leading-relaxed text-white/60" 
          >
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
