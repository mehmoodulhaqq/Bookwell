import { NavLink } from "react-router-dom";
import { BookOpen, Heart, House, Search, UserRound } from "lucide-react";

function MobileNav() {
  const links = [
    { to: "/", label: "Home", icon: House, end: true },
    { to: "/search", label: "Search", icon: Search },
    { to: "/shop", label: "Shop All", icon: BookOpen, featured: true },
    { to: "/wishlist", label: "Wishlist", icon: Heart },
    { to: "/account", label: "Account", icon: UserRound },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 hidden min-h-[calc(68px+env(safe-area-inset-bottom,0px))] grid-cols-5 items-end border-t border-gray-200 bg-white px-2 pt-1.5 pb-[calc(7px+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_18px_rgba(0,0,0,0.06)] max-md:grid"
      aria-label="Mobile navigation"
    >
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          aria-label={link.label}
          className={({ isActive }) =>
            [
              "relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-[3px] text-[0.68rem] font-medium text-text-muted [-webkit-tap-highlight-color:transparent] focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
              isActive ? "font-bold text-brand" : "",
              link.featured
                ? "translate-y-[-9px] gap-[5px] font-bold text-text"
                : "",
            ]
              .filter(Boolean)
              .join(" ")
          }
        >
          <span
            className={
              link.featured
                ? "flex size-12 items-center justify-center rounded-full bg-brand text-[1.45rem] leading-none text-white shadow-md"
                : "flex h-[25px] w-7 items-center justify-center text-[1.35rem] leading-none"
            }
            aria-hidden="true"
          >
            <link.icon size={link.featured ? 22 : 20} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span>{link.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default MobileNav;
