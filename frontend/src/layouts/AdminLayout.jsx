import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { ArrowLeft, Menu } from "lucide-react";

const adminLinks = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/books", label: "Books" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/inventory", label: "Inventory" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/customers", label: "Customers" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/promotions", label: "Promotions" },
  { to: "/admin/settings", label: "Settings" },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="flex min-h-screen bg-gray-50 text-text">
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 border-0 bg-black/40 min-[761px]:hidden"
          aria-label="Close admin navigation"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col border-r border-gray-200 bg-white px-4 py-[22px] transition-transform duration-300 min-[761px]:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "max-[760px]:-translate-x-full"
        }`}
        aria-label="Admin sidebar"
      >
        <Link to="/admin" className="mx-2 mb-[30px] block text-2xl font-extrabold tracking-tight text-text" onClick={closeSidebar}>
          Book<span className="text-brand">well</span>
        </Link>

        <p className="mx-2.5 mb-3 text-[0.72rem] font-bold uppercase tracking-widest text-text-muted">
          Store management
        </p>

        <nav className="flex flex-1 flex-col gap-1" aria-label="Admin navigation">
          {adminLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `block rounded px-3 py-2.5 text-sm text-text transition-colors ${
                  isActive ? "bg-brand-light font-bold text-brand" : "hover:bg-gray-50 hover:text-brand"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-gray-200 pt-4">
          <Link to="/" className="block px-3 py-2.5 text-sm text-text-muted hover:text-brand">
            <span className="inline-flex items-center gap-2"><ArrowLeft aria-hidden="true" size={16} />View Store</span>
          </Link>
        </div>
      </aside>

      <div className="ml-[250px] flex min-h-screen min-w-0 flex-1 flex-col max-[760px]:ml-0">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-4 border-b border-gray-200 bg-white px-7 py-3 max-[760px]:justify-start max-[760px]:px-4">
          <button
            type="button"
            className="hidden size-10 items-center justify-center rounded border border-gray-200 bg-white text-xl max-[760px]:inline-flex"
            aria-label="Open admin navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <Menu aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
          <h1 className="text-lg font-bold">Admin Dashboard</h1>
        </header>

        <main className="w-full flex-1 p-7 max-[760px]:px-4 max-[760px]:py-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
