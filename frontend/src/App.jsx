
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import StoreLayout from "./layouts/StoreLayout";
import AccountLayout from "./layouts/AccountLayout";
import AdminLayout from "./layouts/AdminLayout";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Category from "./pages/Category";
import Search from "./pages/Search";
import BookDetails from "./pages/BookDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import Auth from "./pages/Auth";
import { AuthCallback, ForgotPassword, ResetPassword, VerifyEmail } from "./pages/AuthFlows";
import Account from "./pages/Account";
import Addresses from "./pages/Addresses";
import Orders from "./pages/Orders";
import Wishlist from "./pages/Wishlist";
import CustomerReviews from "./pages/Reviews";
import Info from "./pages/Info";
import NotFound from "./pages/NotFound";
import AdminLogin from "./admin/AdminLogin";
import Dashboard from "./admin/Dashboard";
import Books from "./admin/Books";
import Categories from "./admin/Categories";
import Inventory from "./admin/Inventory";
import AdminOrders from "./admin/Orders";
import Customers from "./admin/Customers";
import AdminReviews from "./admin/Reviews";
import Promotions from "./admin/Promotions";
import Settings from "./admin/Settings";
import AccountSettings from "./pages/AccountSettings";

function AccessLoading({ label = "Checking your account..." }) {
  return (
    <main className="grid min-h-[40vh] place-items-center p-6 text-text-muted" role="status">
      {label}
    </main>
  );
}


function RequireCustomer({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // Don't unmount an authenticated customer's page
  // during background authentication refreshes.
  if (loading && !isAuthenticated) {
    return <AccessLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return children;
}


function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AccessLoading />;
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  const isAdmin = user?.role === "admin" || roles.includes("admin");
  if (!user || !isAdmin) {
    return <Navigate to={user ? "/" : "/admin/login"} replace state={{ from: location }} />;
  }
  return children;
}

function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="categories/:slug" element={<Category />} />
        <Route path="search" element={<Search />} />
        <Route path="books/:slug" element={<BookDetails />} />
        <Route path="cart" element={<Cart />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order-confirmation/:orderNumber" element={<OrderConfirmation />} />
        <Route path="auth" element={<Auth />} />
        <Route path="auth/verify" element={<VerifyEmail />} />
        <Route path="auth/forgot-password" element={<ForgotPassword />} />
        <Route path="auth/reset-password" element={<ResetPassword />} />
        <Route path="auth/callback" element={<AuthCallback />} />

        <Route path="about" element={<Info />} />
        <Route path="contact" element={<Info />} />
        <Route path="faq" element={<Info />} />
        <Route path="shipping" element={<Info />} />
        <Route path="returns" element={<Info />} />
        <Route path="privacy" element={<Info />} />
        <Route path="terms" element={<Info />} />

        <Route path="account" element={<RequireCustomer><AccountLayout /></RequireCustomer>}>
          <Route index element={<Account />} />
          <Route path="addresses" element={<Addresses />} />
          <Route path="orders" element={<Orders />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="reviews" element={<CustomerReviews />} />
          <Route path="settings" element={<AccountSettings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Dashboard />} />
        <Route path="books" element={<Books />} />
        <Route path="categories" element={<Categories />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="customers" element={<Customers />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="promotions" element={<Promotions />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

export default App;
