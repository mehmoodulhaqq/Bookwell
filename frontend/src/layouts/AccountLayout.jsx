
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  MapPin,
  Package,
  Heart,
  MessageSquare,
  Settings,
  ChevronRight,
} from "lucide-react";

const accountLinks = [
  {
    to: "/account",
    label: "Overview",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/account/addresses",
    label: "My Addresses",
    icon: MapPin,
  },
  {
    to: "/account/orders",
    label: "My Orders",
    icon: Package,
  },
  {
    to: "/account/wishlist",
    label: "My Wishlist",
    icon: Heart,
  },
  {
    to: "/account/reviews",
    label: "My Reviews",
    icon: MessageSquare,
  },
  {
    to: "/account/settings",
    label: "Account Settings",
    icon: Settings,
  },
];

function AccountLayout() {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 min-[701px]:py-9 min-[701px]:pb-14">
      {/* Page heading */}
      <header className="mb-6 min-[701px]:mb-8">
        <h1 className="mb-1.5 text-2xl font-bold tracking-tight text-text min-[701px]:text-[1.8rem]">
          My Account
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          Manage your profile, orders, and preferences.
        </p>
      </header>

      <div className="grid items-start gap-6 min-[701px]:grid-cols-[230px_minmax(0,1fr)] min-[701px]:gap-7">
        {/* Account navigation */}
        <nav
          aria-label="Account navigation"
          className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm min-[701px]:sticky min-[701px]:top-6 min-[701px]:p-3.5"
        >
          {/* Navigation heading */}
          <div className="mb-3 hidden px-2 pt-1 min-[701px]:block">
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Account Menu
            </p>
          </div>

          {/* Navigation links */}
          <div className="grid grid-cols-2 gap-2 min-[701px]:flex min-[701px]:flex-col min-[701px]:gap-1">
            {accountLinks.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group flex min-h-[66px] items-center gap-2.5 rounded-lg border px-3 py-3 text-sm transition-all duration-200 min-[701px]:min-h-0 min-[701px]:border-transparent min-[701px]:px-3 min-[701px]:py-3 ${
                      isActive
                        ? "border-brand/20 bg-brand-light font-semibold text-brand min-[701px]:border-transparent"
                        : "border-gray-100 text-text-muted hover:border-gray-200 hover:bg-gray-50 hover:text-text"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-lg transition-colors ${
                          isActive
                            ? "bg-white text-brand"
                            : "bg-gray-50 text-text-muted group-hover:bg-white group-hover:text-brand"
                        }`}
                      >
                        <Icon size={18} strokeWidth={1.9} />
                      </span>

                      <span className="min-w-0 flex-1 text-[0.8rem] font-medium leading-5 sm:text-sm">
                        {item.label}
                      </span>

                      <ChevronRight
                        size={15}
                        className={`hidden shrink-0 transition-transform min-[701px]:block ${
                          isActive
                            ? "translate-x-0 text-brand"
                            : "text-gray-300 group-hover:translate-x-0.5 group-hover:text-text-muted"
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Account page content */}
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </section>
  );
}

export default AccountLayout;
