import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import MobileNav from "../components/MobileNav";

function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="w-full flex-1 max-[600px]:pb-[calc(64px+env(safe-area-inset-bottom,0px))]">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}

export default StoreLayout;
